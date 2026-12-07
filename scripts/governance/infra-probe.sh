#!/bin/bash
# infra-probe.sh
# Read-only snapshot of live infrastructure state across all gateways.
# Used by the weekly governance drift-check automation: the agent runs this,
# diffs the output against governance/gateways.md + infra/*.md, and authors
# any corrections itself (the script NEVER writes docs).
#
# Usage: scripts/governance/infra-probe.sh
# Output: JSON to stdout. Exit 0 on success; degraded sections are marked.

set -uo pipefail

OPENCLAW_BIN="$HOME/.openclaw/bin/openclaw"
command -v openclaw >/dev/null 2>&1 && OPENCLAW_BIN="$(command -v openclaw)"
VM_OPENCLAW="/home/alexlam/.openclaw/bin/openclaw"
SSH_OPTS="-o ConnectTimeout=10 -o BatchMode=yes"

host_json() {
  "$OPENCLAW_BIN" "$@" --json 2>/dev/null || echo '{"error":"probe-failed"}'
}

vm_json() { # $1=ssh-target, rest=openclaw args
  local target="$1"; shift
  ssh $SSH_OPTS "$target" "$VM_OPENCLAW $* --json" 2>/dev/null || echo '{"error":"probe-failed"}'
}

vm_health() { # $1=ssh-target, $2=port
  local target="$1" port="$2"
  ssh $SSH_OPTS "$target" "curl -s --max-time 5 http://127.0.0.1:$port/health" 2>/dev/null || echo '{"error":"unreachable"}'
}

HOST_VERSION="$("$OPENCLAW_BIN" --version 2>/dev/null | tr -d '\n' || echo unknown)"
HOST_STATUS="$(host_json gateway status)"
HOST_CHANNELS="$(host_json config get channels)"
HOST_AGENTS="$(host_json agents list)"
HOST_AUTOMATIONS="$(host_json automations list)"
HOST_HEALTH="$(curl -s --max-time 5 http://127.0.0.1:18790/health 2>/dev/null || echo '{"error":"unreachable"}')"

ALICE_TARGET="alexlam@192.168.139.94"
ALICE_VERSION="$(ssh $SSH_OPTS "$ALICE_TARGET" "$VM_OPENCLAW --version" 2>/dev/null || echo unreachable)"
ALICE_CHANNELS="$(vm_json "$ALICE_TARGET" config get channels)"
ALICE_AGENTS="$(vm_json "$ALICE_TARGET" agents list)"
ALICE_HEALTH="$(vm_health "$ALICE_TARGET" 18789)"

TUTORIAL_TARGET="alexlam@192.168.139.106"
TUTORIAL_VERSION="$(ssh $SSH_OPTS "$TUTORIAL_TARGET" "$VM_OPENCLAW --version" 2>/dev/null || echo unreachable)"
TUTORIAL_CHANNELS="$(vm_json "$TUTORIAL_TARGET" config get channels)"
TUTORIAL_AGENTS="$(vm_json "$TUTORIAL_TARGET" agents list)"
TUTORIAL_HEALTH="$(vm_health "$TUTORIAL_TARGET" 18791)"

cat <<EOF
{
  "probe_time": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "host": {
    "version": "$HOST_VERSION",
    "gateway_status": $HOST_STATUS,
    "channels": $HOST_CHANNELS,
    "agents": $HOST_AGENTS,
    "automations": $HOST_AUTOMATIONS,
    "health": $HOST_HEALTH
  },
  "alice": {
    "version": "$ALICE_VERSION",
    "channels": $ALICE_CHANNELS,
    "agents": $ALICE_AGENTS,
    "health": $ALICE_HEALTH
  },
  "tutorial": {
    "version": "$TUTORIAL_VERSION",
    "channels": $TUTORIAL_CHANNELS,
    "agents": $TUTORIAL_AGENTS,
    "health": $TUTORIAL_HEALTH
  }
}
EOF
