# Infrastructure Update Guide

_How to update every documentation file in the infrastructure map. Follow this when making changes to any system._

<!-- observed: 2026-11-25 | status: active -->

## Files to Maintain

| File | Purpose | Scope |
|------|---------|-------|
| `governance/ports.md` | Quick reference: ports, IPs, SSH | All systems |
| `governance/gateways.md` | Full config: all services, channels, agents, health | All systems |
| `infra/host.md` | Host Mac mini details | Host only |
| `infra/alice.md` | Alice VM details | Alice only |
| `infra/tutoral.md` | Tutoral VM details | Tutoral only |
| `INFRASTRUCTURE.md` | Master index (top-level map) | Entire structure |

## When to Update

- **Always:** Gateway changes (port, bind, auth, channels)
- **Always:** New system added or removed
- **When:** Channels configured/removed (Telegram/Discord tokens set)
- **When:** Agent added/removed/changed
- **When:** OMLX config changes (baseUrl, models)
- **When:** VM network changes (IP, subnet)
- **When:** System resources change (disk, RAM, OS)
- **Periodic:** Health checks, session stats, model counts

## Updating `governance/ports.md`

**What changes:** Port numbers, IPs, SSH methods, historical changes.

```bash
# 1. Check which ports are in use across all systems
echo "=== Host ports ==="
ss -tlnp 2>/dev/null | grep -E '1878[0-9]|1879[0-9]'

echo "=== Alice ports ==="
ssh alexlam@Alice@orb "ss -tlnp 2>/dev/null" 2>&1

echo "=== Tutoral ports ==="
ssh alexlam@Tutoral@orb "ss -tlnp 2>/dev/null" 2>&1

# 2. Check network addresses
echo "=== Host local + OrbStack IP ==="
ifconfig | grep 'inet ' | grep '192.168' | head -2

echo "=== VM IPs ==="
ssh alexlam@Alice@orb "hostname -I | tr -d ' '" 2>&1
ssh alexlam@Tutoral@orb "hostname -I | tr -d ' '" 2>&1
```

**Update these sections:**
- `Gateway Ports (OpenClaw)` table — list port, bind, service, accessible-from
- `Network Addresses` table — local IP, OrbStack IP per system
- `Historical Changes` — add a row at top: date, system, old port, new port, reason

## Updating `governance/gateways.md`

**What changes:** Full config for any gateway — ports, OMLX, channels, agents, health.

### Host updates

```bash
# Gateway info
openclaw gateway status 2>&1 | grep -E 'port|bind|CLI Version|Gateway Version|Heap'

# Channels (returns redacted tokens — good enough)
openclaw config get channels --json 2>&1 | head -20

# OMLX models
curl -s http://localhost:8000/v1/models 2>&1 | python3 -c "import sys,json; d=json.load(sys.stdin); print(f'OMLX models: {len(d.get(\"data\",[]))}')" 2>&1 || curl -s http://localhost:8000/v1/models 2>&1 | head -3

# Agent list
openclaw agents list 2>&1
```

### Alice updates

```bash
# Gateway info
ssh alexlam@Alice@orb "/home/alexlam/.openclaw/bin/openclaw gateway status 2>&1" 2>&1 | grep -E 'port|bind|CLI Version|Gateway Version|Heap'

# Channels (returns redacted tokens)
ssh alexlam@Alice@orb "/home/alexlam/.openclaw/bin/openclaw config get channels --json 2>&1" 2>&1 | head -10

# OMLX via remote
ssh alexlam@Alice@orb "curl -s http://192.168.139.3:8000/v1/models 2>&1 | head -3" 2>&1

# Agent list
ssh alexlam@Alice@orb "/home/alexlam/.openclaw/bin/openclaw agents list 2>&1" 2>&1

# Health check
ssh alexlam@Alice@orb "curl -s http://127.0.0.1:18789/health 2>&1" 2>&1
```

### Tutoral updates

```bash
# Gateway info
ssh alexlam@Tutoral@orb "/home/alexlam/.openclaw/bin/openclaw gateway status 2>&1" 2>&1 | grep -E 'port|bind|CLI Version|Gateway Version|Heap'

# Channels (returns redacted tokens)
ssh alexlam@Tutoral@orb "/home/alexlam/.openclaw/bin/openclaw config get channels --json 2>&1" 2>&1 | head -10

# OMLX via remote
ssh alexlam@Tutoral@orb "curl -s http://192.168.139.3:8000/v1/models 2>&1 | head -3" 2>&1

# Agent list
ssh alexlam@Tutoral@orb "/home/alexlam/.openclaw/bin/openclaw agents list 2>&1" 2>&1

# Health check
curl -s http://127.0.0.1:18791/health 2>&1
```

**Update these sections in `gateways.md`:**
- `### Gateway Configuration` table — port, bind, mode, auth, dashboard, CLI version, version, service, heap
- `### Channels` table — enabled status, config details (guild/channel IDs, bot policies)
- `### Health` table — gateway health check, model serving status
- `### Agents` table — agent name, model, max concurrent

**⚠️ Important:** Never write actual bot tokens or API keys to docs. All secrets appear as `__OPENCLAW_REDACTED__` — exactly how OpenClaw config output displays them.

## Updating `infra/host.md`

```bash
# System info
system_profiler SPHardwareDataType 2>&1
uname -r 2>&1

# Disk
df -h / 2>&1

# OpenClaw version
openclaw --version 2>&1

# Gateway status
openclaw gateway status 2>&1 | head -10

# Agents
openclaw agents list 2>&1

# Heartbeats
openclaw heartbeats list 2>&1

# Channels
openclaw channels list 2>&1

# Skills
openclaw skills list 2>&1

# Models
curl -s http://127.0.0.1:8000/v1/models 2>&1 | python3 -c "import sys,json; d=json.load(sys.stdin); print(f'Models: {len(d.get(\"data\",[]))}')" 2>&1 || echo "OMLX unreachable"

# Node connections
openclaw nodes list 2>&1
```

**Update these sections:**
- `System Info` — OS, resources, Node ID
- `OpenClaw Gateway` — dashboard URL, port, version, exposure status
- `Agents` — table (agent name, workspace, model, routing)
- `Heartbeats` — per-agent schedules
- `Skills Installed` — list
- `MCP Servers` — table (server, status, protocol, notes)
- `Models` — table (agent, model, endpoint, context, max output, reasoning)
- `Node Connections` — paired nodes

## Updating `infra/alice.md` / `infra/tutoral.md`

Commands differ per VM but follow the same pattern. Use the commands listed in each file's "Maintenance" section. The key commands:

```bash
# System info
ssh alexlam@<VM>@orb "cat /etc/os-release | head -5 && openclaw --version 2>&1 && df -h / | tail -1" 2>&1

# Gateway status
ssh alexlam@<VM>@orb "/home/alexlam/.openclaw/bin/openclaw gateway status 2>&1" 2>&1 | grep -E 'port|bind|CLI Version|Gateway Version|Heap'

# Channels (redacted tokens)
ssh alexlam@<VM>@orb "/home/alexlam/.openclaw/bin/openclaw config get channels --json 2>&1" 2>&1 | head -10

# Agents
ssh alexlam@<VM>@orb "/home/alexlam/.openclaw/bin/openclaw agents list 2>&1" 2>&1

# Sessions
ssh alexlam@<VM>@orb "/home/alexlam/.openclaw/bin/openclaw sessions list 2>&1" 2>&1

# Health check
ssh alexlam@<VM>@orb "curl -s http://127.0.0.1:<PORT>/health 2>&1" 2>&1
```

## Updating `INFRASTRUCTURE.md`

**When to update:**
- A new system is added or removed (update `## Overview` table)
- A new file is added to `governance/` or `infra/` (update `## Index` and `## Directory Structure`)
- A reference file's purpose changes (update `## References`)

**Do NOT update the per-system details** — that belongs in the specific file. Only update the index-level information here.

## Quick Checklist

Before committing any changes:

- [ ] **Ports correct?** New systems use the next free port (18792, 18793, ...). Checked against `ss -tlnp` on all systems.
- [ ] **Tokens redacted?** No raw bot tokens, API keys, or secrets in docs. Only `__OPENCLAW_REDACTED__`.
- [ ] **Status updated?** `<!-- observed: YYYY-MM-DD | status: active -->` at the top of each file.
- [ ] **Master index updated?** If a file was added/removed, `INFRASTRUCTURE.md` reflects it.
- [ ] **Health verified?** Gateway returns `{"ok":true,"status":"live"}` on all live systems.

## Historical Change Log Pattern

For `governance/ports.md` historical changes:

```markdown
| Date | System | Old Value | New Value | Reason |
```

Example:
```markdown
| 2026-11-25 | Tutoral | 18790 (conflict) | 18791 | Port conflict with host resolved |
```

This is how we track port conflicts and other changes over time.

## Future: Automation (TODO)

When we implement automated updates, the scripts should:
1. Run the verification commands above on all systems
2. Parse the output into the appropriate table format
3. Compare with current docs — only update changed sections
4. Update the `<!-- observed: -->` line
5. Log changes to a changelog (maybe `governance/audit-trail.md`)

For now, manual updates are fine. The guide above is all you need.
