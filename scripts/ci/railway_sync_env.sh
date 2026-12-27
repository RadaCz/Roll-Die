#!/usr/bin/env bash
# Upsert Railway service variables via GraphQL (no values in logs).
set -euo pipefail

required=(RAILWAY_TOKEN RAILWAY_PROJECT_ID RAILWAY_ENVIRONMENT_ID RAILWAY_SERVICE_ID)
for k in "${required[@]}"; do
  if [ -z "${!k:-}" ]; then
    echo "::error::Missing env $k — see docs/DEPLOYMENT.md § Pipeline automation"
    exit 1
  fi
done

VAR_NAMES=(
  TELEGRAM_STARS_ENABLED
  CLOSED_BETA_LITE_ONLY
  BOT_TOKEN
  BOT_API_TOKEN
  MINI_APP_URL
  CORS_ORIGINS
  LLM_PROVIDER
)

python3 - <<'PY'
import json
import os
import urllib.request

token = os.environ["RAILWAY_TOKEN"]
project = os.environ["RAILWAY_PROJECT_ID"]
environment = os.environ["RAILWAY_ENVIRONMENT_ID"]
service = os.environ["RAILWAY_SERVICE_ID"]

names = [
    "TELEGRAM_STARS_ENABLED",
    "CLOSED_BETA_LITE_ONLY",
    "BOT_TOKEN",
    "BOT_API_TOKEN",
    "MINI_APP_URL",
    "CORS_ORIGINS",
    "LLM_PROVIDER",
]

query = """
mutation variableUpsert($input: VariableUpsertInput!) {
  variableUpsert(input: $input)
}
"""


def upsert(name: str, value: str) -> None:
    body = json.dumps(
        {
            "query": query,
            "variables": {
                "input": {
                    "projectId": project,
                    "environmentId": environment,
                    "serviceId": service,
                    "name": name,
                    "value": value,
                }
            },
        }
    ).encode()
    req = urllib.request.Request(
        "https://backboard.railway.app/graphql/v2",
        data=body,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        payload = json.load(resp)
    if payload.get("errors"):
        raise SystemExit(f"Railway GraphQL error for {name}: {payload['errors']}")
    print(f"Railway variable upsert ok: {name}")


for name in names:
    value = os.environ.get(name, "").strip()
    if not value:
        print(f"Skip unset var: {name}")
        continue
    upsert(name, value)

print("Railway env sync finished.")
PY