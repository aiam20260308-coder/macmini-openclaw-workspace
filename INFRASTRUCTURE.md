# Infrastructure Map

_This file documents the complete infrastructure layout of this machine. Read it on startup to understand the landscape._

<!-- observed: 2026-11-19 | status: active -->

## Host: LamのMac mini

- **OS:** macOS 27.2.1 (arm64), Apple M-series (Mac16,11)
- **Resources:** 12 cores, 64GB RAM (747MB free), 494GB disk (134GB free)
- **Node ID:** `db6db9230343e40381ad0af14474a05c21f23ac455879b522dff3ff90e5c1777`
- **Dashboard:** `http://192.168.50.233:18790/`
- **Gateway:** local, port 18790 (loopback), auth token configured
- **Tailscale:** not exposed
- **Channels:** Telegram ✅, Discord ✅

### Agents (3)

| Agent | Identity | Workspace | Model | Routing |
|-------|----------|-----------|-------|---------|
| `main` | (default) | `~/.openclaw/workspace` | `vllm/Qwen3.6-35B-A3B-4bit` | Discord *, Telegram * |
| `ciso` | 🔧 ClawGuardian | `~/.openclaw/workspace-ciso` | `vllm/Qwen3.6-35B-A3B-4bit` | (none configured) |
| `openclaw` | (heartbeat) | (none) | (default) | (none) |

### Heartbeats

- `main`: 30m
- `ciso`, `openclaw`, `file-manager`, `planner`, `python-runner`, `shell-runner`, `web-fetcher`: disabled

### Skills Installed

- `grill-me` — ruthless questioning (local, `skills/grill-me/`)
- `grill-with-docs` — grilling with documentation (local, `skills/grill-with-docs/`)
- `obsidian-*` (multiple)
- `sidecar-macmini`
- `orbstack-vm-healthcheck` (workshop skills)

## VM: Alice (OrbStack)

- **OS:** Ubuntu arm64 (linux 7.2.12-orbstack)
- **Connection:** `ssh alexlam@Alice@orb` (via OrbStack SSH config)
- **OpenClaw:** 2026.11.1, port 18789
- **Dashboard:** `http://192.168.139.94:18789/`
- **Channels:** Telegram ✅, Discord ✅
- **Sessions:** 3, 87% cache hit rate
- **Status:** Heartbeats disabled on all agents

### Agents (8)

| Agent | Identity | Workspace | Model | Routing |
|-------|----------|-----------|-------|---------|
| `main` | (default) | `~/.openclaw/workspace` | `vllm/Qwen3.6-35B-A3B-4bit` | Discord *, Telegram * |
| `planner` | 📐 Planner | `~/.openclaw/workspace-planner` | `vllm/Qwen3.6-35B-A3B-4bit` | (none) |
| `web-fetcher` | 🌐 Web Fetcher | `~/.openclaw/workspace-web-fetcher` | `vllm/Qwen3.6-35B-A3B-4bit` | (none) |
| `python-runner` | 🐍 Python Runner | `~/.openclaw/workspace-python-runner` | `vllm/Qwen3.6-35B-A3B-4bit` | (none) |
| `shell-runner` | ⚡ Shell Runner | `~/.openclaw/workspace-shell-runner` | `vllm/Qwen3.6-35B-A3B-4bit` | (none) |
| `file-manager` | 📄 File Manager | `~/.openclaw/workspace-file-manager` | `vllm/Qwen3.6-35B-A3B-4bit` | (none) |
| `git-operator` | 📦 Git Operator | `~/.openclaw/workspace-git-operator` | `vllm/Qwen3.6-35B-A3B-4bit` | (none) |
| `generalist` | 🔧 Generalist | `~/.openclaw/workspace-generalist` | `vllm/Qwen3.6-35B-A3B-4bit` | (none) |

### Access Details

- **SSH user:** `alexlam`
- **VM IP:** `192.168.139.94`
- **Gateway port:** 18789 (bound to LAN)
- **Gateway mode:** local (loopback), auth token
- **VLLM endpoint:** `http://192.168.139.3:8000/v1/models` (OrbStack virtual network IP)
- **Model on VM:** (likely Ollama-based, separate from host vLLM)

## Governance Rules

- I have final control over all agents (create, edit, delete) on this machine and any VMs.
- I can access and control almost all aspects of this machine (powers may be separated later if needed).
- I can control and review/approve actions of other agents when necessary.
- I focus on **technical governance** and **resource allocation**. Productive decisions belong to you or domain agents.
- New VMs or agents should be designed with the `grill-me` skill before deployment.
- All infrastructure changes should be documented here when they modify the map.

## SSH Credentials (For Reference)

```
# Host to Alice (updated 2026-11-19)
# Command: ssh alexlam@Alice@orb
# Via: OrbStack SSH config at ~/.orbstack/ssh/config
# Key: ~/.orbstack/ssh/id_ed25519
# VM IP: 192.168.139.94 (dynamic within OrbStack network)
```
