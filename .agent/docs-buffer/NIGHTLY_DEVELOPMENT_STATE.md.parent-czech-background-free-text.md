# STATE buffer — Czech MVP background free text + WebView prep (2026-12-24)

## Prior tip (verified)

- `9cb78c4949c0d4e47bd45360ffa2c7c51cd85e7a` — [CI **51487576890**](https://github.com/RadaCz/Roll-Die/actions/runs/51487576890) **success** (first-fight reaction coach playpass).

## This slice (pending push / CI)

- **Engine:** Czech free-text verbs for all six MVP backgrounds (`background_features.py`) — parity with soldier rank pattern; no new mechanics.
- **Harness:** `market-criminal-contact-free-text-ui.spec.ts` — CS typed criminal contact at Goblin Market + reload flags.
- **Tests:** `test_mvp_background_czech_free_text` + bandit creative `pass_watch` binding coverage.
- **WebView prep:** `scripts/verify_railway_invite_from_env.ps1` + DEPLOYMENT.md Railway SHA section (mockTelegram SOT callout).

## Still deferred (unchanged)

- Arcane Tradition, bulk spell catalog, forced-movement OA rules, Chapter 2 hooks.
- Physical Telegram WebView + Railway runtime SHA **not claimed** until env verify exits 0 on prod host.