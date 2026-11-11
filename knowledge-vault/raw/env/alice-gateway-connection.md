---
title: Alice Gateway Connection
created: 2026-11-12
status: active
tags:
  - alice
  - gateway
  - orbstack
  - device-pairing
---

## Alice (VM) — Gateway Reference

Alice is OpenClaw running inside an OrbStack VM on Lam's Mac mini.

### Connection Details

| Field | Value |
|---|---|
| Access method | SSH via OrbStack |
| OrbStack binary | `/usr/local/bin/orbctl` |
| Gateway URL | `http://192.168.139.94:18789` |
| Gateway port | 18789 |
| OpenClaw version | 2026.11.1 |
| Model | vllm/Qwen3.6-35B-A3B-4bit |
| Config path | `/home/alexlam/.openclaw/openclaw.json` |

### Important Notes

- **Commands must run through OrbStack**, not raw SSH:
  - ✅ `orbctl run openclaw <command>`
  - ❌ `ssh alice openclaw <command>` (openclaw not in Alice's PATH)

- **OrbStack alias**: configured as `alice` in `~/.ssh/config`

### Key Commands

- `orbctl run openclaw status` — check runtime
- `orbctl run openclaw devices list` — check pairing state
- `orbctl run openclaw agent --message "..."` — execute agent
- `orbctl run openclaw gateway call status` — check gateway
- `orbctl run cat /home/alexlam/.openclaw/openclaw.json` — read config

### Version Mismatch

- **Host**: 2026.11.2 (full CLI)
- **Alice**: 2026.11.1 (limited CLI, `cli` clientMode)

Known quirks on Alice:
- Aliased subcommands may fail (e.g. `nodes join-code` → must use `devices join-code`)
- `openclaw config get` may report "unset" even when file has the value
- Some CLI commands require explicit `--token` and `--url` flags

### Device Pairing

My device (ID: `aa5af86c...`) is paired with Alice's gateway with operator scope.

### What's Available on Alice

- Telegram bot (configured)
- Discord bot (configured)
- vLLM model provider
- Core tools: file read/write, search, exec, session status
- Web tools: configured (search + fetch enabled)
