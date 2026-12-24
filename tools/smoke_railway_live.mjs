#!/usr/bin/env node
/**
 * Live Railway HTTP smoke — real deployed origin, no Playwright mockTelegramWebApp.
 *
 * Playwright E2E runs in Chromium and cannot execute inside the Telegram client
 * (WebView, safe areas, BackButton). The local matrix therefore uses synthetic
 * signed initData via mockTelegramWebApp (frontend/e2e/telegram.ts). This script
 * is the parallel tier: hit the public Railway build over HTTPS.
 *
 * Env (no secrets in repo):
 *   RAILWAY_PUBLIC_BASE_URL | RAILWAY_PUBLIC_URL | INVITE_BASE_URL — HTTPS origin
 *   INVITE_EXPECTED_SHA — optional; compares GET /health git_sha (see verify_railway_invite_sha.py)
 *
 * Exit 0 on pass or skip (unset base URL). Exit 1 on failed checks.
 */

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

function resolveBaseUrl() {
  const raw = (
    process.env.RAILWAY_PUBLIC_BASE_URL
    || process.env.RAILWAY_PUBLIC_URL
    || process.env.INVITE_BASE_URL
    || ''
  ).trim();
  return raw.replace(/\/$/, '');
}

async function fetchWithTimeout(url, { timeoutMs = 20_000, accept = 'application/json' } = {}) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: ac.signal,
      headers: { Accept: accept },
      redirect: 'follow',
    });
    const text = await response.text();
    let json = null;
    if (accept.includes('json') && text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
    }
    return { response, text, json };
  } finally {
    clearTimeout(timer);
  }
}

async function probeHealth(base) {
  for (const path of ['/health', '/api/health']) {
    try {
      const { response, json } = await fetchWithTimeout(`${base}${path}`);
      if (response.ok && json && typeof json === 'object') {
        return { path, status: response.status, body: json };
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.warn(`[railway-smoke] ${path} failed: ${detail}`);
    }
  }
  return null;
}

async function main() {
  const base = resolveBaseUrl();
  if (!base) {
    console.log(
      'SKIP: set RAILWAY_PUBLIC_BASE_URL (or RAILWAY_PUBLIC_URL / INVITE_BASE_URL) to run live Railway smoke.',
    );
    process.exit(0);
  }

  console.log(`[railway-smoke] probing ${base}`);

  const health = await probeHealth(base);
  if (!health) {
    console.error('[railway-smoke] FAIL: /health and /api/health did not return JSON 200');
    process.exit(1);
  }

  const status = health.body.status;
  if (status !== 'healthy') {
    console.error(`[railway-smoke] FAIL: health status=${JSON.stringify(status)} via ${health.path}`);
    process.exit(1);
  }
  console.log(`[railway-smoke] OK health (${health.path}) status=healthy git_sha=${health.body.git_sha ?? 'null'}`);

  try {
    const { response, json } = await fetchWithTimeout(`${base}/ready`);
    if (!response.ok) {
      console.error(`[railway-smoke] FAIL: GET /ready HTTP ${response.status}`);
      process.exit(1);
    }
    if (!json || json.status !== 'ready') {
      console.error(`[railway-smoke] FAIL: /ready body=${JSON.stringify(json)}`);
      process.exit(1);
    }
    console.log('[railway-smoke] OK /ready');
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error(`[railway-smoke] FAIL: /ready ${detail}`);
    process.exit(1);
  }

  try {
    const { response, text } = await fetchWithTimeout(`${base}/`, {
      accept: 'text/html,application/xhtml+xml',
    });
    if (!response.ok) {
      console.error(`[railway-smoke] FAIL: GET / HTTP ${response.status}`);
      process.exit(1);
    }
    const lowered = text.toLowerCase();
    const looksLikeSpa = lowered.includes('<!doctype html') || lowered.includes('<div id="root"');
    if (!looksLikeSpa) {
      console.error('[railway-smoke] FAIL: GET / did not look like the built Mini App shell');
      process.exit(1);
    }
    console.log('[railway-smoke] OK GET / serves Mini App HTML shell');
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error(`[railway-smoke] FAIL: GET / ${detail}`);
    process.exit(1);
  }

  const expectedSha = (process.env.INVITE_EXPECTED_SHA || '').trim();
  if (expectedSha) {
    const py = process.env.E2E_PYTHON || process.env.PYTHON || 'python';
    const script = join(repoRoot, 'tools', 'verify_railway_invite_sha.py');
    const verify = spawnSync(
      py,
      [script, '--base-url', base, '--expected', expectedSha],
      { cwd: repoRoot, encoding: 'utf-8' },
    );
    if (verify.stdout) process.stdout.write(verify.stdout);
    if (verify.stderr) process.stderr.write(verify.stderr);
    if (verify.status !== 0) {
      console.error('[railway-smoke] FAIL: git_sha verify (invite gate)');
      process.exit(verify.status === 2 ? 1 : verify.status ?? 1);
    }
    console.log('[railway-smoke] OK git_sha matches INVITE_EXPECTED_SHA');
  } else {
    console.log('[railway-smoke] SKIP git_sha compare (INVITE_EXPECTED_SHA unset)');
  }

  console.log('[railway-smoke] PASS');
  process.exit(0);
}

main().catch((error) => {
  console.error('[railway-smoke] FAIL:', error);
  process.exit(1);
});