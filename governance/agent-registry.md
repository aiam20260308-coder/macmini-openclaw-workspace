# Agent Registry

_Authoritative list of all agents across all gateways. Update on every agent lifecycle event._

<!-- observed: 2026-12-04 | status: active | last audit: 2026-12-04 -->

## Host Gateway (LamのMac mini)

| Agent | Gateway | Identity | Model | Routing | Status | Notes |
|-------|---------|----------|-------|---------|--------|-------|
| **main** | 192.168.50.233:18790 | 🔱 The Governor | Qwen4-35B-A3B-oQ4e-mtp (262K context, 32K output; fallback Qwen3.6) | Discord (all), Telegram (all) | ✅ active | Governance agent |
| **ciso** | 192.168.50.233:18790 | 🛡️ ClawGuardian (config) | Qwen4-35B-A3B-oQ4e-mtp (via defaults) | none (no routing rules) | ✅ active | Security agent, separate workspace |

**Sub-agents spawned** (ephemeral):
- Subagent sessions (e.g. `859ee392-6970-4300-8288-67a4efdfd45f`) — created on demand, auto-destroyed on completion

## Alice VM (OrbStack)

_Pending audit — cannot currently SSH into Alice from this session (isolated context lacks SSH keys)._

_To update this section: `ssh alexlam@Alice@orb` then `openclaw agents list`_

| Agent | Gateway | Status | Notes |
|-------|---------|--------|-------|
| _(pending audit)_ | 192.168.139.94:18789 | ? | Unknown |

## Tutoral VM (OrbStack)

| Agent | Gateway | Identity | Model | Routing | Status | Notes |
|-------|---------|----------|-------|---------|--------|-------|
| **main** | 192.168.139.106:18791 | 🗂️ AI Assistant | Qwen4-35B-A3B-oQ4e-mtp (via host OMLX) | Discord (default) | ✅ active | Class assistant for Math Tutoral server; configured 2026-12-04 |

**Tutoral agent details:**
- Tool allowlist: `read, ls, exec, process, write, edit, apply_patch, message` (all other tools blocked)
- Owner marking: `commands.ownerAllowFrom` = alexlam233 (discord:170727204500668416) + aiam0308 (discord:1563594784377937931)
- Identity files: IDENTITY.md / SOUL.md / AGENTS.md in VM workspace; reference copies in `ongoing-projects/math-tutoral/vm-agent-config/`
- User separation via `math-tutoral-logger/users-map.md` (students see only own records)
- Related non-agent process: LoggerBot (voice event logger, separate Node.js process, not an OpenClaw agent)

## Fleet Summary

| Gateway | Agents | Model | Automation Count |
|---------|--------|-------|-----------------|
| Host (192.168.50.233:18790) | 2 (main, ciso) | Qwen4-35B-A3B-oQ4e-mtp | 3 (heartbeat, memory-dreaming, vault-maintenance) |
| Alice (192.168.139.94:18789) | 8 (main + 7 domain agents) | Qwen4-35B-A3B-oQ4e-mtp | 1 (memory-dreaming) |
| Tutoral (192.168.139.106:18791) | 1 (main) | Qwen4-35B-A3B-oQ4e-mtp | 1 (memory-dreaming) |

## Agent Lifecycle Rules

1. **Create:** New agents must have a clear purpose, defined model assignment, and documented routing (if any).
2. **Review:** Each agent should be reviewed quarterly (or when its purpose becomes stale).
3. **Retire:** Inactive agents (no sessions for 30+ days) should be flagged for deletion.
4. **Record:** Every change must be recorded in this registry with the date and reason.

## Historical Changes

| Date | Action | Agent | Reason |
|------|--------|-------|--------|
| (first registry) | Created | main | Governance agent setup |
| (first registry) | Created | ciso | Security agent setup |
| 2026-12-04 | Configured | Tutoral: main | Class assistant identity, tool allowlist, owner marking (user-approved design) |
