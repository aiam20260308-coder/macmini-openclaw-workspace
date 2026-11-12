# Raven (`EverMind-AI/Raven`) — Technical Assessment

**Date:** 2026-11-12  
**Repository:** https://github.com/EverMind-AI/Raven  
**Technical Report:** https://arxiv.org/abs/2609.33439  
**Documentation:** https://evermind-ai.github.io/Raven/  

---

## 1. Resources Needed

### Hardware Requirements

| Resource | Minimum Recommendation |
|----------|----------------------|
| **RAM** | 8 GB (minimum for host + 1 sub-agent); 16 GB recommended for concurrent multi-agent runs |
| **CPU** | 4+ cores (8+ for parallel execution of multiple nodes) |
| **Disk** | ~5 GB for installation; additional space per run (workspace, agent sessions) |
| **GPU** | **Not required** for the host agent. Sub-agents (Raven-Code, Raven-Design) run on cloud LLM providers. For local inference: 40 GB VRAM minimum for 35B model (matching your Qwen3.6-35B-A3B-4bit setup). |

### LLM Provider Requirements

- **No mandatory LLM provider.** Raven is model-agnostic at the host level.
- Default provider: **OpenRouter** (configurable via `~/.raven/config.json`).
- **Supported providers:** OpenAI, Anthropic, Google (Gemini), OpenRouter, local models via OpenAI-compatible endpoints (Ollama, vLLM, LM Studio).
- **Local model support:** Full support. Raven can run entirely on local models through any OpenAI-compatible API endpoint. The DAG planning (planning + scheduling) runs in the Python process itself and requires no LLM beyond the model used for DAG generation.
- **DAG planning compute:** The DAG generation itself is LLM-driven — the model generates the DAG specification via a structured LLM call. Once generated, the scheduling and execution are pure Python (asyncio-based, no LLM needed).

### Key Finding

Raven is lightweight as a host. The LLM cost is entirely on sub-agent tasks, not the DAG planner. For your setup (Qwen3.6-35B-4bit via vLLM), this should work without issues.

---

## 2. Setup Difficulty

### Installation Steps (from source checkout):

1. **Prerequisites:** Python 3.12+, `uv` (package manager), Git
   ```bash
   uv sync --all-extras  # core + channels + sandbox + tools
   uv run playwright install chromium  # for browser tool
   brew install --cask libreoffice  # for PowerPoint/office rendering
   ```

2. **Editable install:**
   ```bash
   uv pip install -e .
   ```

3. **First-time setup:**
   ```bash
   uv run raven onboard  # creates ~/.raven/config.json
   ```
   Then edit `~/.raven/config.json` to set your API key.

4. **Configure sub-agents (optional):** The five built-in agents (raven-code, raven-design, raven-oncall, raven-ppt, raven-research) each register a roster entry. Each can inherit the host's model binding, or have their own model key.

5. **Quick-start alternative (pip-installed):**
   ```bash
   curl -fsSL https://raven.evermind.ai/install.sh | bash
   ```

### Difficulty Assessment: **Medium**

- **Setup time:** ~30-60 minutes for a configured installation.
- **Configuration complexity:** Moderate — requires API keys, model selection, and optionally sub-agent configuration.
- **Documentation:** Good but dense. The codebase is extensive (42 top-level source directories under `raven/`), and understanding the full system requires reading multiple modules.
- **Critical path:** One API key + one LLM endpoint (local or cloud) to get a working system.

### Docker Alternative

Raven ships with `docker/docker-compose.yml` — a fully self-contained container that exposes a WebUI at `http://localhost:18793`. This requires only Git + Docker + Docker Compose.

---

## 3. Maintenance Status

### Repository Metrics (as of 2026-11-12):

| Metric | Value |
|--------|-------|
| **Stars** | 6,173 |
| **Forks** | 256 |
| **Open Issues** | 58 |
| **Latest Release** | v0.2.7 (2026-11-03) |
| **Tags** | 26 (v0.1.12 through v0.2.7, plus 23 releases) |
| **Language** | Python |
| **License** | Apache License 2.0 |
| **Created** | 2026-05-21 (8 months old) |

### Activity Assessment:

- **Very active repository.** 58 open issues, 256 forks, 6.2k stars. The most recent commit on 2026-11-12 (today) by `Handsome-wzw`.
- **Multiple active contributors:** `Handsome-wzw`, `Dizhan Xue` (lead author), `LivXue` (demonstrator). The technical report lists "EverMind AI" as the author — a company/organization.
- **Release frequency:** Approximately 1 new release per week (from v0.1.12 in ~August 2026 to v0.2.7 in November 2026). This is rapid iteration.
- **Production readiness:** **Alpha/beta stage.** The product works (showcases are real: game development, product launches, physics simulations), but the codebase is large and complex. Version 0.x indicates it's not yet at 1.0.

### Who is EverMind-AI?

EverMind AI is a research organization focused on multi-agent systems, memory-augmented AI, and recursive self-improvement. Their portfolio includes:

- **Raven** — The multi-agent orchestrator (this report)
- **EverOS** — Local-first Markdown-native long-term memory runtime
- **EverMe** — Cross-device personal memory CLI
- **SkillCorpus** — Curated agent skill corpora (114,190+ skills)
- **EverAlgo, HyperMem, MSA, EverMemBench, EvoAgentBench** — Research papers/tools

**Technical report:** "Raven: The Harness of Harnesses for Composable Agentic Intelligence" (arXiv:2609.33439, submitted 2026-09-27 by Dizhan Xue). Reached #1 on Hugging Face Daily Papers on 2026-09-30.

---

## 4. Architecture & Design

### The DAG Planning Mechanism

This is Raven's core differentiator. Here's how it works end-to-end:

#### Step 1: Generation (`raven/playbook/generator.py`)

The `PlaybookGenerator` takes user input and produces a **PlaybookSpec** via LLM. It uses a 3-round repair loop:
- The model generates a DAG spec via a structured tool call (`emit_tool()`).
- The spec is validated against pydantic models and structural checks.
- If errors occur (unknown agent, missing skills, structural issues), the model gets the errors back and revises (up to 3 repair rounds).
- Result: a validated DAG with nodes, edges, skills, and MCP servers.

Key source: `raven/playbook/generator.py`

#### Step 2: DAG Structure (`raven/agent/subagent/dag_graph.py`)

The `SubAgentDagSpec` model defines:
- **Nodes:** Each has `id`, `subagent` (agent name), `depends_on` (upstream dependencies), `when` (execution guards), `inputs` (data from other nodes via `{"node": "id"}`), and `instance` (shared conversation handle across nodes).
- **Decision nodes:** Optional `routes` field makes a node a branching point (like `when` on every node). Each route has a condition; a judge (`DagVerdict`) selects the route.
- **Guards:** Nodes can have a `when` guard — an expression over other nodes' outcomes (e.g., `research.done and code.failure`). Parsed by `dag_guard.py` using Kleene three-valued logic (True, False, UNKNOWN).

#### Step 3: Execution (`raven/agent/subagent/dag_runner.py`)

The `dag_runner.py` implements a **deterministic ready-set scheduler**:

```
┌──────────────┐     ┌───────────────┐     ┌─────────────────┐
│  User Input   │────▶│  Playbook     │────▶│  DAG Runner     │
│  (natural     │     │  Generator    │     │  (asyncio)      │
│   language)   │     │  (LLM call)   │     │                 │
└──────────────┘     └───────────────┘     └────────┬────────┘
                                                     │
                                    ┌────────────────▼────────────────┐
                                    │  Ready-Set Scheduler             │
                                    │                                  │
                                    │  1. Build dependency graph       │
                                    │  2. Nodes with no deps → ready   │
                                    │  3. Execute ready nodes in       │
                                    │     parallel (concurrent.futures)│
                                    │  4. On completion, mark nodes    │
                                    │     done, check guards           │
                                    │  5. New nodes may become ready   │
                                    │  6. Repeat until all done or all │
                                    │     blocked.                     │
                                    └─────────────────────────────────┘
```

Key mechanism: `asyncio.gather()` for parallel node execution. Each node runs via a `SubagentBackend` (same adapter used for single sub-agents).

#### Step 4: Parallel Execution

- Nodes with no unmet dependencies run **concurrently**.
- A node's output is accessible to downstream nodes via `{{ id.output }}` or `{{ id.output_path }}` placeholders.
- File outputs are always written to disk (`.out.md`); the in-context limit is 128,000 characters.
- The stall watcher (`_watch_stall`) alerts the host after 10 minutes of silence per node.

### Failure Handling

| Scenario | Behavior |
|----------|----------|
| **Single node fails** | The node is marked `FAILED`; downstream nodes that depend on it are marked `NOT_EXECUTED`. Other independent branches continue. |
| **Guard condition fails** | A node with a failing `when` guard is skipped (same as `NOT_EXECUTED`). Downstream nodes depending only on the skipped node are also `NOT_EXECUTED`. |
| **Decision node routes** | A node with `routes` acts as a junction. The judge (`DagVerdict`) examines the node's output and selects which route(s) to take. Nodes with `when` guards referencing the failed route are skipped. |
| **Carry/reassignment** | Nodes can be reassigned to different agents mid-run via `ReassignmentState`. The desk collects reports and proposes reassignments. |

### Comparison: Raven's DAG vs. Our Flat Coordinator-Workers Model

| Aspect | Raven (DAG) | Our Model (Flat) |
|--------|-------------|------------------|
| **Planning** | LLM produces a full DAG upfront (or iteratively) | Coordinator plans task-by-task or in small batches |
| **Dependencies** | Explicit `depends_on` edges; computed at scheduling time | Implicit (sequential or manual ordering) |
| **Parallelism** | Automatic: all ready nodes execute concurrently | Manual: coordinator decides parallelism |
| **Fault tolerance** | Partial execution continues; only affected branches stop | Typically all-or-nothing per task |
| **Adaptability** | Limited — the DAG is generated once and executed; dynamic nodes can reroute via decision nodes | High — coordinator replans continuously |
| **Complexity** | Higher — model must generate a valid DAG spec | Lower — coordinator just assigns tasks |
| **Best use case** | Known-structure, multi-branch workflows (game dev, research pipeline) | Ad-hoc, exploratory tasks with unknown structure |

**Key insight:** Raven's DAG approach is superior for **known-complexity tasks** where parallelism across sub-tasks matters (e.g., "build a game" with 42 rounds of code→verify→code). Our flat model is better for **exploratory tasks** where the structure is unknown.

---

## 5. OpenClaw Compatibility

### Direct Integration

Raven **explicitly supports OpenClaw** and maintains a dedicated plugin (`@everos-ai/openclaw-plugin`). Key integration points:

#### 1. OpenClaw Plugin (Memory Integration)

The plugin (`@everos-ai/openclaw-plugin`) claims OpenClaw's **exclusive memory slot** and wires OpenClaw's lifecycle to a local EverOS server (`http://127.0.0.1:8000`):

- **Recall:** Injects relevant memories before every reply (developer profile, past episodes, cases, skills).
- **Capture:** Saves every turn (text, tool calls, images, audio, documents) to EverOS.
- **Fail-open:** If EverOS is down, OpenClaw continues normally — memory just pauses.
- **Config:**
  ```json
  {
    "plugins": {
      "slots": { "memory": "evermind-ai-everos" },
      "entries": {
        "evermind-ai-everos": {
          "enabled": true,
          "hooks": { "allowConversationAccess": true },
          "config": {
            "EVEROS_OC_BASE_URL": "http://127.0.0.1:8000"
          }
        }
      }
    }
  }
  ```
- **Requirement:** EverOS ≥ 1.2.3 and OpenClaw ≥ 2026.8.1 (2.0).
- **Installation:** `npx --yes --package @everos-ai/openclaw-plugin everos-setup`

#### 2. Raven as OpenClaw Agent

The question is: **Can we run Raven as an OpenClaw agent?**

**Short answer: Yes, partially.**

- Raven ships as a **Python package** (`raven`) installable via `pip` or `uv`.
- It can operate as a **standalone agent** via `raven agent -m "message"`.
- It can run as a **full server** via `raven gateway` (messaging channels + heartbeat + cron).
- **No direct integration as an OpenClaw subagent** was found in the codebase. Raven is a **separate system** that can run alongside OpenClaw, not *inside* it.

**However:** Raven has its own `subagent` system (via `spawn_tool.py`, `delegate.py`, `task_rows.py`) that is **conceptually similar** to OpenClaw's `sessions_spawn`. Raven's DAG runner dispatches nodes to agents via `SubagentBackend.run(task, task_id, workspace, executor)`.

#### 3. Telegram-First Workflow

- Raven supports **multiple channels**: Telegram, Slack, Discord, WebUI, CLI.
- The `raven channels` system handles Telegram integration (requires `uv sync --extra channels`).
- Raven can **relay** a Telegram user's request to its DAG orchestrator, execute the DAG, and return results.
- **Not integrated with OpenClaw's Telegram channel.** They would need to run as separate processes, communicating via API calls or shared filesystem.

#### 4. Raven's Own Subagent System

Raven has a rich subagent architecture (`raven/agent/subagent/`) supporting:

- **ACP** (Agent Communication Protocol) for inter-agent communication
- **CLI agents** (Claude Code, Codex, OpenCode, OpenClaw, Hermes Agent, GitHub Copilot, **Qwen Code**, Kimi)
- **OpenAI-compatible API** endpoints for third-party agents
- **15 third-party agent presets** + 9 Mirasim-routed presets
- **MCP (Model Context Protocol)** integration
- **A2A (Agent-to-Agent)** protocol support

**Critical finding:** Raven explicitly supports **Qwen Code** (matching our model) and **OpenClaw** as subagent targets. This means Raven can delegate sub-tasks to either a local Qwen Code instance or our OpenClaw agent.

---

## 6. Memory Model

Raven's memory is split across several systems:

### Persistent Memory (EverOS)

- **Location:** Local SQLite database (`~/.everos/everos.toml` + `ome.db`).
- **Type:** Vector-based semantic search for recall.
- **Scope:** Cross-session, cross-task memory.
- **Content:** Developer profiles, conversation episodes, agent cases, reusable skills.

### Per-Run Task State

- **Location:** `<raven home>/workspace/subagent_sessions/<agent>/` (configurable via `*_STATE_ROOT`).
- **Content:** DAG run state, node outputs, file outputs (`.out.md`), instance handles.
- **Durability:** Written to disk. Survives process restarts but not system crashes.

### In-Memory State (During Execution)

- **DAG runner state:** `DagRunStore` on disk (`CARRIED`, `NOT_EXECUTED`, `RUNNING`, `UNRECORDED` statuses per node).
- **Instance registry:** Handles to stateful sub-agents (e.g., a "researcher" handle shared across nodes).
- **Memory scope:** Per-turn memory (`MemoryScope`) that primes memories from the turn and records them after.

### Memory Durability Assessment

| Scope | Location | Survives Restart? | Survives Process Death? |
|-------|----------|-------------------|------------------------|
| User profile | EverOS DB | ✅ Yes | ✅ Yes |
| Past episodes | EverOS DB | ✅ Yes | ✅ Yes |
| Current DAG run | On disk (DagRunStore) | ✅ Yes | ✅ Yes |
| Node outputs | On disk (.out.md) | ✅ Yes | ✅ Yes |
| In-flight node execution | RAM (asyncio) | ❌ No | ❌ No |
| Instance handles | Registry (on disk) | ✅ Yes | ⚠️ Partial |

**Verdict:** Raven's memory model is **file-based + SQLite-based** for persistence, with ephemeral in-memory state for active execution. This is suitable for our use case, but **restart recovery** requires the DAG runner to resume from `DagRunStore` (not yet implemented for all failure modes).

---

## 7. Security / Trust Model

### Trust Boundaries

Raven implements a **layered trust model**:

1. **Agent-level sandboxing:** Each sub-agent runs in its own process with its own `WorkspaceContext` (see `raven/agent/context/workspace.py`). File operations are confined to the workspace directory.

2. **Tool-level permissions:** `ToolRegistry.execute()` maintains a per-agent withheld set. Charters (per-agent config) declare which tools each agent can access.

3. **DAG-level permissions:** The `DAG guard` language (Kleene logic) prevents nodes from executing based on other nodes' outcomes. Guard expressions are pure Python — no LLM involvement in guard evaluation.

4. **Path security:** The codebase uses path confinement (`check_confined`, `within`, `resolve_reference`) to prevent path traversal attacks. A `..` traversal hidden behind option delimiters is now refused (security fix #1253).

5. **Sandbox execution:** Optional sandbox mode (`uv sync --extra sandbox`) using `boxlite` for untrusted code execution.

### Access Control

| Layer | Mechanism |
|-------|-----------|
| **Per-agent tool access** | Charters per agent define allowed tools (enforced in worker process, not in host) |
| **DAG routing gates** | `needs`, `needsFile`, `minTier` fields control when a route opens |
| **Model-level auth** | OAuth sign-ins (OpenAI Codex, MiniMax) stored in host's credential store, inherited by child agents |
| **Multi-agent trust** | Each agent has its own charter; the host validates capability compatibility before routing |
| **Security fixes** | Active security work (fixes for `..` traversal in MCP args, npm shim resolution on Windows) |

### Known Security Concern

The most recent security fix (PR #1253, Nov 12, 2026) addressed a **path traversal vulnerability** where `..` could be hidden behind CLI option delimiters (`--config=../secret`, `-I../include`). This indicates **active security awareness** but also that the codebase has security-relevant complexity that needs careful auditing.

---

## 8. Known Limitations

### Local-Model Constraints

1. **LLM quality matters for DAG generation:** The DAG planner relies on the LLM to produce valid DAG specs. With a smaller/weaker model, the generated DAG may be structurally invalid, missing dependency edges, or overly conservative. **Our Qwen3.6-35B-4bit should be adequate** (35B is in the capable range for structured generation).

2. **DAG depth/width limits:**
   - **Guard expressions:** Maximum 64 atoms (≤63 and/or levels, ≤32 parentheses) — `dag_guard.py: _MAX_ATOMS = 64, _MAX_DEPTH = 32`.
   - **In-context output:** 128,000 characters max per node output (truncated; full text always on disk).
   - **Practical limit:** ~50-100 nodes per DAG before the LLM's context window (for planning) becomes a bottleneck.

3. **No GPU requirement for host:** The host agent doesn't need a GPU. Only sub-agents (when using LLM-powered agents) need GPU acceleration.

4. **LibreOffice dependency:** PowerPoint rendering requires LibreOffice. Without it, deck generation builds but rendered previews won't function.

### Platform Constraints

1. **macOS/Linux/WSL2 first-class support:** Windows support is improving (Windows shim fixes recently merged) but is not the primary target.

2. **Playwright/Chromium:** Required for the browser tool. Extra setup step.

3. **Python 3.12+ required:** Older Python versions are not supported.

### Cloud Dependencies

1. **LLM API calls for DAG generation:** The host needs at least one LLM endpoint to generate DAG specs. For a fully local setup, this must be a local model (vLLM/Ollama).

2. **EverOS server:** The OpenClaw plugin requires EverOS running locally (`:8000`). This is extra infrastructure.

3. **SkillHub integration:** Raven's skill retrieval (SkillForge) connects to EverMind's SkillCorpus (114,190 skills). Optional but requires network access.

### Practical Limitations

1. **Learning curve:** The codebase is large (42 source directories, thousands of lines of source). Understanding and debugging requires familiarity with the entire Raven ecosystem.

2. **No hot-reloading of DAG specs:** Once a DAG is submitted, it executes as planned. Dynamic replanning requires the entire DAG to be regenerated.

3. **Limited fault tolerance for in-flight nodes:** If a node crashes mid-execution, the stall watcher detects it (after 10 minutes) but does not automatically retry. The host agent must decide whether to cancel and re-dispatch.

4. **Version 0.x:** As a pre-1.0 product, breaking changes between releases are expected. API contracts (e.g., `SubagentBackend.run`) are stable but may evolve.

---

## 9. Verdict

### Should We Use Raven?

**Partial adoption recommended — study the DAG mechanism, but do not replace our system with Raven.**

### Reasons to Study/Adopt Parts

1. **DAG-based task planning is fundamentally superior for complex, multi-branch tasks.** Raven's ready-set scheduler handles parallelism and dependency tracking elegantly. Our flat model cannot match this for tasks with known sub-structure (e.g., "develop a game" with parallel design/code/research branches).

2. **Decision nodes with Kleene-logic guards** provide branching without full replanning — a lightweight conditional execution model.

3. **The DAG runner source code** (`dag_runner.py`, ~800 lines) is readable and well-commented. It could be extracted or adapted for our coordinator-workers model.

4. **Qwen Code support** is explicitly listed. With our local Qwen3.6-35B setup, this integration path exists.

### Reasons to Skip

1. **Integration complexity:** Running Raven alongside OpenClaw as a separate system adds operational overhead (two processes, two configs, two memory systems).

2. **Version 0.x risk:** Breaking changes expected. Not ready for production-critical deployments.

3. **Overkill for simple tasks:** For the majority of our use cases (Telegram-first, single-agent or simple multi-agent), Raven's DAG planning is over-engineering.

4. **EverOS dependency:** The memory plugin requires a running EverOS server. This is additional infrastructure for persistent memory.

### Recommendation

**Priority 1: Study the DAG mechanism.** Focus on:
- `raven/agent/subagent/dag_runner.py` — the ready-set scheduler
- `raven/agent/subagent/dag_graph.py` — DAG spec model
- `raven/agent/subagent/dag_guard.py` — Kleene-logic guards

**Priority 2: Consider a lightweight DAG extension for our coordinator.** Our flat model could benefit from:
- A `depends_on` field for sub-tasks
- A ready-set scheduler for parallel execution
- Optional decision nodes for branching

This could be implemented as an optional extension (e.g., `SubTask.with_dependency()`) without adopting Raven's full architecture.

**Priority 3: Skip full Raven integration for now.** Unless we have a specific use case requiring multi-branch, multi-agent parallel execution with known sub-structure, Raven adds more complexity than it removes.

### Bottom Line

Raven's **DAG planning mechanism** is the most interesting part — it's well-designed, well-implemented, and addresses a real gap in our system. The **rest** (full Raven system, EverOS integration, multi-agent orchestration) is not worth the operational cost for our current use case.

---

## Key Documentation References

| Resource | URL |
|----------|-----|
| GitHub Repository | https://github.com/EverMind-AI/Raven |
| Technical Report | https://arxiv.org/abs/2609.33439 |
| Documentation Site | https://evermind-ai.github.io/Raven/ |
| DAG Runner Source | https://github.com/EverMind-AI/Raven/blob/main/raven/agent/subagent/dag_runner.py |
| DAG Graph Spec | https://github.com/EverMind-AI/Raven/blob/main/raven/agent/subagent/dag_graph.py |
| DAG Guard (Kleene Logic) | https://github.com/EverMind-AI/Raven/blob/main/raven/agent/subagent/dag_guard.py |
| Playbook Generator | https://github.com/EverMind-AI/Raven/blob/main/raven/playbook/generator.py |
| OpenClaw Plugin | https://github.com/EverMind-AI/plugins/tree/main/openclaw |
| EverOS | https://github.com/EverMind-AI/EverOS |
| Developer Workflow | https://github.com/EverMind-AI/Raven/blob/main/docs/dev.md |
| Showcase (task graphs) | https://github.com/EverMind-AI/Raven/blob/main/docs/showcase.md |

---

*Report generated 2026-11-12 from analysis of GitHub source code, API metadata, documentation, and arXiv paper.*
