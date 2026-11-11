---
title: Host Environment (Mac mini)
created: 2026-11-11
updated: 2026-11-11
status: active
---

# Host Environment (Mac mini)

## Hardware

- **Model:** Mac mini (Mac16,11)
- **Chip:** Apple M4 Pro (arm64)
- **Cores:** 12 (8 Performance + 4 Efficiency)
- **Memory:** 64 GB
- **Model Number:** Z1JV001XAZP/A
- **OS:** macOS 27.2.1 (Darwin 27.2.0)
- **Local IP:** 192.168.50.233

## OpenClaw

- **Version:** 2026.11.2 (stable)
- **Node runtime:** Node.js 26.12.1
- **Gateway:** local mode, port **18790**
  - Dashboard: http://192.168.50.233:18790/
  - WebSocket: ws://127.0.0.1:18790
  - Auth: token-based
- **Service:** LaunchAgent installed, loaded, running (pid 2267)
- **Tailscale:** off

## Model Provider

- **Provider:** vLLM (OMLX local)
- **Endpoint:** http://192.168.139.3:8000/v1 (LAN IP — accessible from other VMs)
- **Model:** Qwen3.6-35B-A3B-4bit
- **Context window:** 128,000 tokens
- **Max output:** 8,192 tokens
- **Reasoning:** disabled
- **API:** openai-completions
- **Accessible at:** 192.168.139.3:8000 (use LAN IP for cross-VM access)

## Agents

| Agent | Name | Workspace | Tools |
|-------|------|-----------|-------|
| main | (default) | ~/.openclaw/workspace | full |
| ciso | ClawGuardian 🛡️ | ~/.openclaw/workspace-ciso | none (restricted) |

- **Max concurrent sessions:** 48 (main), 8 (subagents)
- **Sandbox:** off (backend: none)
- **Heartbeat:** 30m (main), disabled (ciso, openclaw)

## Channels

| Channel | Status | Detail |
|---------|--------|--------|
| Telegram | ON / OK | Token `8674…qBZk` (len 46), 1/1 accounts |
| Discord | ON / OK | configured, guild 1563596150903148626 |

## Sessions

10 stored, using vllm model with 3 store locations.

Active sessions (examples):
- `agent:main:main` — direct (active just now)
- `agent:main:cron` — cron (recent)
- `agent:ciso:main` — direct (6d ago)
- `agent:main:discord:channel:1563596152019091638` — group (8d ago, 90k/128k tokens, 52% cached)
- `agent:main:dashboard` — direct (5d ago, 59k/128k tokens)

## Plugins (46/71 enabled, key ones)

- **vllm** — model provider (enabled)
- **telegram** — Telegram channel (enabled)
- **discord** — Discord channel (enabled)
- **browser** — browser tool (enabled)
- **memory-core** — core memory search (enabled)
- **deepgram** — audio transcription (enabled)
- **elevenlabs** — speech synthesis (enabled)
- **github** — GitHub links (enabled)
- **node-pair** — device pairing (enabled)
- **file-transfer** — node file operations (enabled)
- **canvas** — widget panel (enabled)
- **searxng** — web search (enabled, v10.9)

## MCP Servers

- **knowledge-vault** — read-only vault access (5 tools: list_directory, read_file, search_files, search_content, read_multiple_files)
  - Server: `/Users/alexlam/.openclaw/workspace/knowledge-vault-mcp/index.mjs`
  - Runtime: `/Users/alexlam/.openclaw/runtime/service/bun`

## Nodes

- 1 paired node: self (Lam's Mac mini)
  - Node ID: `db6db9230343e40381ad0af14474a05c21f23ac455879b522dff3ff90e5c1777`
  - Last connect: ~42 min ago

## Key Paths

- Workspace: `/Users/alexlam/.openclaw/workspace`
- CISO workspace: `/Users/alexlam/.openclaw/workspace-ciso`
- Config: `/Users/alexlam/.openclaw/openclaw.json`
- OpenClaw runtime: `/Users/alexlam/.openclaw/runtime/2026.11.2-release-b556fdf457b0-2026-11-08T12-16-05.000Z/`
- Bun service: `/Users/alexlam/.openclaw/runtime/service/bun`
- Knowledge vault MCP: `/Users/alexlam/.openclaw/workspace/knowledge-vault-mcp/`
