#!/bin/bash
# Alice Health Check Script
# Checks network, system, and agent status on Alice VM
# Uses OrbStack SSH: ssh alexlam@Alice@orb

set -euo pipefail

ALICE_CMD="ssh -o ConnectTimeout=10 -q alexlam@Alice@orb"

echo "=== Alice Health Check ==="
echo "Timestamp: $(date -u '+%Y-%m-%d %H:%M:%S UTC')"
echo ""

# 1. Network checks
echo "--- Network ---"
# Check GitHub reachability from Alice
GITHUB_CHECK=$($ALICE_CMD "curl -s -o /dev/null -w 'GitHub: %{http_code} (%{time_total}s)' https://api.github.com/" 2>&1)
echo "$GITHUB_CHECK"

# Check OMLX endpoint (localhost from Alice's perspective)
OMLX_CHECK=$($ALICE_CMD "curl -s -o /dev/null -w 'OMLX: %{http_code} (%{time_total}s)' http://127.0.0.1:8000/v1/models" 2>&1)
echo "$OMLX_CHECK"

# Check if OMLX is reachable via network IP
NET_OMLX=$($ALICE_CMD "curl -s -o /dev/null -w 'Network OMLX: %{http_code}' http://192.168.139.3:8000/v1/models" 2>&1)
echo "$NET_OMLX"

echo ""

# 2. System checks
echo "--- System ---"
$ALICE_CMD "uptime | sed 's/^/  /'"
$ALICE_CMD "df -h / | sed 's/^/  /'"
$ALICE_CMD "free -h | grep Mem | sed 's/^/  /'"
echo ""

# 3. OpenClaw checks
echo "--- OpenClaw ---"
$ALICE_CMD "openclaw status 2>&1 | head -15" 2>&1
$ALICE_CMD "openclaw agents list 2>&1" 2>&1

echo ""
echo "=== End of Health Check ==="
