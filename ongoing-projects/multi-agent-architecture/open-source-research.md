# Open-Source Multi-Agent Landscape: Findings

Date: 2026-11-12
Last Updated: 2026-11-12

Source: Web research via `web_search` and direct page fetches.

---

## 🎯 Closest Matches (ranked by relevance to our goals)

### 1. SwarmClaw — `swarmclawai/swarmclaw`
**Score: ★★★★★ — most relevant to our architecture**

- Self-hosted, open-source AI agent runtime + multi-agent framework
- **23+ LLM providers** (including local models via Ollama, OpenRouter, etc.)
- **Direct OpenClaw integration** (`openclaw skills install swarmclaw`)
- Features: agent memory, MCP tools, skills, delegation, schedules, heartbeats
- Organizational chart UI for agent swarms
- Supports Claude Code, Codex, OpenCode, Gemini, OpenAI, Anthropic, and 19+ others
- Data stored in OS app-data directories (cross-platform: macOS, Windows, Linux)
- Docker deployment supported
- GitHub: https://github.com/swarmclawai/swarmclaw
- Docs: https://swarmclaw.ai/docs

**Why it matters to us:** It's essentially what we're designing — a self-hosted multi-agent runtime on local hardware with OpenClaw as a possible backend. Worth studying its delegation model before building our own.

---

### 2. Agent Squad — `2FastLabs/agent-squad`
**Score: ★★★★☆**

- Flexible framework for orchestrating multiple AI agents
- **Intent classification routing** — routes queries by context, not keywords
- Available in **Python, TypeScript, and Swift** (on-device for iOS/macOS!)
- Pre-built agents for Bedrock, Anthropic, OpenAI, Lex, Lambda
- Streaming and non-streaming responses
- Context management across agents and sessions
- Formerly `aws-labs/multi-agent-orchestrator` (renamed)
- GitHub: https://github.com/2FastLabs/agent-squad

**Why it matters:** The intent classifier is exactly the routing decision problem we're trying to solve. Their approach (use a decision model instead of LLM for routing, calibrated confidence, sub-second decisions) is worth studying.

---

### 3. crewAI — `crewAIInc/crewAI`
**Score: ★★★★☆**

- The most popular framework for role-playing autonomous AI agents
- Defined roles, tools, and task delegation
- Large community, well-documented (11k+ GitHub stars)
- Both "Crews" (flexible, role-based) and "Flows" (precise, event-driven) modes
- GitHub: https://github.com/crewAIInc/crewAI

**Why it matters:** The industry standard for role-based multi-agent systems. Good reference for role definitions and handoff contracts.

---

### 4. Multi-Agent Orchestration (GitHub) — `yanyannoodle34-debug/multi-agent-or`
**Score: ★★★★☆**

- Coordinator + specialist bots (Sales, Marketing, Ops, Engineering)
- **Telegram bot control** (inline buttons!) — exactly our use case
- Local web dashboard showing coordinator decisions per task
- CSV-based persistent memory per agent (Excel-compatible)
- Multi-provider: OpenRouter (default), NVIDIA NIM (free), DeepSeek, Anthropic
- Diagram:
  ```
  ┌─────────────────┐
  │ Coordinator (route) │ picks specialists + writes briefs
  └───────┬─────────┘
  ┌───────┴───────────┐ (parallel fan-out)
  ▼       ▼       ▼
  ┌──────┐ ┌────────┐ ┌──────────┐
  │ Sales│ │Market. │ │Operations │ each has CSV memory
  └───┬──┘ └───┬────┘ └─────┬────┘
  ┌─────────────────────────┐
  │ Coordinator (synthesize)│ merges outputs
  └─────────────────────────┘
  ```
- Also has a Telegram bot panel: start/stop, live status
- GitHub: https://github.com/yanyannoodle34-debug/multi-agent-or

**Why it matters:** This is remarkably close to our proposed architecture — coordinator routes, parallel specialists, CSV memory, and **Telegram control**. The Telegram integration with inline buttons is a direct match.

---

## 🏗️ Infrastructure / Control Planes (Deep-Dive Reports)

### Corellis — `CorellisOrg/Corellis` — [Full Report](research-corellis.md)
- **Multi-agent governance framework specifically for OpenClaw**
- Goal decomposition, fleet-wide memory, correction propagation, approval workflows
- 28 production lobsters, 64GB RAM, 50k+ Slack messages indexed, 500+ corrections
- **Slack hard requirement** — fundamental mismatch with our Telegram-first design
- Requires Docker infrastructure — too heavy for single-user
- **Verdict: Skip, but study as OpenClAW blueprint** — proves our basic architecture (controller → workers, shared memory, per-agent isolation) is the correct approach.
- Adopt concepts: 4-layer memory, GoalOps (automated goal decomposition), correction propagation
- GitHub: https://github.com/CorellisOrg/Corellis

### SwarmClaw — `swarmclawai/swarmclaw` — [Full Report](research-swarmclaw.md)
- Self-hosted, open-source AI agent runtime + multi-agent framework
- 23+ LLM providers (including local models via Ollama)
- Direct OpenClaw integration (`openclaw skills install swarmclaw`)
- **Verdict: Skip, but study memory patterns & connectors**
- Adds unnecessary abstraction layer (OpenClaw → SwarmClaw → LLM)
- Single trust boundary — worse isolation than our per-agent approach
- Study: SQLite-backed memory model, connector patterns, OpenClaw skill integration
- GitHub: https://github.com/swarmclawai/swarmclaw

### Agent Squad — `2FastLabs/agent-squad` — [Full Report](research-agent-squad.md)
- Flexible framework for orchestrating multiple AI agents
- **Intent classification routing** (JevClassifier — decision model, sub-second routing)
- Available in Python, TypeScript, and Swift (on-device!)
- **Verdict: Adopt library patterns, skip the hosting**
- SupervisorAgent pattern (lead coordinates sub-agents in parallel) — use as reference
- GroundedAgent pattern (gatherer + presenter anti-hallucination) — valuable for research
- JevClassifier is interesting but requires hosted API (TypeSafe)
- No OpenClaw integration — would need to write bridge code
- GitHub: https://github.com/2FastLabs/agent-squad

### CLawTeam — `HKUDS/ClawTeam` — [Full Report](research-clawteam.md)
- Agents spawn and manage their own teammates from one command
- Leader-as-LLM orchestration (not hardcoded rules) — the leader is an AI agent, not Python scripts
- Git worktree isolation + task dependency chains (`--blocked-by`) + P2P file inbox
- Supports OpenClaw natively (explicit full support)
- **v0.3 (immature)** — no auth, no audit logs, no cross-machine support (v1.0 planned)
- **Verdict: Extract the pattern, skip the integration** — OpenClaw's `sessions_spawn` already handles this natively and more simply
- Adopt concepts: task dependency chains, git worktree isolation for coding agents, team templates (TOML), autoresearch parallel workers pattern
- GitHub: https://github.com/HKUDS/ClawTeam

### Raven — `EverMind-AI/Raven` — [Full Report](research-raven.md)
- Host agent plans tasks as a **DAG (Directed Acyclic Graph)**, coordinates dependencies and parallel execution
- Built-in agents for research, coding, design, on-call
- Supports Claude Code, Codex, OpenClaw, Hermes, GitHub Copilot, **Qwen Code**, Kimi
- 6,173 stars, 256 forks, weekly releases, 58 open issues (very active)
- DAG runner is ~800 lines of readable Python (dag_runner.py)
- **Verdict: Partial adoption — study DAG mechanism (ready-set scheduler, Kleene-logic guards), skip full system**
- GitHub: https://github.com/EverMind-AI/Raven
- Technical report: https://arxiv.org/abs/2609.33439

### Orch — `oxgeneral/ORCH`
- CLI runtime managing agents as typed teams with explicit state machine and goals
- GitHub: https://github.com/oxgeneral/ORCH

### Paperclip — `paperclipai/paperclip`
- Agents wake on heartbeats to claim tickets, governed by org charts, budgets, and approval gates
- GitHub: https://github.com/paperclipai/paperclip

---

## 🧠 Coordinator → Workers Pattern (selected notable projects)

- **5dive** (`5dive-ai/5dive`) — Named agents on shared org chart, escalate to human via **Telegram**
- **Open Multi-Agent** (`open-multi-agent/open-multi-agent`) — TypeScript-native, task DAGs with deterministic scheduler, approvals, traces, checkpoints
- **Corellis** (`CorellisOrg/Corellis`) — OpenClaw-native governance framework
- **Agent Bridge** (`raysonmeng/agent-bridge`) — Local CLI keeping Claude Code and Codex as live peers
- **ClawTeam** (`HKUDS/ClawTeam`) — Agents spawn/manage teammates, file/P2P inboxes
- **ORCH** (`oxgeneral/ORCH`) — Typed teams, explicit state machine
- **Rovai AI** (`murray17/rovai-ai`) — Persistent teams with shared conversations and task delegation
- **Open Swarm** (`openswarm-ai/openswarm`) — Local mission-control for launching/monitoring/coordination

---

## 🔄 "Ralph Loop" — Retry Until Verified

Multiple projects implement the "run until done" pattern with different approaches:

- **Ordewell** (`ordewell/ordewell`) — Turns one goal into editable task plan, runs each as own agent session
- **Ralph Orchestrator** (`mikeyobrien/ralph-orchestrator`) — Hat-based orchestration, loops until done
- **Bernstein** (`sipyourdrink-ltd/bernstein`) — Zero-token orchestration (no model in coordination loop)
- **Fractal** (`plasma-ai/fractal`) — Recursively delegates separable subtasks, bounded by depth/cost/time

---

## 📊 Awesome Agent Orchestrators — Summary

The curated list (`andyrewlee/awesome-agent-orchestrators`) contains **200+ projects** organized into 8 categories:

| Category | Count | Relevance to Us |
|---|---|---|
| Parallel Coding Agents (TUI/CLI) | ~35 | Low — these are dashboards, not orchestration frameworks |
| Multi-Agent Swarms | ~65 | **High** — directly relevant to our coordinator-workers pattern |
| Autonomous Loop Runners | ~15 | Medium — "run until verified" patterns |
| Autonomous Task Runners | ~35 | Medium — issue-ticket-driven automation |
| Agent Infrastructure & Primitives | ~40 | **High** — control planes, protocols, memory systems |
| Personal Assistants | ~55 | Medium — persistent agents with cross-session memory |
| Resting (archived) | ~20 | Low — unmaintained projects |
| Desktop/Web Dashboards | ~70 | Low — mostly UI wrappers |

---

## 🔑 Key Conclusions for Our Architecture

1. **SwarmClaw** — closest architecture match, but adds unnecessary layer. Skip. Study memory/connectors.
2. **Corellis** — built FOR OpenClaw (not around it). Most valuable reference document. Skip (Slack requirement). Study 4-layer memory, GoalOps, correction propagation.
3. **Agent Squad** — lightweight library, not server. Adopt SupervisorAgent + GroundedAgent patterns. Skip full system.
4. **CLawTeam** — proves leader-as-LLM self-organization is right, but we have it natively in OpenClaw. Skip integration. Adopt task dependency chains, worktree isolation.

4. The **coordinator → workers** pattern is universal across all major projects. The differentiators are:
   - Memory model (CSV vs git-backed vs in-memory vs database)
   - Communication (Telegram/Discord webhooks, file-based, P2P, HTTP)
   - Error/retry handling (most use the "Ralph loop")
   - Routing mechanism (LLM-based, classifier-based, or static YAML config)

4. **Our key differentiators would be:**
   - Running entirely on local hardware (Alice's VM)
   - Using OpenClaw's native `sessions_spawn` (no external orchestration layer)
   - Telegram-first interface (not web dashboard)
   - Using Qwen3.6-35B (local model) instead of commercial API keys
   - Knowledge vault integration (append-only raw, indexed wiki)

5. **What we're building uniquely:** A Telegram-controlled multi-agent system on local hardware using only local models, with a knowledge vault backend. Nothing open-source currently combines all these elements.
