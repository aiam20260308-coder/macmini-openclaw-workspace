# Gateway Registry

_Documentation for all OpenClaw gateways and supporting services. Updated on every change._

<!-- observed: 2026-12-07 | status: active -->

## Architecture Overview

```
Mac mini (Host)
  └── OMLX (vLLM) @ 127.0.0.1:8000  — 10 models
        ├── Host OpenClaw Gateway  @ 18790
        ├── Alice (VM) OpenClaw    @ 18789
        └── Tutoral (VM) OpenClaw  @ 18791

OrbStack Virtual Network: 192.168.139.0/24
  192.168.139.3  ← Host (gateway to OMLX for VMs)
  192.168.139.94 ← Alice
  192.168.139.106← Tutoral
```

## Host (LamのMac mini)

**Type:** Physical Mac mini (headless)
**OS:** macOS 27.2.1 (arm64)
**Status:** ✅ Active

### Gateway Configuration

| Setting | Value |
|---------|-------|
| Port | 18790 |
| Bind | LAN (0.0.0.0) |
| Mode | Local (default profile) |
| Auth | Token-based (token stored in `~/.openclaw/openclaw.json`) |
| Dashboard | http://192.168.50.233:18790/ |
| CLI Version | 2026.11.9 (0032b1d) |
| Gateway Version | 2026.11.9 (0032b1d) |
| Service | LaunchAgent (`~/Library/LaunchAgents/ai.openclaw.gateway.plist`) |
| Heap | 8192 MiB (16384 MiB constrained capacity) |

### Model Provider

| Provider | Base URL | API | Model |
|----------|----------|-----|-------|
| vllm | http://127.0.0.1:8000/v1 | openai-completions | Qwen4-35B-A3B-oQ4e-mtp (fleet standard since 2026-12-04; fallback Qwen3.6-35B-A3B-4bit) |

### OMLX (Local)

| Setting | Value |
|---------|-------|
| Address | 127.0.0.1:8000 (host loopback) |
| VMs access | 192.168.139.3:8000 (via OrbStack subnet) |
| Models available | 10 (fleet standard: Qwen4-35B-A3B-oQ4e-mtp) |
| API key | Stored in `~/.omlx/settings.json` |

### Channels

| Channel | Status | Config |
|---------|--------|--------|
| Telegram | ✅ Enabled | Bot token in config, `requireMention: true`, DM policy: `pairing`, restricted to user 85293219900 |
| Discord | ✅ Enabled | Bot "Alice" (app 1563596517301035069), token stored in config, server **AIam** (guild 1563596150903148626), channel 1563596152019091638 (一般), DM policy: `pairing` |

**⚠️ Security note:** All bot tokens and API keys are stored as `__OPENCLAW_REDACTED__` in this document. Actual secrets are only in each system's `~/.openclaw/openclaw.json` and `~/.omlx/settings.json`. Never write actual tokens to documentation files.

### Network

| Interface | IP |
|-----------|----|
| Local network | 192.168.50.233 |
| OrbStack subnet | 192.168.139.3 |

### Agents

| Agent | Model | Max Concurrent |
|-------|-------|---------------|
| main (system) | vllm/Qwen4-35B-A3B-oQ4e-mtp | 48 |
| Subagents | | 8 |

### Health

| Check | Result |
|-------|--------|
| Gateway | `{"ok":true,"status":"live"}` |
| Model serving | ✅ 10 models |

---

## Alice (VM)

**Type:** OrbStack VM (Ubuntu arm64)
**IP:** 192.168.139.94
**Status:** ✅ Active

### Gateway Configuration

| Setting | Value |
|---------|-------|
| Port | 18789 |
| Bind | LAN (0.0.0.0) |
| Mode | Local |
| Auth | Token-based (unique token per instance) |
| Dashboard | http://192.168.139.94:18789/ |
| CLI Version | 2026.11.1 (4ffdd20) |
| Gateway Version | 2026.11.1 (4ffdd20) |
| Service | systemd user (`openclaw-gateway.service`) |
| Heap | 8019 MiB (16384 MiB constrained capacity) |

### Model Provider

| Provider | Base URL | API | Model |
|----------|----------|-----|-------|
| vllm | http://192.168.139.3:8000/v1 | openai-completions | Qwen4-35B-A3B-oQ4e-mtp (fleet standard since 2026-12-04) |

### OMLX (Remote)

| Setting | Value |
|---------|-------|
| Address | 192.168.139.3:8000 (host's OrbStack IP) |
| Hosted on | Host Mac mini (local OMLX) |
| API key | Stored in Alice's `~/.openclaw/openclaw.json` |

### Channels

| Channel | Status | Config |
|---------|--------|--------|
| Telegram | ✅ Enabled | Bot token in config, `requireMention: true`, DM policy: `pairing` |
| Discord | ✅ Enabled | Server **AIam** (guild 1563596150903148626), channel 1563596152019091638 (一般); DM policy: `pairing` |

### SSH Access

```bash
ssh alexlam@Alice@orb                    # Via OrbStack alias (recommended)
ssh alexlam@192.168.139.94               # Direct IP (fallback)
```

Key: `~/.orbstack/ssh/id_ed25519`

### Agents

| Agent | Model | Max Concurrent |
|-------|-------|---------------|
| main (system) | vllm/Qwen4-35B-A3B-oQ4e-mtp | 44 |
| Subagents | | 8 |

### Heartbeat

| Setting | Value |
|---------|-------|
| Heartbeat | Disabled (`every: 0m`) |

### Health

| Check | Result |
|-------|--------|
| Gateway | `{"ok":true,"status":"live"}` |
| Model serving | ✅ (via host OMLX) |

---

## Tutoral (VM)

**Type:** OrbStack VM (Ubuntu 26.04 arm64)
**IP:** 192.168.139.106
**Status:** ✅ Active (configured 2026-12-04: Discord bot + LoggerBot + class-assistant agent)

### Gateway Configuration

| Setting | Value |
|---------|-------|
| Port | 18791 |
| Bind | LAN (0.0.0.0) |
| Mode | Local |
| Auth | Token-based (unique token per instance) |
| Dashboard | http://192.168.139.106:18791/ |
| CLI Version | 2026.11.10 |
| Gateway Version | 2026.11.10 |
| Service | systemd user (`openclaw-gateway.service`) |
| Heap | 8019 MiB (16384 MiB physical capacity) |

### Model Provider

| Provider | Base URL | API | Model |
|----------|----------|-----|-------|
| vllm | http://192.168.139.3:8000/v1 | openai-completions | Qwen4-35B-A3B-oQ4e-mtp (fleet standard since 2026-12-04) |

### OMLX (Remote)

| Setting | Value |
|---------|-------|
| Address | 192.168.139.3:8000 (host's OrbStack IP) |
| Hosted on | Host Mac mini (local OMLX) |
| API key | Stored in Tutoral's `~/.openclaw/openclaw.json` |

### Channels

| Channel | Status | Config |
|---------|--------|--------|
| Telegram | ❌ Not configured | Discord only, per Lam's preference |
| Discord | ✅ Enabled | Bot "Tutorial bot#0107" (app 1577599369539100685). Allowlisted servers: **林sir** (guild 1563595898079027350, channel 1577938271332470826) and **AIam** (guild 1563596150903148626, all channels via `"*"` — added 2026-12-07 for cross-bot comms with Alice) |

### SSH Access

```bash
ssh alexlam@Tutoral@orb                    # Via OrbStack alias (recommended)
ssh alexlam@192.168.139.106                # Direct IP (fallback)
```

Key: `~/.orbstack/ssh/id_ed25519`

**⚠️ Isolation:** VM cannot SSH back to the Mac mini (VM's public key not in host `authorized_keys`). One-way access only, by design.

### Agents

| Agent | Model | Max Concurrent | Notes |
|-------|-------|---------------|-------|
| main | vllm/Qwen4-35B-A3B-oQ4e-mtp | 44 | 🗂️ AI Assistant — class assistant for Math Tutoral |
| Subagents | | 8 | |

**Agent config (2026-12-04):**
- Identity files: `IDENTITY.md`, `SOUL.md`, `AGENTS.md` in VM workspace (originals in `.backup-templates/`)
- Tool allowlist: `read, ls, exec, process, write, edit, apply_patch, message` — all other tools blocked
- Owner marking: `commands.ownerAllowFrom = ["discord:170727204500668416", "discord:1563594784377937931"]` (alexlam233 + aiam0308, both Lam's accounts)
- User separation: `math-tutoral-logger/users-map.md` maps Discord IDs to roles; students see only their own records
- Reference copies: `ongoing-projects/math-tutoral/vm-agent-config/` on Mac mini

### LoggerBot (voice activity logger)

- Path: `~/.openclaw/workspace/math-tutoral-logger/` (Node.js + discord.js)
- Logs voice join/leave/move events to `logs/voice-activity.log` (append-only)
- Separate from the OpenClaw gateway process; does not respond to messages
- ✅ systemd user service `math-tutoral-logger.service` (installed 2026-12-04, `Restart=always`, restart-tested; was an ad-hoc process before, which died silently)

### System Resources

| Resource | Value |
|----------|-------|
| Disk | 123 GB (4% used, 120 GB free) |
| Memory | 15 GB total (13 GB free) |
| Swap | 16 GB |

### Health

| Check | Result |
|-------|--------|
| Gateway | `{"ok":true,"status":"live"}` |
| Model serving | ✅ 10 models (via host OMLX) |

### ⚠️ Outstanding Items

- Systemd TimeoutStopSec warning (host reboot drain time — set to 330 for full drain)
- Test owner marking after restart (verify `senderIsOwner: true`)

---

## Port Summary (Quick Reference)

| System | Gateway Port | Model Serving Port | SSH |
|--------|-------------|-------------------|-----|
| Host (me) | 18790 | 8000 (local) | 22 |
| Alice (VM) | 18789 | 8000 (remote, 192.168.139.3) | 22 |
| Tutoral (VM) | 18791 | 8000 (remote, 192.168.139.3) | 22 |

## OMLX Models Available

10 models served from host OMLX:

- **Qwen4-35B-A3B-oQ4e-mtp** ← FLEET STANDARD (all gateways, since 2026-12-04)
- Qwen3.6-35B-A3B-4bit (host fallback only)
- QwQ-32B-8bit
- Qwen3-Coder-Next-4bit
- Qwen3.8-27B-4bit
- Inkling-2-Mini-oQ4e-mtp
- Muse-Glimmer-30B-OptiQ-4bit
- Ornith-1.5-35B-A3B-oQ4e-mtp
- Ornith-1.5-35B-A3B-oQ8e-fixed-mtp
- gpt-oss-20b-MLX-8bit

## References

- [governance/ports.md](governance/ports.md) — Quick port lookup table
- [INFRASTRUCTURE.md](../INFRASTRUCTURE.md) — Master infrastructure map
- [infra/](../infra/) — Machine-specific details (host.md, alice.md, tutoral.md)
