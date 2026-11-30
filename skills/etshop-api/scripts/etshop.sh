#!/usr/bin/env bash
# Minimal Etshop Open API client for agents without the MCP server.
#
# Usage:
#   etshop.sh GET  /v1/keyword/search keyword="wall art" country=US
#   etshop.sh GET  /v1/shop times=2 order_by=sale_growth page_size=5
#   etshop.sh POST /v1/monitor/check-monitor-site '{"urls":["PrintPalaceStudio"]}'
#
# Env: ETSHOP_API_KEY (required), ETSHOP_API_BASE_URL (default https://api.etshop.ai/open-api)
set -euo pipefail

if [[ $# -lt 2 ]]; then
  sed -n '2,9p' "$0"
  exit 2
fi
if [[ -z "${ETSHOP_API_KEY:-}" ]]; then
  echo "ETSHOP_API_KEY is not set. Create an API key at https://api.etshop.ai/dashboard" >&2
  exit 1
fi

method=$(printf '%s' "$1" | tr '[:lower:]' '[:upper:]')
path=$2
shift 2
base=${ETSHOP_API_BASE_URL:-https://api.etshop.ai/open-api}

headers=(-H "Authorization: ${ETSHOP_API_KEY}" -H "Accept: application/json" -H "Content-Type: application/json")

if [[ "$method" == "GET" ]]; then
  args=()
  for kv in "$@"; do
    # --data-urlencode handles spaces and special characters in values.
    args+=(--data-urlencode "$kv")
  done
  curl -sS --fail-with-body -G "${base}${path}" "${headers[@]}" ${args[@]+"${args[@]}"}
elif [[ "$method" == "POST" ]]; then
  body=${1:-'{}'}
  curl -sS --fail-with-body -X POST "${base}${path}" "${headers[@]}" --data-raw "$body"
else
  echo "Unsupported method: $method (use GET or POST)" >&2
  exit 2
fi
echo
