import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { logPythonSelection, resolveProjectPython } from './resolve-python.mjs';
import {
  CRITICAL_PHASES,
  DEDICATED_SPECS,
  SUITE_PHASES,
  expandCombatSavesPhases,
  phaseSpecLabel,
  phaseTimeoutMs,
  SUITE_HARD_LIMIT_MS,
  E2E_PORTS,
} from './e2e-harness-config.mjs';
import { runE2eHarnessValidation } from './validate-e2e-harness.mjs';

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(frontendRoot, '..');
const playwrightCli = join(frontendRoot, 'node_modules', '@playwright', 'test', 'cli.js');
const reportsDir = join(repoRoot, 'reports');
const RUNNER_CLOSE_GRACE_MS = 10_000;
const E2E_SERVER_STARTUP_TIMEOUT_MS = 60_000;
const E2E_SERVER_STOP_GRACE_MS = 3_000;
const useExternalWebServers = process.platform === 'win32';
const viteEntrypoint = join(frontendRoot, 'node_modules', 'vite', 'bin', 'vite.js');

const argv = process.argv.slice(2);
console.info(`[e2e] runner Node=${process.version} executable=${process.execPath}`);
if (process.version !== 'v24.24.0') {
  throw new Error(`[e2e] Node 24.24.0 is required; runner received ${process.version} at ${process.execPath}`);
}
const visualMode = argv.includes('--visual') || process.env.E2E_SUITE === 'visual-play-screen';
const continueOnError = argv.includes('--continue-on-error') || process.env.E2E_CONTINUE_ON_ERROR === '1';
const suiteArg = argv.find(arg => arg.startsWith('--suite=')) || (process.env.E2E_JOB_SUITE ? `--suite=${process.env.E2E_JOB_SUITE}` : null);
const suiteName = suiteArg ? suiteArg.slice('--suite='.length) : (visualMode ? 'visual-play-screen' : 'full');
const forwardedArgs = argv.filter(
  arg => arg !== '--visual' && arg !== '--continue-on-error' && !arg.startsWith('--suite='),
);

const isScopedRun = forwardedArgs.some(
  arg => arg.includes('.spec.') || arg.startsWith('--grep') || arg.startsWith('--project='),
);

if (!SUITE_PHASES[suiteName] && !isScopedRun) {
  throw new Error(
    `[e2e] Unknown suite "${suiteName}". Expected one of: ${Object.keys(SUITE_PHASES).join(', ')}`,
  );
}

const FULL_SUITE_PHASES = SUITE_PHASES[suiteName] || CRITICAL_PHASES;

function assertNoDedicatedInSmoke(smokeSpecs) {
  const dedicatedBasenames = Object.values(DEDICATED_SPECS).map(s => basename(s));
  const overlap = smokeSpecs.filter(name => dedicatedBasenames.includes(name));
  if (overlap.length > 0) {
    throw new Error(`e2e-smoke incorrectly includes dedicated specs: ${overlap.join(', ')}`);
  }
}

function listenersOnPort(port) {
  if (process.platform !== 'win32') {
    const out = spawnSync('lsof', ['-ti', `tcp:${port}`], { encoding: 'utf8' });
    return (out.stdout || '')
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => /^\d+$/.test(line))
      .map(Number);
  }
  const listed = spawnSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-Command',
      `Get-NetTCPConnection -LocalPort ${port} -ErrorAction SilentlyContinue |`
        + ' Where-Object { $_.State -eq \'Listen\' } |'
        + ' Select-Object -ExpandProperty OwningProcess -Unique',
    ],
    { encoding: 'utf8' },
  );
  return (listed.stdout || '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => /^\d+$/.test(line))
    .map(Number);
}

function describePid(pid) {
  if (process.platform !== 'win32') {
    const probe = spawnSync('ps', ['-p', String(pid), '-o', 'args='], { encoding: 'utf8' });
    const cmd = (probe.stdout || '').trim();
    return `pid=${pid} cmd=${cmd || 'unknown'}`;
  }
  const probe = spawnSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-Command',
      `$p = Get-CimInstance Win32_Process -Filter "ProcessId=${pid}" -ErrorAction SilentlyContinue;`
        + ' if ($p) { $p.CommandLine } else { "missing" }',
    ],
    { encoding: 'utf8' },
  );
  return `pid=${pid} cmd=${(probe.stdout || '').trim() || 'unknown'}`;
}

function portBusyDetail() {
  const busy = [];
  for (const port of E2E_PORTS) {
    const pids = listenersOnPort(port);
    if (pids.length > 0) {
      busy.push({ port, detail: pids.map(describePid).join(' | ') });
    }
  }
  return busy;
}

function assertPortsFree(when) {
  const busy = portBusyDetail();
  for (const row of busy) {
    throw new Error(
      `[e2e] Port ${row.port} busy ${when}. Refusing to kill foreign processes. ${row.detail}`,
    );
  }
  console.info(`[e2e] Ports ${E2E_PORTS.join('/')} free ${when}`);
}

function delay(ms) {
  return new Promise(resolvePromise => setTimeout(resolvePromise, ms));
}

async function waitForHttp(url, child, label) {
  const deadline = Date.now() + E2E_SERVER_STARTUP_TIMEOUT_MS;
  let lastError = 'not reachable';
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`${label} exited before becoming ready (code=${child.exitCode}).`);
    }
    try {
      const response = await fetch(url);
      await response.arrayBuffer();
      if (response.ok) return;
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error?.message || String(error);
    }
    await delay(250);
  }
  throw new Error(`${label} did not become ready at ${url} within ${E2E_SERVER_STARTUP_TIMEOUT_MS}ms (${lastError}).`);
}

function spawnExternalServer(command, args, cwd, env, label) {
  console.info(`[e2e] Starting external ${label}: ${command} ${args.join(' ')}`);
  const child = spawn(command, args, {
    cwd,
    env,
    stdio: 'inherit',
    windowsHide: true,
  });
  child.once('error', error => {
    console.error(`[e2e] External ${label} failed: ${error.message}`);
  });
  return { child, label };
}

function processIsAlive(pid) {
  if (!pid) return false;
  if (process.platform !== 'win32') {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  }
  const probe = spawnSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-Command',
      `if (Get-Process -Id ${pid} -ErrorAction SilentlyContinue) { 'alive' }`,
    ],
    { encoding: 'utf8', windowsHide: true },
  );
  return (probe.stdout || '').trim() === 'alive';
}

async function stopExternalServer(server) {
  const { child, label } = server;
  if (child.exitCode !== null) return true;
  const closed = new Promise(resolvePromise => child.once('close', () => resolvePromise(true)));
  try {
    child.kill();
  } catch (error) {
    console.warn(`[e2e] Direct shutdown request for external ${label} failed: ${error.message}`);
  }
  await Promise.race([closed, delay(1_000)]);
  if (child.exitCode === null && processIsAlive(child.pid)) {
    const killed = killOwnedTree(child.pid);
    if (!killed.ok) {
      console.error(
        `[e2e] Could not terminate external ${label} pid=${child.pid}`
          + ` status=${killed.status ?? 'unknown'}`
          + ` error=${killed.error || killed.stderr || killed.stdout || 'unknown'}`,
      );
    }
    await Promise.race([closed, delay(E2E_SERVER_STOP_GRACE_MS)]);
  }
  // On Windows a direct child can disappear without Node delivering its close
  // event when descendants inherited the console. Process existence is the
  // reliable shutdown proof here; the phase-level port check remains a second
  // independent guard against a leaked server.
  return child.exitCode !== null || !processIsAlive(child.pid);
}

async function startExternalWebServers(databaseDirectory, e2ePython) {
  const apiEnv = {
    ...process.env,
    BOT_TOKEN: '123456:e2e-test-token',
    E2E_HOOKS_ENABLED: 'true',
    APP_ENVIRONMENT: 'test',
    DATABASE_URL: `sqlite+aiosqlite:///${join(databaseDirectory, 'e2e.db').replace(/\\/g, '/')}`,
    LLM_PROVIDER: 'fallback',
    AUTH_RATE_LIMIT: '240/minute',
    ACTION_RATE_LIMIT: '2000/minute',
    READ_RATE_LIMIT: '2000/minute',
    ECONOMY_TIER_RATE_LIMIT: '2000/minute',
    CHARACTER_CREATE_RATE_LIMIT: '2000/minute',
    PLAYTEST_FEEDBACK_RATE_LIMIT: '2000/minute',
    E2E_RNG_SEED: '27',
    E2E_DATABASE_DIRECTORY: databaseDirectory,
  };
  const viteEnv = {
    ...process.env,
    VITE_API_URL: '/api',
    VITE_API_PROXY_TARGET: 'http://127.0.0.1:8001',
  };
  const api = spawnExternalServer(
    e2ePython,
    ['-m', 'uvicorn', 'app.api:app', '--host', '127.0.0.1', '--port', '8001'],
    repoRoot,
    apiEnv,
    'API',
  );
  const vite = spawnExternalServer(
    process.execPath,
    [viteEntrypoint, '--host', '127.0.0.1', '--port', '5174', '--strictPort'],
    frontendRoot,
    viteEnv,
    'Vite',
  );
  try {
    await Promise.all([
      waitForHttp('http://127.0.0.1:8001/health', api.child, 'API'),
      waitForHttp('http://127.0.0.1:5174/', vite.child, 'Vite'),
    ]);
    console.info('[e2e] External API/Vite servers ready; Playwright will reuse them.');
    return { api, vite };
  } catch (error) {
    await Promise.allSettled([stopExternalServer(vite), stopExternalServer(api)]);
    throw error;
  }
}

function killOwnedTree(pid) {
  if (!pid) return { requested: false, ok: true };
  if (process.platform === 'win32') {
    const result = spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], {
      encoding: 'utf8',
      windowsHide: true,
    });
    return {
      requested: true,
      ok: result.status === 0 && !result.error,
      status: result.status,
      stdout: (result.stdout || '').trim(),
      stderr: (result.stderr || '').trim(),
      error: result.error?.message,
    };
  }
  try {
    process.kill(-pid, 'SIGKILL');
    return { requested: true, ok: true };
  } catch (error) {
    if (error?.code === 'ESRCH') return { requested: true, ok: true, alreadyExited: true };
    try {
      process.kill(pid, 'SIGKILL');
      return { requested: true, ok: true };
    } catch (fallbackError) {
      if (fallbackError?.code === 'ESRCH') {
        return { requested: true, ok: true, alreadyExited: true };
      }
      return {
        requested: true,
        ok: false,
        error: fallbackError?.message || error?.message || String(fallbackError),
      };
    }
  }
}

function rmDatabaseDir(dir) {
  const resolved = resolve(dir);
  if (
    dirname(resolved) !== resolve(tmpdir())
    || !basename(resolved).startsWith('doupedraka-e2e-')
  ) {
    throw new Error(`Refusing to remove unexpected E2E database directory: ${resolved}`);
  }
  rmSync(resolved, { recursive: true, force: true });
}

function runPlaywright(extraArgs, databaseDirectory, e2ePython, timeoutMs) {
  return new Promise(resolvePromise => {
    const startedAt = Date.now();
    const playwrightArgs = [playwrightCli, 'test', '--config=e2e/playwright.config.ts', ...extraArgs];
    const childEnv = { ...process.env };
    // Node warns when FORCE_COLOR and NO_COLOR are inherited together. The
    // runner owns the child terminal, so neither ambient flag belongs in the
    // Playwright process environment.
    delete childEnv.FORCE_COLOR;
    delete childEnv.NO_COLOR;
    const child = spawn(process.execPath, playwrightArgs, {
      cwd: frontendRoot,
      env: {
        ...childEnv,
        E2E_PYTHON: e2ePython,
        E2E_DATABASE_DIRECTORY: databaseDirectory,
        ...(useExternalWebServers ? { E2E_EXTERNAL_SERVERS: '1' } : {}),
        // visual-baseline project is only registered when E2E_SUITE=visual; screenshot
        // projects need the normal multi-project config (do not set for suite=visual wholesale).
        ...(extraArgs.includes('--project=visual') ? { E2E_SUITE: 'visual' } : {}),
      },
      stdio: 'inherit',
      ...(process.platform === 'win32' ? {} : { detached: true }),
    });

    let settled = false;
    let timeoutTriggered = false;
    let exitEvent = null;
    let spawnError = null;
    let timer;
    let closeGraceTimer;
    let interruptedSignal = null;
    const removeSignalHandlers = () => {
      process.removeListener('SIGINT', onSigint);
      process.removeListener('SIGTERM', onSigterm);
    };
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(closeGraceTimer);
      removeSignalHandlers();
      resolvePromise(result);
    };

    const waitForOwnedClose = cause => {
      if (closeGraceTimer) return;
      closeGraceTimer = setTimeout(() => {
        console.error(
          `[e2e] Playwright pid=${child.pid} did not emit close within ${RUNNER_CLOSE_GRACE_MS}ms after ${cause}. `
            + 'Port checks will run; temporary DB will be preserved unless cleanup is proven.',
        );
        finish({
          code: 1,
          status: 'FAIL',
          reason: `${cause}_close_unconfirmed`,
          ownedPid: child.pid,
          processExitObserved: Boolean(exitEvent),
          processCloseObserved: false,
        });
      }, RUNNER_CLOSE_GRACE_MS);
    };

    const stopOwnedPlaywright = cause => {
      if (settled || closeGraceTimer) return;
      if (exitEvent) {
        console.error(
          `[e2e] Playwright pid=${child.pid} already emitted exit; refusing to signal a potentially reused PID.`,
        );
      } else {
        const killed = killOwnedTree(child.pid);
        if (!killed.ok) {
          console.error(
            `[e2e] Could not terminate owned Playwright tree pid=${child.pid} after ${cause}`
              + ` status=${killed.status ?? 'unknown'}`
              + ` error=${killed.error || killed.stderr || killed.stdout || 'unknown'}`,
          );
        } else {
          console.info(`[e2e] Termination requested for owned Playwright tree pid=${child.pid} after ${cause}`);
        }
      }
      waitForOwnedClose(cause);
    };

    const onSigint = () => {
      interruptedSignal = 'SIGINT';
      stopOwnedPlaywright('SIGINT');
    };
    const onSigterm = () => {
      interruptedSignal = 'SIGTERM';
      stopOwnedPlaywright('SIGTERM');
    };
    process.on('SIGINT', onSigint);
    process.on('SIGTERM', onSigterm);

    timer = setTimeout(() => {
      timeoutTriggered = true;
      console.error(
        `[e2e] Phase TIMEOUT after ${timeoutMs}ms — Playwright pid=${child.pid}`
          + ` exitCode=${child.exitCode} signalCode=${child.signalCode}`
          + ` exitObserved=${Boolean(exitEvent)}`,
      );
      // Do not settle on the kill request. The close event is the proof that
      // process and stdio handles are gone; otherwise fail after a bounded grace.
      stopOwnedPlaywright('phase timeout');
    }, timeoutMs);

    child.once('exit', (code, signal) => {
      exitEvent = { code, signal, at: Date.now() };
      console.info(
        `[e2e] Playwright exit pid=${child.pid} code=${code ?? 'null'}`
          + ` signal=${signal ?? 'none'} elapsed=${Date.now() - startedAt}ms`,
      );
    });

    child.once('error', (error) => {
      spawnError = error;
      console.error('[e2e] Playwright spawn failed:', error);
      if (!child.pid) {
        finish({
          code: 1,
          status: 'FAIL',
          ownedPid: null,
          processExitObserved: false,
          processCloseObserved: true,
          spawnError: error.message,
        });
      }
    });
    child.once('close', (code, signal) => {
      const exitToCloseMs = exitEvent ? Date.now() - exitEvent.at : null;
      console.info(
        `[e2e] Playwright close pid=${child.pid} code=${code ?? 'null'}`
          + ` signal=${signal ?? 'none'} elapsed=${Date.now() - startedAt}ms`
          + ` exitObserved=${Boolean(exitEvent)}`
          + ` exitToClose=${exitToCloseMs === null ? 'n/a' : `${exitToCloseMs}ms`}`,
      );
      const resultCode = timeoutTriggered || interruptedSignal ? 1 : (code ?? (signal ? 1 : 0));
      finish({
        code: resultCode,
        status: spawnError ? 'FAIL' : timeoutTriggered ? 'TIMEOUT' : interruptedSignal ? 'FAIL' : resultCode === 0 ? 'PASS' : 'FAIL',
        reason: timeoutTriggered ? 'phase_timeout' : interruptedSignal ? `interrupted_${interruptedSignal}` : undefined,
        ownedPid: child.pid,
        processExitObserved: Boolean(exitEvent),
        processCloseObserved: true,
        spawnError: spawnError?.message,
      });
    });
  });
}

function writeMachineReport(payload) {
  mkdirSync(reportsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const path = join(reportsDir, `e2e-matrix-${stamp}.json`);
  writeFileSync(path, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.info(`[e2e] Wrote ${path}`);
  return path;
}

async function main() {
  const startedAt = Date.now();
  const python = resolveProjectPython();
  logPythonSelection(python);

  const importProbe = spawnSync(
    python.path,
    ['-c', 'import fastapi, uvicorn; import app.api; print("ok")'],
    { cwd: repoRoot, encoding: 'utf8' },
  );
  if (importProbe.status !== 0) {
    throw new Error(`E2E Python cannot import app stack:\n${importProbe.stderr || importProbe.stdout}`);
  }
  console.info('[e2e] Preflight imports: ok');

  if (process.env.E2E_SKIP_HARNESS_VALIDATE !== '1') {
    const harness = runE2eHarnessValidation();
    harness.printReport();
    if (!harness.ok) {
      throw new Error(
        `[e2e] Harness validation failed with ${harness.errorCount} error(s), ${harness.warningCount} warning(s). `
          + 'Fix frontend/e2e/e2e-harness-config.mjs / playwright.config.ts / specs, or set E2E_SKIP_HARNESS_VALIDATE=1 locally only.',
      );
    }
  }

  const rawPhases = isScopedRun
    ? [forwardedArgs]
    : FULL_SUITE_PHASES.map(phase => [...phase, ...forwardedArgs.filter(a => !a.startsWith('--project='))]);
  const phases = expandCombatSavesPhases(rawPhases);

  console.info(`[e2e] suite=${suiteName} continue-on-error=${continueOnError ? 'yes' : 'no'} phases=${phases.length}`);
  for (let i = 0; i < phases.length; i += 1) {
    const specs = phaseSpecLabel(phases[i]);
    const smokeBatch = phases[i].includes('--project=e2e-smoke')
      && !phases[i].some(arg => arg.includes('.spec.'));
    if (smokeBatch) assertNoDedicatedInSmoke(specs);
    console.info(`[e2e] Phase plan ${i + 1}/${phases.length}: ${phases[i].join(' ')}`);
    console.info(`[e2e]   specs: ${specs.join(', ')}`);
    console.info(`[e2e]   timeout: ${phaseTimeoutMs(phases[i])}ms`);
  }

  let exitCode = 0;
  const phaseResults = [];

  for (let index = 0; index < phases.length; index += 1) {
    if (Date.now() - startedAt > SUITE_HARD_LIMIT_MS) {
      console.error('[e2e] Suite hard limit 22m reached — stopping');
      for (let skipped = index; skipped < phases.length; skipped += 1) {
        phaseResults.push({
          index: skipped + 1,
          label: phases[skipped].join(' '),
          specs: phaseSpecLabel(phases[skipped]),
          status: 'NOT RUN',
          reason: 'suite_hard_limit',
          durationMs: 0,
        });
      }
      exitCode = 1;
      break;
    }

    const databaseDirectory = join(
      tmpdir(),
      `doupedraka-e2e-${process.pid}-${index}-${Date.now().toString(36)}`,
    );
    mkdirSync(databaseDirectory, { recursive: true });
    const phaseArgs = phases[index];
    const phaseLabel = phaseArgs.join(' ');
    const timeoutMs = phaseTimeoutMs(phaseArgs);
    const specs = phaseSpecLabel(phaseArgs);
    console.info(`[e2e] Phase ${index + 1}/${phases.length}: ${phaseLabel}`);

    try {
      assertPortsFree('before phase');
    } catch (error) {
      console.error(String(error.message || error));
      phaseResults.push({
        index: index + 1,
        label: phaseLabel,
        specs,
        status: 'FAIL',
        reason: 'ports_busy_before',
        durationMs: 0,
      });
      exitCode = 1;
      for (let skipped = index + 1; skipped < phases.length; skipped += 1) {
        phaseResults.push({
          index: skipped + 1,
          label: phases[skipped].join(' '),
          specs: phaseSpecLabel(phases[skipped]),
          status: 'NOT RUN',
          reason: 'stopped_after_port_conflict',
          durationMs: 0,
        });
      }
      break;
    }

    const phaseStarted = Date.now();
    let result;
    let externalServers = null;
    let externalServerCleanupFailure = null;
    try {
      if (useExternalWebServers) {
        externalServers = await startExternalWebServers(databaseDirectory, python.path);
      }
      result = await runPlaywright(phaseArgs, databaseDirectory, python.path, timeoutMs);
    } catch (error) {
      console.error(`[e2e] Phase setup/runner failed: ${error?.stack || error}`);
      result = {
        code: 1,
        status: 'FAIL',
        reason: 'e2e_server_or_runner_failed',
        ownedPid: null,
        processExitObserved: false,
        processCloseObserved: true,
      };
    } finally {
      if (externalServers) {
        const stopped = await Promise.all([
          stopExternalServer(externalServers.vite),
          stopExternalServer(externalServers.api),
        ]);
        if (stopped.some(value => !value)) {
          externalServerCleanupFailure = 'external_server_close_unconfirmed';
          console.error('[e2e] External API/Vite shutdown was not confirmed.');
        } else {
          console.info('[e2e] External API/Vite servers stopped.');
        }
      }
    }

    const durationMs = Date.now() - phaseStarted;
    let status = result.status;
    let reason = result.reason;

    let cleanupFailure = null;
    if (externalServerCleanupFailure) cleanupFailure = externalServerCleanupFailure;
    try {
      assertPortsFree('after phase');
    } catch (error) {
      console.error(String(error.message || error));
      cleanupFailure = 'ports_busy_after_playwright_close';
    }

    if (!result.processCloseObserved) {
      cleanupFailure = 'playwright_close_unconfirmed';
      console.error(
        `[e2e] Preserving temporary database ${databaseDirectory}; Playwright close was not observed.`,
      );
    } else if (!cleanupFailure) {
      try {
        rmDatabaseDir(databaseDirectory);
        console.info(`[e2e] Removed temporary database ${databaseDirectory} after process close and port check.`);
      } catch (error) {
        console.error(error.message);
        cleanupFailure = 'database_cleanup_failed';
      }
    } else {
      console.error(
        `[e2e] Preserving temporary database ${databaseDirectory}; post-phase cleanup is not proven.`,
      );
    }

    if (cleanupFailure) {
      status = 'FAIL';
      reason = cleanupFailure;
      exitCode = 1;
      phaseResults.push({
        index: index + 1,
        label: phaseLabel,
        specs,
        status,
        reason,
        durationMs,
      });
      for (let skipped = index + 1; skipped < phases.length; skipped += 1) {
        phaseResults.push({
          index: skipped + 1,
          label: phases[skipped].join(' '),
          specs: phaseSpecLabel(phases[skipped]),
          status: 'NOT RUN',
          reason: 'stopped_after_unclean_ports',
          durationMs: 0,
        });
      }
      break;
    }

    if (status !== 'PASS') {
      exitCode = 1;
      phaseResults.push({ index: index + 1, label: phaseLabel, specs, status, reason, durationMs });
      if (!continueOnError) {
        for (let skipped = index + 1; skipped < phases.length; skipped += 1) {
          phaseResults.push({
            index: skipped + 1,
            label: phases[skipped].join(' '),
            specs: phaseSpecLabel(phases[skipped]),
            status: 'NOT RUN',
            durationMs: 0,
          });
        }
        break;
      }
      // continue-on-error: FAIL/TIMEOUT may continue only after ports verified free above.
    } else {
      phaseResults.push({ index: index + 1, label: phaseLabel, specs, status: 'PASS', durationMs });
    }
  }

  const totalMs = Date.now() - startedAt;
  console.info('[e2e] Phase summary:');
  for (const row of phaseResults) {
    console.info(
      `  ${row.index}/${phases.length} ${row.status}: ${row.label}`
        + ` (${Math.round((row.durationMs || 0) / 1000)}s)`
        + (row.reason ? ` [${row.reason}]` : ''),
    );
  }

  const anyFail = phaseResults.some(row => row.status === 'FAIL' || row.status === 'TIMEOUT');
  const anyNotRun = phaseResults.some(row => row.status === 'NOT RUN');
  let suiteResult = 'ALL PHASES PASS';
  if (anyFail || anyNotRun) {
    suiteResult = 'NOT GREEN (fail/timeout/skip — do not treat as full-suite pass)';
  }
  console.info(`[e2e] Suite result: ${suiteResult}`);
  console.info(`[e2e] Total duration: ${Math.round(totalMs / 1000)}s exit=${exitCode}`);

  const matrixPath = writeMachineReport({
    headHint: 'local-working-tree',
    continueOnError,
    python: {
      path: python.path,
      version: python.version,
      prefix: python.prefix,
      basePrefix: python.basePrefix,
    },
    suiteResult,
    exitCode,
    totalMs,
    phases: phaseResults,
  });

  const playwrightOut = join(frontendRoot, '.playwright-results');
  try {
    const artifactCount = readdirSync(playwrightOut, { recursive: true }).filter(
      entry => typeof entry === 'string' && !entry.endsWith('/'),
    ).length;
    console.info(`[e2e] Playwright artifacts: ${playwrightOut} (${artifactCount} entries)`);
  } catch {
    console.warn(`[e2e] Playwright artifacts: ${playwrightOut} (directory missing)`);
  }
  console.info(`[e2e] Phase matrix: ${matrixPath}`);

  process.exitCode = exitCode;
}

main().catch(error => {
  console.error('Could not run Playwright:', error);
  process.exitCode = 1;
});
