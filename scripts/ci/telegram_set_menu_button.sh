#!/usr/bin/env bash
# Set Bot API chat menu button to the Mini App URL (replaces manual BotFather step).
# Requires BOT_TOKEN in the environment. Does not print secrets.
set -euo pipefail

MINI_APP_URL="${1:-}"
BUTTON_TEXT="${2:-Otevřít Doupě Draka}"

if [ -z "${BOT_TOKEN:-}" ]; then
  echo "::error::BOT_TOKEN is not set"
  exit 1
fi

if [ -z "$MINI_APP_URL" ]; then
  echo "::error::MINI_APP_URL argument is required"
  exit 1
fi

# Long polling: clear webhook if one was set earlier.
curl -sfS -X POST "https://api.telegram.org/bot${BOT_TOKEN}/deleteWebhook" \
  -H "Content-Type: application/json" \
  -d '{"drop_pending_updates":false}' >/dev/null

export MINI_APP_URL BUTTON_TEXT
payload=$(python3 - <<PY
import json, os
url = os.environ["MINI_APP_URL"]
text = os.environ["BUTTON_TEXT"]
print(json.dumps({
  "menu_button": {
    "type": "web_app",
    "text": text,
    "web_app": {"url": url},
  }
}))
PY
)

response=$(curl -sfS -X POST "https://api.telegram.org/bot${BOT_TOKEN}/setChatMenuButton" \
  -H "Content-Type: application/json" \
  -d "$payload")

echo "$response" | python3 -c "
import sys, json
d = json.load(sys.stdin)
if not d.get('ok'):
    print('::error::setChatMenuButton failed:', d)
    sys.exit(1)
print('setChatMenuButton ok')
"