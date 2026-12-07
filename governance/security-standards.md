# Security Standards

_Defining the security posture of this machine and all connected gateways._

<!-- observed: 2026-11-21 | status: active | last audit: 2026-11-21 -->

## Model Security

### Approved Models

| Model | Status | Notes |
|-------|--------|-------|
| `Qwen3.6-35B-A3B-4bit` | ✅ Current default | All agents on host and Alice. 262K context, 8K output, non-reasoning. |
| `Qwen3.8-27B-4bit` | ⚠️ Available, unassigned | Not currently assigned to any agent. |
| `Qwen3-Coder-Next-4bit` | ⚠️ Available, unassigned | Coder variant. |
| `QwQ-32B-8bit` | ❌ Not for production | Reasoning model — not assigned to any agent. |
| `Ornith-1.5-*` (VLM) | ⚠️ Available, unassigned | Vision models, not currently assigned. |
| `Muse-Glimmer-30B` | ⚠️ Available, unassigned | Not currently assigned. |

**Model assignment rules:**
- All agents use `Qwen3.6-35B-A3B-4bit` (non-reasoning) by default.
- Reasoning models (QwQ) are explicitly excluded from production assignment.
- Models are loaded via OMLX at `http://127.0.0.1:8000/v1` (host) / `http://192.168.139.3:8000/v1` (Alice).

### Model Lifecycle

- **Evaluation:** New models are audited when weights become available in `/Volumes/external/LLM/mlx-community/`.
- **Assignment:** New models require testing before assignment to any agent.
- **Sunset:** A model is sunset when a better alternative is available and tested. The old model remains assigned to all agents until manually updated.
- **No cloud costs:** All models run locally via OMLX. Zero external API usage.

## Network Security

### Gateway Configuration

| Gateway | Address | Port | Status | Exposure |
|---------|---------|------|--------|----------|
| Host | 192.168.50.233 | 18790 | Running (pid 42440) | Local network only (loopback ws://127.0.0.1:18790, dashboard on LAN) |
| Alice VM | 192.168.139.94 | 18789 | Running (OrbStack) | OrbStack internal network |

**Tailscale:** Disabled (confirmed via `openclaw status`). No external exposure.

### Firewall Rules

- Host gateway listens on loopback (ws://127.0.0.1:18790) for WebSocket connections.
- Dashboard accessible on LAN (192.168.50.233:18790) — local network only.
- Alice accessible via OrbStack's NAT network (192.168.139.x) — not routable from WAN.
- No open ports to the internet.

## SSH Security

### Access Control

- **SSH command:** `ssh alexlam@Alice@orb`
- **SSH config:** `~/.orbstack/ssh/config`
- **SSH key:** `~/.orbstack/ssh/id_ed25519`
- **Authorized users:** Only `alexlam` (gateway owner).
- **Key rotation:** Manual — keys are managed by OrbStack. No automated rotation currently in place.

### SSH Policies

- SSH access to Alice is from this machine only (local network).
- Isolated/subagents CANNOT SSH (missing keys in sandboxed environment — known limitation).
- SSH keys are stored locally and NOT tracked by git (`.gitignore` excludes `~/.orbstack/`).

## Data Handling

### Git-Tracked (safe to push)

- Core governance docs (AGENTS.md, SOUL.md, etc.)
- Catalog documentation (models.md)
- Governance scripts (if tracked)
- Infrastructure docs (machine names, ports, IP ranges)

### Git-Ignored (never push)

- `infra/` — per-machine documentation (contains IPs, ports, hostnames)
- `*.log` — log files
- `*.key` / `*.pem` — any key files

### Local-Only (never push, never share)

- SSH keys (`~/.orbstack/ssh/`)
- Gateway auth tokens (local only)
- Credentials, API keys, secrets (stored in OpenClaw secrets, not in files)
- Memory vault data (external drive)

## Credential Management

| Type | Storage | Git-Tracked? |
|------|---------|--------------|
| SSH keys | `~/.orbstack/ssh/` | ❌ No |
| Gateway tokens | OpenClaw config (local) | ❌ No |
| Secrets | OpenClaw secrets system | ❌ No |
| Model weights | `/Volumes/external/LLM/` | ❌ N/A (binary) |

**Rule:** Credentials live in OpenClaw's built-in secrets system or local config. Never in text files. Never pushed to git.

## Audit Schedule

- **Gateways:** Checked daily via automations (heartbeat)
- **Model status:** Checked weekly via OMLX health checks
- **SSH access:** Reviewed monthly
- **Firewall exposure:** Verified on setup and after network changes
- **Agent security:** Reviewed per agent lifecycle event
