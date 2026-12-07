# Models Catalog

_Central directory of all models available through OMLX. Referenced by `infra/host.md`, `infra/alice.md`, and `infra/tutoral.md`._

<!-- observed: 2026-12-04 | status: active -->

## Fleet Standard (2026-12-04)

**All gateways are aligned on `Qwen4-35B-A3B-oQ4e-mtp`.** Reason: limited RAM on the Mac mini means we cannot keep two large models resident or switch between them cheaply — one model everywhere avoids loading churn.

| Gateway | Agent(s) | Model |
|---------|----------|-------|
| Host (192.168.50.233:18790) | main, ciso (via defaults) | `vllm/Qwen4-35B-A3B-oQ4e-mtp` (fallback: Qwen3.6-35B-A3B-4bit on main) |
| Alice (192.168.139.94:18789) | defaults + 7 pinned agents | `vllm/Qwen4-35B-A3B-oQ4e-mtp` |
| Tutoral (192.168.139.106:18791) | main (defaults) | `vllm/Qwen4-35B-A3B-oQ4e-mtp` |

Note: Qwen4 emits reasoning tokens (`reasoning_content`); provider entries register it with `reasoning: false` so reasoning stays hidden unless toggled via `/reasoning`. This works — the host session runs on it.

## OMLX Model Registry

OMLX serves all models on `http://127.0.0.1:8000/v1` (host) and `http://192.168.139.3:8000/v1` (VMs). 10 models available as of 2026-12-04.

### Currently Available

| Model ID | Type | Engine | Context | Notes |
|----------|------|--------|---------|-------|
| `Qwen4-35B-A3B-oQ4e-mtp` | LLM | batched | 262K | **FLEET STANDARD** — added 2026-12-04, reasoning output, ~70 tok/s |
| `Qwen3.6-35B-A3B-4bit` | LLM | batched | 262K | Previous fleet default; now host fallback only |
| `Qwen3.8-27B-4bit` | LLM | batched | ? | Available, not currently assigned |
| `Qwen3-Coder-Next-4bit` | LLM | batched | 262K | Coder variant, large context |
| `QwQ-32B-8bit` | LLM | batched | 131K | Q-anthropic style (reasoning) |
| `Inkling-2-Mini-oQ4e-mtp` | LLM | ? | ? | Available, not currently assigned |
| `Ornith-1.5-35B-A3B-oQ4e-mtp` | VLM (vision) | vlm | 262K | Supports images, MTP patch |
| `Ornith-1.5-35B-A3B-oQ8e-fixed-mtp` | VLM (vision) | vlm | 262K | Supports images, MTP patch |
| `Muse-Glimmer-30B-OptiQ-4bit` | LLM | ? | 131K | Available, not currently assigned |
| `gpt-oss-20b-MLX-8bit` | LLM | ? | 131K | Available, not currently assigned |

### Not Available (missing weights)

| Model ID | Status | Notes |
|----------|--------|-------|
| `Ornith-1.5-35B-A3B-8bit` | ❌ Missing | No model weights found in `/Volumes/external/LLM/mlx-community/Ornith-1.5-35B-A3B-8bit` |

### Currently Used

- **Host (main agent):** `Qwen4-35B-A3B-oQ4e-mtp` (fallback: Qwen3.6-35B-A3B-4bit)
- **Host (ciso agent):** inherits defaults → `Qwen4-35B-A3B-oQ4e-mtp`
- **Alice (all agents):** `Qwen4-35B-A3B-oQ4e-mtp`
- **Tutoral (main agent):** `Qwen4-35B-A3B-oQ4e-mtp`
- **Cost:** $0 (local OMLX)

## Resource Considerations

| Model | VRAM (approx) | Fits on this machine? |
|-------|---------------|----------------------|
| Qwen4-35B-A3B-oQ4e-mtp | ~18GB | ✅ (host; VMs access via OMLX on host) |
| Qwen3.6-35B-A3B-4bit | ~18GB | ✅ (host; VMs access via OMLX on host) |
| Qwen3.8-27B-4bit | ~14GB | ✅ (both machines) |
| QwQ-32B-8bit | ~16GB | ✅ (both machines) |
| Qwen3-Coder-Next-4bit | ~18GB | ✅ (both machines) |
| Ornith VLM variants | ~21-37GB | ✅ (host), ⚠️ Alice (15GB may be tight for VLM) |
| Muse-Glimmer-30B | ~15GB | ✅ (both machines) |

Notes:
- Host: 64GB RAM, 12 cores (M-series)
- Alice: 15GB RAM, 11 cores (Ubuntu arm64)
- Tutoral: 15GB RAM (Ubuntu arm64)
- OMLX handles GPU allocation automatically
- **Policy (2026-12-04):** keep ONE primary model loaded fleet-wide; avoid assigning different models to different gateways unless memory allows

## Maintenance

_Update this file when models are added, removed, or reassigned via OMLX._

| Section | How to Update |
|---------|---------------|
| Available Models | On host: `curl http://127.0.0.1:8000/v1/models -H "Authorization: Bearer <key from ~/.omlx/settings.json auth.api_key>"` |
| Not Available Models | Check OMLX logs: `cat ~/Library/Application\ Support/omlx/logs/server.log \| grep "Failed to discover"` — update the ❌ list |
| Currently Used | Update `infra/host.md`, `infra/alice.md`, `infra/tutoral.md` when you assign a different model to an agent |
| Resource Table | Check OMLX logs for model sizes: `grep "Discovered model" ~/Library/Application\ Support/omlx/logs/server.log` — update VRAM estimates and machine fit status |

_When done, update the `<!-- observed: YYYY-MM-DD | status: active -->` line at the top._
