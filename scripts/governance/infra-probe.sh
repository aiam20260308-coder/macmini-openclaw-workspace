#!/usr/bin/env bash
# infra-probe.sh
# Read-only snapshot of live infrastructure state across all registered gateways.
# Used by the weekly governance drift-check automation: the agent runs this,
# diffs the output against governance/gateways.md + infra/*.md, and authors
# any corrections itself (the script NEVER writes docs).
#
# Targets are data-driven: see scripts/governance/probe-targets.env
# (one line per gateway: name|type|ssh_target|gateway_port).
# To add a new system: add a registry line + write its infra/ doc.
#
# Usage: scripts/governance/infra-probe.sh
# Output: JSON to stdout. Exit 0 on success; degraded sections are marked
# with {"error": ...} values.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REGISTRY="$SCRIPT_DIR/probe-targets.env"

OPENCLAW_BIN="$HOME/.openclaw/bin/openclaw"
command -v openclaw >/dev/null 2>&1 && OPENCLAW_BIN="$(command -v openclaw)"
VM_OPENCLAW="/home/alexlam/.openclaw/bin/openclaw"
# Array, not string: unquoted $VAR word-splitting differs between bash and zsh.
SSH_OPTS=(-o ConnectTimeout=10 -o BatchMode=yes)

[[ -f "$REGISTRY" ]] || { echo '{"error":"probe-targets.env missing"}'; exit 1; }

host_json() {
  "$OPENCLAW_BIN" "$@" --json 2>/dev/null || echo '{"error":"probe-failed"}'
}

vm_json() { # $1=ssh-target, rest=openclaw args
  local target="$1"; shift
  # </dev/null: ssh must not consume the read-loop's stdin (would skip next target)
  ssh "${SSH_OPTS[@]}" "$target" "$VM_OPENCLAW $* --json" 2>/dev/null </dev/null || echo '{"error":"probe-failed"}'
}

vm_health() { # $1=ssh-target, $2=port
  local target="$1" port="$2"
  ssh "${SSH_OPTS[@]}" "$target" "curl -s --max-time 5 http://127.0.0.1:$port/health" 2>/dev/null </dev/null || echo '{"error":"unreachable"}'
}

local_health() { # $1=port
  curl -s --max-time 5 "http://127.0.0.1:$1/health" 2>/dev/null || echo '{"error":"unreachable"}'
}

SECTIONS=""
TMP="$(mktemp /tmp/infra-probe-XXXXXX.json)"
OUT="$(mktemp /tmp/infra-probe-out-XXXXXX.json)"
trap 'rm -f "$TMP" "$OUT"' EXIT

while IFS='|' read -r name type ssh_target port || [[ -n "$name" ]]; do
  # skip blanks and comments
  [[ -z "${name// }" || "$name" == \#* ]] && continue

  if [[ "$type" == "local" ]]; then
    version="$("$OPENCLAW_BIN" --version 2>/dev/null | tr -d '\n' || echo unknown)"
    status="$(host_json gateway status)"
    channels="$(host_json config get channels)"
    agents="$(host_json agents list)"
    automations="$(host_json automations list)"
    health="$(local_health "$port")"
  elif [[ "$type" == "ssh" ]]; then
    version="$(ssh "${SSH_OPTS[@]}" "$ssh_target" "$VM_OPENCLAW --version" 2>/dev/null </dev/null || echo unreachable)"
    status='{"error":"not-applicable-for-remote-targets"}'
    channels="$(vm_json "$ssh_target" config get channels)"
    agents="$(vm_json "$ssh_target" agents list)"
    automations="$(vm_json "$ssh_target" automations list)"
    health="$(vm_health "$ssh_target" "$port")"
  else
    version="unknown-target-type:$type"
    status="{\"error\":\"unknown-target-type\"}"
    channels="{\"error\":\"unknown-target-type\"}"
    agents="{\"error\":\"unknown-target-type\"}"
    automations="{\"error\":\"unknown-target-type\"}"
    health="{\"error\":\"unknown-target-type\"}"
  fi

  comma=","

  # printf (not heredoc): JSON values may contain quotes/apostrophes that
  # would break double-quoted heredoc string expansion.
  printf '  "%s": {\n' "$name" >> "$TMP"
  printf '    "type": "%s",\n' "$type" >> "$TMP"
  printf '    "version": "%s",\n' "$version" >> "$TMP"
  printf '    "gateway_status": %s,\n' "$status" >> "$TMP"
  printf '    "channels": %s,\n' "$channels" >> "$TMP"
  printf '    "agents": %s,\n' "$agents" >> "$TMP"
  printf '    "automations": %s,\n' "$automations" >> "$TMP"
  printf '    "health": %s\n' "$health" >> "$TMP"
  printf '  }%s\n' "$comma" >> "$TMP"
done < "$REGISTRY"

{
  printf '{\n'
  printf '  "probe_time": "%s",\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  printf '  "registry": "%s",\n' "$REGISTRY"
  # All sections carry a trailing comma; strip it from the last one.
  content="$(cat "$TMP")"
  content="${content%$'\n'}"
  content="${content%,}"
  printf '%s\n' "$content"
  printf '}\n'
} > "$OUT"

rm -f "$TMP"
cat "$OUT"
