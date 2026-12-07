# Resource Allocation Policy

_Defining how system resources (memory, CPU, model context, disk) are allocated and managed across all agents and gateways._

<!-- observed: 2026-11-21 | status: active | last audit: 2026-11-21 -->

## Current Resource Layout

### Host (LamのMac mini)

| Resource | Value | Notes |
|----------|-------|-------|
| OS | macOS 27.2.1 (arm64) | Apple Silicon |
| Node | db6db9230343e40381ad0af14474a05c21f23ac455879b522dff3ff90e5c1777 | Unique ID |
| Gateway | 192.168.50.233:18790 | Running (pid 42440) |
| Model | Qwen3.6-35B-A3B-4bit | ~18GB VRAM, 262K context, 8K max output |
| Agents | 2 (main, ciso) | Both on same gateway |
| Sessions | 13 active at last audit | |
| Telemetry | Disabled | Update checks only |
| Tailscale | Disabled | No external exposure |

### Alice (OrbStack VM)

| Resource | Value | Notes |
|----------|-------|-------|
| Type | Ubuntu arm64 VM | OrbStack containerized VM |
| Gateway | 192.168.139.94:18789 | Internal network |
| Model | Qwen3.6-35B-A3B-4bit | Same model as host (independent instance) |
| OMLX | 192.168.139.3:8000 | Separate OMLX endpoint |
| SSH access | 192.168.139.94 | Dynamic IP (managed by OrbStack) |
| Agents | Unknown (pending audit) | |

## Resource Allocation Rules

### Model Context Limits

| Parameter | Value | Applies To |
|-----------|-------|------------|
| Context window | 262K tokens | All agents (host + Alice) |
| Max output | 8K tokens | All agents (host + Alice) |
| Reasoning | Disabled (non-reasoning) | All productive agents |
| Model | Qwen3.6-35B-A3B-4bit (4-bit quantized) | All agents |

### Memory Priorities

1. **Core gateways** (host + Alice) — always running, highest priority.
2. **OMLX model loading** — ~18GB VRAM per instance. Only one model loaded at a time (host and Alice are separate instances).
3. **Automations** (heartbeat, memory-dreaming, vault-maintenance) — off-peak (2-3 AM HKT), background priority.
4. **Ad-hoc subagent sessions** — spawned on demand, terminated on completion.

### CPU Allocation

- No CPU reservations (single-machine setup).
- Off-peak automation (3 AM) avoids competition with active use.
- Subagent sessions run in-process, no separate CPU reservation.

### Disk Usage

| Location | Purpose | Threshold |
|----------|---------|-----------|
| `/Volumes/external/LLM/` | Model weights (MLX format) | Monitor total size (~72GB+ for all models) |
| `~/.openclaw/workspace/` | Workspace, configs, git repo | Monitor workspace size |
| `~/.openclaw/` | OpenClaw runtime, logs, session data | Monitor for log accumulation |
| `~/Library/Logs/` | System and gateway logs | Clear on schedule or when disk < 10% free |

**Cleanup threshold:** When disk usage exceeds 90%, clear old logs and inactive session data.

## When to Add Resources

| Trigger | Action |
|---------|--------|
| New agent added | Verify model fit (~18GB VRAM), check if concurrent OMLX instance is needed |
| Disk usage > 80% | Clean logs, remove unused model weights, audit workspace |
| Concurrent heavy usage | Consider model unloading / swapping (currently not needed) |
| New models evaluated | Check VRAM fit before assignment (see models.md catalog) |

## Current Constraints

- **Single machine** — all compute on one Mac mini (plus Alice VM on same hardware).
- **Model unloading** — loading a different model requires unloading the current one (not automated).
- **No GPU** (Apple Silicon unified memory) — model loading competes with system memory.
- **Off-peak windows** — scheduled tasks run 1-3 AM HKT to avoid competition.

## Review Schedule

- **Monthly:** Check disk usage, model load status.
- **Quarterly:** Review agent count vs. resource capacity.
- **On-demand:** Before assigning a new model or adding a new agent.
