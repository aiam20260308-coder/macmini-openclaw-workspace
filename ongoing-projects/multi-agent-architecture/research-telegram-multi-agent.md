# Research: Multi-Agent Orchestration (Telegram Bot Version) Deep-Dive

Date: 2026-11-12

Reference: https://github.com/yanyannoodle34-debug/multi-agent-or

---

## 1. Resources Needed

### Hardware Requirements
- **Python 3.11+** (uses `requirements.txt` — standard Python dependencies)
- **RAM**: ~2-4 GB (Python process + OpenRouter/LLM API calls; local model would be 4-8 GB if using local LLM directly)
- **Disk**: ~200MB (project + Python dependencies, no Docker/GPU)
- **CPU**: Standard — no GPU needed (LLM inference happens at API level; with local model via vLLM, the vLLM process would need GPU/RAM)
- **Network**: API access to LLM provider (OpenRouter, NVIDIA, Anthropic, or custom OpenAI-compatible endpoint)

### LLM Provider Requirements
- **Default**: OpenRouter (one API key, many models, OpenAI-compatible)
- **Alternatives**:
  - **NVIDIA NIM** (free API key, OpenAI-compatible)
  - **DeepSeek** (API key, OpenAI-compatible, models: deepseek-chat V3, deepseek-reasoner R1)
  - **Anthropic** (native SDK, Claude models)
  - **Custom OpenAI-compatible** — any backend with `base_url` + `api_key_env`
- **Does NOT require Claude specifically.** Can run on any OpenAI-compatible API.

### Minimum Viable Spec for Local Setup
| Resource | Minimum | Recommended |
|---|---|---|
| RAM | 2 GB | 4+ GB |
| CPU | 2 cores | 4+ cores |
| Disk | 200 MB | 1 GB |
| GPU | Not required | Not required (unless running local model via vLLM/Ollama) |

### For Our Setup (Alice's VLLM)
This project supports **custom OpenAI-compatible endpoints**. We could point it to Alice's vLLM (`192.168.139.3:8000`) by adding a custom provider block:
```yaml
providers:
  vllm:
    base_url: "http://192.168.139.3:8000/v1"
    api_key_env: "VLLM_API_KEY"  # or empty for local
    model: "Qwen3.6-35B-A3B-4bit"
```

**However**, this project runs on **cloud API LLMs** by default (OpenRouter/Anthropic/NVIDIA/DeepSeek). Running Qwen3.6-35B locally through it would require configuring a custom endpoint. The project doesn't explicitly test with Ollama or vLLM, but its design (any OpenAI-compatible endpoint) makes it theoretically compatible.

---

## 2. Setup Difficulty

### Installation (simple — 3 steps)

**Step 1: Install dependencies**
```bash
pip install -r requirements.txt
```

**Step 2: Configure (edit config.yaml)**
- Set provider (openrouter, nvidia, deepseek, anthropic, or custom)
- Set API keys per provider
- Configure specialist personas (Sales, Marketing, Operations, Engineering)
- Optionally enable memory
- Optionally configure Telegram bot token

**Step 3: Run**
```bash
python run.py "Your task here"
```

### Local Web Dashboard (optional)
```bash
python dashboard.py  # serves http://127.0.0.1:5000
```

### Telegram Bot (optional — key feature for us)
```bash
pip install python-telegram-bot>=21
export TELEGRAM_BOT_TOKEN=...  # from @BotFather
python telegram_bot.py  # starts the Telegram control bot
```

### Verdict on Setup Difficulty
**Very Easy** — This is the easiest of all projects we've researched. It's a Python script with a config file. The entire system runs from `pip install` + `python run.py`. No Docker, no Node.js, no complex setup.

**One-line setup**: `pip install -r requirements.txt && python run.py "plan the launch of our analytics dashboard"`

The only complexity is configuring the LLM provider and Telegram bot token — both are simple string replacements in `config.yaml`.

---

## 3. Maintenance Status

### GitHub Activity (from API — last 5 commits)

| Date | Commit | Author |
|---|---|---|
| **2026-09-27** | Fix provider-switch side effect; add offline test suite (33 tests passing) | Claude Opus 4.8 (co-authored with yanyannoodle34-debug) |
| **2026-09-27** | Merge PR #5 (provider fix) | yanyannoodle34-debug |
| **2026-08-20** | Merge PR #4 (docs) | yanyannoodle34-debug |
| **2026-08-17** | Add DeepSeek provider + live add/delete agents from Telegram | Claude Opus 4.8 |
| **2026-08-16** | Fix Telegram bot startup on Python 3.12+/3.14 | Claude Opus 4.8 |

### Assessment
- **Last commit: September 27, 2026** — roughly 2 months old at time of review
- **All functional commits are "Co-Authored-By: Claude Opus 4.8"** — this project was built using Claude Code (Anthropic's own GitHub integration). It's effectively a demonstration of what Claude can build.
- **No release versioning** — no semantic versioning, no changelog
- **Has an offline test suite** — 33 tests covering routing, CSV memory, roster overlay, and XML extraction (all passing)
- **No CI/CD, no Docker, no community/Discord** — appears to be a single-developer project (yanyannoodle34@gmail.com) using Claude Code to build
- **Code looks functional and well-structured** — modular design, clean architecture, PGP-verified commits
- **The project was explicitly designed to demonstrate the coordinator-workers pattern** — it may not receive future updates, as it appears to be a showcase rather than a product.
- **Interesting note**: The developer builds using Claude Code + Claude Opus 4.8, not just for the LLM tasks but for the actual project development (the project was written using Claude's own GitHub integration).

**Risk**: This is likely a single-developer project that may or may not receive updates. For our use case, this matters less because we're not relying on it as a service — we're evaluating its architecture, not depending on its maintenance.

---

## 4. Architecture & Design

### Architecture Diagram (from README)
```
 task
  ──────────► ┌─────────────────────────┐
              │ Coordinator (route)     │ picks specialists + writes briefs
              └────────────┬────────────┘
              ┌─────────────┼─────────────┐ (parallel fan-out)
              ▼             ▼             ▼
          ┌───────┐ ┌─────────┐ ┌───────────┐
          │ Sales │ │ Marketing│ │ Operations │  each primed with its
          └───┬───┘ └────┬────┘ └─────┬─────┘  own CSV memory, then
              │    ▲     │    ▲     │    ▲      records its result back
          ──┴───────────────────┴───────────────────┘  data/<agent>.csv (Excel)
              ┌────────────▼────────────┐
          deliverable ◀─── │ Coordinator (synthesize)│ merges outputs
              └─────────────────────────┘
```

### How It Works (step by step)
1. **Input**: User gives a task (via CLI, dashboard, or Telegram)
2. **Routing**: Coordinator LLM reads the task and selects which specialists to engage (a subset of the roster)
3. **Brief Writing**: Coordinator writes tailored instructions for each selected specialist
4. **Parallel Fan-out**: All selected specialists run **concurrently** (bounded by `max_concurrency`)
5. **Per-Agent Memory**: Each specialist is primed with its most recent memory entries (past `memory.recall` entries, default 3)
6. **Result Recording**: Each specialist records its output to `data/<agent>.csv`
7. **Synthesis**: Coordinator merges outputs, resolves hand-offs, produces final deliverable
8. **Memory Update**: Each specialist's result is appended to its own CSV

### Compare to Our Planned Architecture
| Aspect | Our Plan | This Project | Match? |
|---|---|---|---|
| Coordinator-workers | Custom OpenClaw agents | Coordinator LLM + Python specialists | ✅ Same pattern |
| Routing | OpenClaw `sessions_spawn` (LLM makes routing decision) | Coordinator LLM picks specialists | ✅ Same pattern |
| Parallel fan-out | `sessions_spawn` with multiple `agentId` | `concurrent.futures` with `max_concurrency` | ✅ Same pattern |
| Aggregation | Orchestrator collects results | Coordinator synthesizes outputs | ✅ Same pattern |
| Per-agent memory | Custom Memory Keeper agent | CSV per agent, recall past entries | ⚠️ They use files, we use OpenClaw agents |
| Telegram interface | Direct via OpenClaw | Telegram bot with inline buttons | ✅ They have this |
| Error handling | Orchestrator retry/fallback | Retries (backoff), partial synthesis on failure | ⚠️ They handle it in Python |
| Local model support | Qwen3.6 via vLLM | Custom OpenAI-compatible endpoints | ✅ Theoretically, yes |
| Configuration | AGENTS.md per agent | `config.yaml` with provider, personas, memory | ⚠️ They use YAML, we use OpenClaw config |

**Key insight**: The routing architecture (coordinator reads task → routes to subset of specialists → parallel fan-out → synthesizes → returns deliverable) is **exactly what we're planning**. The only differences are:
- They use Python `concurrent.futures` instead of OpenClaw `sessions_spawn`
- They use CSV files instead of OpenClaw agent memory
- They run the coordinator as a Python script, not as an OpenClaw agent

---

## 5. OpenClaw Compatibility

### Can it integrate with OpenClaw?
**No direct integration.** This project is a standalone Python application, not an OpenClaw plugin or skill. It doesn't use `sessions_spawn` — it uses Python's `concurrent.futures` for parallelism.

### Could it work alongside OpenClaw?
**Theoretically yes, but not directly.** The OpenClaw Gateway could:
1. Run this Python application as a subprocess (like a background service)
2. The Telegram bot (`telegram_bot.py`) runs as a separate process from the main orchestrator
3. OpenClaw could route certain requests to this system via cron or webhooks

### However, this would mean:
- **Two separate bot processes**: Our OpenClaw Telegram bot AND this project's Telegram bot
- **Two separate coordination systems**: OpenClaw's `sessions_spawn` AND this Python orchestrator
- **No benefit over native OpenClaw**: We'd be duplicating the coordinator-workers pattern with raw Python instead of using OpenClaw's native support

**Verdict**: **No direct OpenClaw compatibility.** It was designed as a standalone Python application. We would need to either:
1. Use its concepts (route → fan-out → synthesize) and implement them in OpenClaw
2. Replace our entire architecture with this Python system (losing OpenClaw's benefits)

---

## 6. Telegram Integration (CRITICAL for our use case)

### This project has a live Telegram bot

**Setup**:
```bash
pip install python-telegram-bot>=21
export TELEGRAM_BOT_TOKEN=...  # from @BotFather
# Set telegram.admin_ids in config.yaml
python telegram_bot.py  # starts the Telegram control bot
```

### Features
The Telegram bot exposes **inline buttons** for full system control:

| Button | Feature |
|---|---|
| **▶️ Run task / ⏹ Stop** | Start/orchestrate a task; stop mid-flight (via worker thread) |
| **📊 Status** | Live dashboard: active provider, model IDs, masked API key, memory state, running status, last run summary |
| **🧠 Agents** | ➕ Add new specialist (guided key → label → system-prompt flow); per agent: view persona, 📥 download, ⬆️ upload (header-validated), 🗑 clear memory, ❌ delete (with confirmation) |
| **🔑 API keys** | Set any provider's key (session-scoped; message deleted best-effort); switch active provider |
| **⚙️ Admin** | Toggle memory; view admin IDs |

### Telegram Bot Details
- **Inline buttons** — every screen has a ⬅️ Back button
- **Admin-gated access** — gated to `telegram.admin_ids` (can be configured)
- **Runs as a managed subprocess** — the token and admin IDs are passed via environment variables, never saved to disk
- **Live status during runs** — the synchronous coordinator calls are offloaded to a worker thread, so the bot stays responsive
- **Menu-based UI** — no terminal interaction needed after initial setup
- **Agents persist across restarts** — stored in `data/roster.json`

### Comparison to OpenClaw's Telegram Integration
| Feature | This Project | OpenClaw |
|---|---|---|
| Bot framework | `python-telegram-bot` (standalone) | OpenClaw's native Telegram |
| Inline buttons | ✅ Yes (full menu system) | ✅ Yes (via message tool) |
| Admin gating | ✅ Configurable | ✅ Via trust boundary |
| Live status updates | ✅ Via worker thread | ✅ Via message sends |
| Parallel task execution | ✅ `concurrent.futures` | ✅ `sessions_spawn` |
| Telegram as primary interface | ✅ Yes (designed for it) | ✅ Yes (our default) |

**Key finding**: This project's Telegram bot is well-implemented and directly mirrors what we want (Telegram-first interface with inline buttons, admin gating, live status, start/stop controls). However, **OpenClaw already provides all of this natively** through its message tool. We don't need this project's Telegram bot — OpenClaw already has the foundation.

---

## 7. Memory Model

### How Agents Share/Persist State
- **Per-agent CSV files**: `data/<agent>.csv` — one file per specialist
- **Columns**: `timestamp`, `run_id`, `task`, `instructions`, `output`
- **Excel mirror**: Optional (requires `openpyxl`): `data/<agent>.xlsx`
- **Memory recall**: Before each run, each agent is primed with its most recent `memory.recall` entries (default: 3 most recent)
- **Roster persistence**: Specialists are stored in `data/roster.json` (persists across restarts)

### Configuration (from `config.yaml`):
```yaml
memory:
  enabled: true
  dir: "data"
  recall: 3  # past entries fed back into each agent's next prompt
  export_xlsx: false
```

### Durability
- CSV files are written on every run (append-only)
- Roster (agent definitions) persists across restarts
- No database — pure file-based storage
- Works on local hardware, no separate database server needed

### Compare to Our Plan
- **This project**: Per-agent CSV files, file-based, configurable recall depth
- **Our plan**: OpenClaw Memory Keeper agent, file-based (knowledge vault), `memory/YYYY-MM-DD.md` + `MEMORY.md` + `USER.md`
- **Key difference**: They use files directly in Python; we delegate file I/O to a Memory Keeper agent through `sessions_spawn`

**Verdict**: Functionally similar (file-based memory per agent), but their approach (Python writes CSV directly) is simpler than our agent delegation approach. However, OpenClaw's Memory Keeper provides additional capabilities (cross-session memory, vault integration, indexed wiki) that pure CSV doesn't cover.

---

## 8. Security / Trust Model

### What We Found
- **Admin-gated access**: Telegram bot access is gated to `telegram.admin_ids` (configurable; can also be set to empty for open mode, but "not recommended")
- **API keys in environment variables**: Passed via environment, never saved to disk (token is stored in `config.yaml` under `telegram.token_env`)
- **Error handling**: Global error handler keeps the bot alive; replies with friendly message on failure
- **No sandboxing**: Runs as a single Python process
- **HTTP validation**: File uploads validated by headers (prevents file injection)
- **No per-agent isolation**: All specialists run in the same process

### Concerns for LAN Setup
- **Single trust boundary** — one Python process; if compromised, all specialists are accessible
- **No per-agent permission model** — all specialists share the same process and memory
- **API key exposure** — while stored in `config.yaml`, not in code, anyone with file access can read them
- **No sandboxing** — unlike our planned per-agent approach (separate OpenClaw agents with separate `AGENTS.md`)

### Compare to Our Security Plan
- **This project**: Single process, admin-gated access, API keys in config, no sandboxing
- **Our plan**: Per-agent isolation (separate `sessions_spawn`), each agent has its own `AGENTS.md`, OpenClaw's centralized trust boundary
- **Key difference**: Our OpenClaw approach provides better security isolation (agents run as separate sessions, each with its own trust boundary)

---

## 9. Known Limitations

### Limitations for Our Use Case

1. **No local LLM benchmarking** — The project tests against cloud APIs (OpenRouter, NVIDIA, Anthropic, DeepSeek). No explicit support or testing for local models (Ollama, vLLM, Qwen3.6). Theoretically works via OpenAI-compatible endpoints, but untested.

2. **Single-process architecture** — All specialists run in the same Python process. No per-agent isolation. If one specialist crashes, all may be affected.

3. **No OpenClaw integration** — This is a standalone Python application, not an OpenClaw plugin or skill. It doesn't use `sessions_spawn`.

4. **No multi-user support** — Designed for single-admin use (one `telegram.admin_ids` list). Not designed for multi-user LAN environments.

5. **Python dependency on cloud APIs** — While `config.yaml` allows custom endpoints, the default setup assumes cloud API access. No self-hosted fallback.

6. **Single-file memory** — CSV files are simple but lack search, indexing, or cross-agent querying capabilities (unlike OpenClaw's knowledge vault).

7. **No scheduled/background tasks** — The project runs on-demand (via CLI, dashboard, or Telegram). No cron or heartbeat system.

8. **Not production-tested against live APIs** — The README explicitly states: "the orchestration logic is tested offline by stubbing the LLM calls; the code has not been run against a live API."

---

## 10. Verdict

### Should We Use This Project?

**No — but the architecture is worth borrowing.**

### Reasons to Skip

1. **It's a standalone Python system** — We're building on OpenClaw. Adding a raw Python orchestrator adds complexity without benefit (we already have `sessions_spawn` for coordinator-workers).
2. **Single-process, single trust boundary** — Less secure than our per-agent OpenClaw approach.
3. **Cloud API dependency** — Designed around OpenRouter/Anthropic, not local models. No testing with Ollama/vLLM.
4. **No scheduled tasks** — We need cron/heartbeat workers.
5. **Not production-tested** — Stubs LLM calls for testing; untested against live APIs.
6. **Already has Telegram bot** — We don't need to replicate this; OpenClaw's Telegram integration is better integrated with our overall system.

### Reasons to Study It

1. **The coordinator-workers architecture is identical to our plan** — Routing → fan-out → synthesis is exactly what we're designing.
2. **Per-agent CSV memory with recall** — A simple but effective memory pattern worth noting.
3. **Parallel execution with bounded concurrency** — The `concurrent.futures` approach is a good reference for managing parallel specialists.
4. **Configurable memory depth** — The `memory.recall` setting (how many past entries to feed back) is a useful concept for tuning agent memory.
5. **Provider abstraction layer** — `providers.py` abstracts different LLM APIs behind a common interface — useful if we ever need multi-LLM support.

### Recommendation
**Skip using this project directly, but incorporate its architectural patterns:**
- The routing → fan-out → synthesis pattern (already what we plan with `sessions_spawn`)
- Per-agent file-based memory with configurable recall (consider as a simple memory fallback)
- Provider abstraction layer (useful if we need multiple LLM backends in the future)

**Our OpenClaw + `sessions_spawn` architecture remains the superior choice for our needs.**

---

## Appendix: Key Links

- **GitHub**: https://github.com/yanyannoodle34-debug/multi-agent-or
- **License**: MIT
- **File structure**:
  - `config.yaml` — Tunable surface: provider + models, specialist personas, memory, telegram
  - `providers.py` — LLM backends: native Anthropic and OpenAI-compatible
  - `llm_utils.py` — Provider-agnostic primitives
  - `memory.py` — Per-agent CSV/Excel memory store
  - `orchestrator.py` — Coordinator flow: route → parallel specialists (+memory) → synthesize
  - `run.py` — CLI entrypoint
  - `dashboard.py` — Local Flask web dashboard
  - `telegram_bot.py` — Telegram control bot (inline buttons, admin-gated)
