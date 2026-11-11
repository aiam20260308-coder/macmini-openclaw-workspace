---
title: Alice (OrbStack VM)
created: 2026-11-11
updated: 2026-11-11
status: active
---

# Alice (OrbStack VM)

## Hardware / VM

- **VM Name:** Alice
- **Type:** OrbStack Linux VM (ubuntu)
- **OS:** Ubuntu 26.04.1 LTS (Resolute Raccoon) arm64
- **Kernel:** Linux 7.2.12-orbstack-00394-gbecdd6130068
- **Architecture:** aarch64 (arm64)
- **RAM:** 3.0 GB
- **OrbStack IP:** 192.168.139.94

## OpenClaw

- **Version:** 2026.11.1 (stable)
- **Gateway:** local mode, port **18789**
  - Dashboard: http://192.168.139.94:18789/
  - WebSocket: ws://127.0.0.1:18789
  - Auth: token-based
- **Service:** systemd user service, running (pid 273)
- **Node runtime:** Node.js 24.22.1
- **Tailscale:** off

## Model Provider

- **Provider:** vLLM (OMLX local)
- **Endpoint:** http://192.168.139.3:8000/v1 (LAN IP — model runs on host, accessed via VM's LAN)
- **Model:** Qwen3.6-35B-A3B-4bit (same as host)

## Agents

- **main** — default agent (OpenClaw Default)
  - Default model: vllm/Qwen3.6-35B-A3B-4bit

## Sessions

3 stored:
- `agent:main:cron:0ebf26` — cron (last active ~12h ago)
- `agent:main:main` — direct
- `agent:main:discord:channel:1563596152019091638` — group (discord:1563596150903148626#一般)

## Channels

| Channel | Status | Token |
|---------|--------|-------|
| Telegram | ON | 8792637611:AAEhIqcUmIIQJBRPWB3Pzi_kEBzVZssWHmI (len 46) |
| Discord | ON | MTU27214439634309293.GSf_eY.aXrmyT81Vx8X_Lr_jJU2RHtZcN8V_zz6AdXixs |

## Plugins (46/71 enabled)

- **vllm** — model provider (enabled)
- **discord** — Discord channel (enabled)
- All other stock plugins disabled (same baseline as host)

## Key Paths

- Config: `/home/alexlam/.openclaw/openclaw.json`
- Data: `/home/alexlam/.openclaw/agents/main/agent/openclaw-agent.sqlite`

## Notes

- Alice runs independently (separate tokens, separate agents)
- Shared the same OMLX model provider via LAN (192.168.139.3:8000)
- Previously configured with remote gateway to host (ws://192.168.50.233:18789) — may need review
- 17 warnings after recent OpenClaw update (from 2026.10.10 → 2026.11.1)
- No SSH config file (`~/.ssh/config` missing)
- No MCP servers configured

## See Also

- [[alice-gateway-connection]] — how to connect and communicate with Alice's OpenClaw CLI
