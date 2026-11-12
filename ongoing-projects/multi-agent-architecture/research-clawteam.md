# CLawTeam Deep-Dive Technical Assessment

**Date:** 2026-11-12
**Project:** [HKUDS/ClawTeam](https://github.com/HKUDS/ClawTeam)
**Current Version:** v0.3 (shipped)
**License:** MIT
**Launched:** 2026-03-18 (public), v0.2 on 2026-03-23

---

## 1. What It Is

CLawTeam is an **agent swarm framework** — not a framework *for* agents, but a framework *by* agents. A leader CLI agent (Claude Code, Codex, OpenClaw, nanobot, etc.) runs one command (`clawteam spawn ...`) and spawns worker agents, each with their own:

- **Git worktree** (separate branch, no merge conflicts)
- **tmux window** (interactive terminal, observable side-by-side)
- **Identity** (named agent, auto-injected coordination prompt)

Workers use a simple CLI to check tasks, update status, send messages, and report back. No SDK, no API integration, no framework lock-in — any CLI agent that can run shell commands can participate.

### Core Differentiator: Agents Spawn Agents

```bash
# Leader creates a team
clawteam team spawn-team my-team -d "Build auth module" -n leader

# Leader spawns workers (each gets worktree + tmux + identity)
clawteam spawn --team my-team --agent-name alice --task "Implement OAuth2"
clawteam spawn --team my-team --agent-name bob --task "Write unit tests"

# Workers self-coordinate via CLI (auto-injected into prompt)
clawteam task list my-team --owner alice
clawteam task update my-team 3 --status completed
clawteam inbox send my-team leader "Done! All tests passing."
```

This is the key insight: **the leader is also an AI agent** (Claude Code, OpenClaw, etc.) — not a Python script. It *reads* instructions, *decides* what to spawn, *evaluates* results, and *reassigns* resources intelligently.

---

## 2. Architecture Deep-Dive

### How Agents Spawn Other Agents (Core Mechanism)

```
Human: "Build a full-stack todo app"
  │
  ▼
Leader Agent (Claude Code / OpenClaw)
  ├── Reads the request → decomposes into tasks
  ├── clawteam team spawn-team webapp -d "Full-stack todo"
  ├── clawteam task create → creates task list with dependency chains
  │   ├── T1: API design → architect (no blockers)
  │   ├── T2: JWT auth → backend1 (blocked-by T1)
  │   ├── T3: DB layer → backend2 (blocked-by T1)
  │   ├── T4: React frontend → frontend (no blockers)
  │   └── T5: Integration tests → tester (blocked-by T2,T3,T4)
  ├── clawteam spawn --team webapp --agent-name architect --task "Design API schema"
  ├── clawteam spawn --team webapp --agent-name backend1 --task "Implement JWT auth"
  ├── clawteam spawn --team webapp --agent-name frontend --task "Build React UI"
  │
  ▼ Workers (also AI agents in their own tmux sessions)
  ├── Each receives auto-injected coordination prompt
  ├── Checks tasks via `clawteam task list <team> --owner <name>`
  ├── Updates status: `clawteam task update <team> <id> --status completed`
  │   → System automatically unblocks dependent tasks
  ├── Messages leader: `clawteam inbox send <team> leader "status"`
  ├── Checks inbox for new instructions: `clawteam inbox receive <team>`
  └── Reports idle when done: `clawteam lifecycle idle <team>`
```

**No manual setup per worker.** The coordination protocol is injected into every spawned agent's prompt automatically:

```markdown
## Coordination Protocol (auto-injected into every spawned agent)
- Check your tasks: clawteam task list <team> --owner <your-name>
- Start a task: clawteam task update <team> <id> --status in_progress
- Finish a task: clawteam task update <team> <id> --status completed
- Message leader: clawteam inbox send <team> leader "status update..."
- Message teammate: clawteam inbox send <team> <name> "info..."
- Check inbox: clawteam inbox receive <team>
- Report idle: clawteam lifecycle idle <team>
```

This is brilliant in its simplicity: **any agent that can execute shell commands can be a team member.**

### Communication Layer

**Two transport options:**

| Transport | How | When |
|-----------|-----|------|
| **File** (default) | JSON files in `~/.clawteam/inboxes/` | Single machine, shared filesystem |
| **P2P** (optional) | ZeroMQ PUSH/PULL + file fallback | Low-latency, cross-machine, offline fallback |

**Inbox types:**
- Point-to-point (send/receive between specific agents)
- Broadcast (to all team members)
- Peek (read without consuming)

**Data layout** (all in `~/.clawteam/`):
```
~/.clawteam/
├── teams/        # Team definitions
├── tasks/        # Kanban (pending → in_progress → completed / blocked)
├── inboxes/      # Inter-agent messages
└── workspaces/   # Git worktrees (branch: clawteam/{team}/{agent})
```

**Crash safety:** Atomic `tmp` + rename writes on all file operations.

### Task Management

- **Kanban board:** `pending` → `in_progress` → `completed` / `blocked`
- **Dependency chains:** `--blocked-by <id1>,<id2>` — auto-unblocks when all prerequisites complete
- **Dependency wait:** `clawteam task wait <team> --timeout 300` — blocks until all tasks complete
- **JSON output:** `--json` flag on all commands — agents parse structured output

### Monitoring

- `clawteam board show <team>` — terminal kanban board
- `clawteam board live <team> --interval 3` — auto-refreshing dashboard
- `clawteam board attach <team>` — tiled tmux view of all agents working
- `clawteam board serve --port 8080` — Web UI with real-time updates

### Team Templates (TOML)

Pre-defined team archetypes via TOML files. One command launches everything:

```bash
clawteam launch hedge-fund --team fund1 --goal "Analyze AAPL, MSFT, NVDA for Q2 2026"
```

Built-in template: 7-agent investment analysis team (Portfolio Manager + 5 Analysts + Risk Manager).

Templates support variable substitution: `{goal}`, `{team_name}`, `{agent_name}`.

---

## 3. Resources Needed

### Compute Requirements

| Resource | Minimum | Recommended | Notes |
|----------|---------|-------------|-------|
| **RAM** | 8 GB | 16+ GB | One agent ≈ 7-14GB (35B 4-bit). 8 agents = 56-112GB total |
| **CPU** | 4 cores | 16+ cores | Inference is the bottleneck, not CLI overhead |
| **Disk** | 50 GB | 200+ GB | Git worktrees, Python env, agent models |
| **GPU** | 1× RTX 3090 (24GB) | 8× H100 (for autoresearch) | Required only for the model, not the framework itself |
| **Network** | Local only | — | Not needed unless P2P cross-machine |

### Key Constraint: RAM per Agent

The framework itself is lightweight (Python, tmux, git). The **real cost is per-agent VRAM/RAM**:
- Qwen3.6-35B 4-bit ≈ 7-14 GB VRAM
- With 8 concurrent agents on one machine: 56-112 GB VRAM needed
- This is why CLawTeam's autoresearch demo uses 8 H100 GPUs (80GB each)

**For a single leader + 2-3 workers on Alice's VLLM (assuming 72GB VRAM):** 3-4 concurrent agents max.

### Does It Require a Specific LLM?

**No.** CLawTeam is LLM-agnostic. The leader agent can be:
- Claude Code (Anthropic)
- Codex (OpenAI)
- OpenClaw (your setup — ✅ explicitly supported)
- nanobot
- Gemini CLI
- Cursor (experimental)
- Custom CLI scripts

Workers can be *different* agents from the leader. The only requirement: the CLI agent must run standalone on the machine and accept an initial task.

---

## 4. Cloud Dependencies

### None Required (Fully Self-Hosted)

- **No cloud APIs** for the framework itself
- **No database** — all state in local JSON files
- **No message broker** — file-based inbox (ZeroMQ P2P is optional, not cloud)
- **No container/orchestration** — git worktrees + tmux

### What You Do Need

1. **Python 3.10+** on the machine
2. **tmux** installed
3. **A CLI coding agent** (Claude Code, Codex, OpenClaw, etc.) on PATH
4. **LLM access** (local VLLM or cloud API) — this is your existing setup via Alice's VLLM server

The install is straightforward:
```bash
pip install clawteam
# Or: git clone + pip install -e .
# Creates ~/.clawteam/.venv, links ~/.local/bin/clawteam
```

**Your environment (Alice's LAN-bound VLLM) is perfectly compatible.** CLawTeam supports OpenClaw natively.

---

## 5. Supported Agents

| Agent | Status | Spawn Command |
|-------|--------|---------------|
| Claude Code | ✅ Full | `clawteam spawn tmux claude ...` |
| Codex (OpenAI) | ✅ Full | `clawteam spawn tmux codex ...` |
| **OpenClaw** | ✅ Full | `clawteam spawn tmux openclaw ...` |
| nanobot | ✅ Full | `clawteam spawn tmux nanbot ...` |
| Kimi CLI | ✅ Full | `clawteam spawn tmux kimi ...` |
| Cursor | 🔮 Experimental | `clawteam spawn subprocess cursor ...` |
| Custom scripts | ✅ Full | `clawteam spawn subprocess python ...` |

**OpenClaw support is explicit and full.** This is your stack.

---

## 6. Roadmap & Maturity

### Current: v0.3 (shipped)
- File + P2P (ZeroMQ) transport
- Web UI
- Multi-user workflow
- Team templates (TOML)
- Plan approval system
- Lifecycle management (graceful shutdown)

### Planned Phases
| Phase | Version | Features |
|-------|---------|----------|
| 1 | v0.4 | Redis Transport (cross-machine) |
| 2 | v0.5 | Shared State Layer (cross-machine config/tasks) |
| 3 | v0.6 | Agent Marketplace (discover/reuse templates) |
| 4 | v0.7 | Adaptive Scheduling (dynamic task reassignment) |
| 5 | v1.0 | Production-grade (auth, permissions, audit logs) |

**Launched:** March 2026 (~8 months ago)
**Current:** v0.3 (active development, stable-ish)

---

## 7. How Agents Spawn Agents — The Core Mechanism (Detailed)

This is CLawTeam's key innovation. Let me trace the exact flow:

### Step 1: Leader Receives a Task
A human (or higher-level agent) gives a prompt: *"Build a full-stack todo app."*

### Step 2: Leader Decomposes the Task
The leader agent (e.g., OpenClaw with 35B or 72B) reads the request and decomposes it:
```bash
clawteam team spawn-team webapp -d "Full-stack todo app" -n leader
```
This creates:
- `~/.clawteam/teams/webapp/` — team definition
- Leader as the team manager

### Step 3: Leader Creates Tasks with Dependencies
```bash
clawteam task create webapp "Design API schema" -o architect
clawteam task create webapp "Implement JWT auth" -o backend1 --blocked-by 1
clawteam task create webapp "Build React frontend" -o frontend
```

### Step 4: Leader Spawns Workers
```bash
clawteam spawn --team webapp --agent-name architect --task "Design the API schema"
```
This CLI call:
1. **Creates a git worktree** at `~/.clawteam/workspaces/webapp/architect`
2. **Creates a tmux window** for interactive monitoring
3. **Injects the coordination prompt** into the agent's environment
4. **Starts the agent** with the task as initial prompt

### Step 5: Worker Processes the Task
The worker (also an AI agent in its own tmux session):
1. Reads the auto-injected coordination protocol
2. Checks its tasks: `clawteam task list webapp --owner architect`
3. Starts work, updates status: `clawteam task update webapp 1 --status in_progress`
4. Reports completion: `clawteam task update webapp 1 --status completed`
   - **System automatically unblocks dependent tasks**
5. Messages others: `clawteam inbox send webapp backend1 "Here's the API spec"`
6. Checks for new instructions: `clawteam inbox receive webapp`

### Step 6: Leader Monitors and Reassigns
```bash
clawteam board attach webapp    # tiled tmux view of all agents
clawteam task wait webapp --timeout 300  # wait for all to complete
```

**Critical insight:** The leader is an AI agent, not a Python script. It can:
- Read task results and decide if they're adequate
- Reassign idle GPUs to new tasks
- Identify best results and tell new agents to build on them
- Handle unexpected failures and retry
- Cross-pollinate findings between teams

This is what makes CLawTeam fundamentally different from CrewAI/LangGraph: **the orchestration logic is itself an LLM**, not hard-coded Python.

---

## 8. Practical Limitations for Our Use Case

### Resource Limitations

1. **RAM per concurrent agent:** Each concurrent Qwen3.6-35B agent ≈ 7-14GB VRAM. With Alice's VLLM (likely 48-80GB), max 3-6 concurrent agents.
2. **tmux limit:** Each worker gets a tmux window. With 8 agents, you need a large terminal setup (CLawTeam's `board attach` tiles them).
3. **Disk for worktrees:** Each worktree copies the workspace. With 8 agents, disk usage multiplies.

### No Cloud Dependencies (Good)
CLawTeam works fully offline. Your LAN-bound VLLM setup is compatible.

### Self-Organizing Limitations

1. **LLM quality matters for orchestration:** The leader's intelligence determines team quality. With Qwen3.6-35B (4-bit), complex decomposition may be weaker than a 72B model.
2. **No built-in retry/failure recovery** beyond what the LLM can handle. If all workers fail, the leader needs to figure out recovery.
3. **Task decomposition quality** depends entirely on the leader's reasoning ability.
4. **No automatic load balancing** (planned for v0.7).
5. **Single-machine by default** — cross-machine support requires NFS/SSHFS or P2P ZeroMQ (planned v0.4 with Redis).

### Framework Immaturity

- v0.3 — not production-ready
- No auth, no audit logs (v1.0 planned)
- No Redis transport (v0.4 planned)
- No cross-machine state layer (v0.5 planned)

---

## 9. Verdict

### Should We Use CLawTeam (or Parts of It)?

**Recommendation: Extract the architectural pattern, do not integrate CLawTeam directly.**

### Why the Pattern Is Valuable

The **self-organizing agent spawning pattern** is genuinely novel and valuable:

1. **Leader-as-LLM orchestration** (not hardcoded rules) means the team structure can adapt to task complexity dynamically.
2. **Git worktree isolation** prevents interference between parallel workers — cleaner than shared workspace locking.
3. **Task dependency chains** (`--blocked-by`) enable true parallel workstreams, not just sequential delegation.
4. **P2P inbox communication** (file or ZeroMQ) gives agents bidirectional messaging, not just request-response.

### Why We Should NOT Use CLawTeam Directly

1. **Built on Python, not OpenClaw:** It's a standalone framework that wraps CLI agents. Our OpenClaw `sessions_spawn` already handles hierarchical delegation.
2. **tmux + CLI orchestration is unnecessary complexity:** We use OpenClaw's native session management, which handles context, memory, and messaging natively.
3. **The coordination protocol is reinvented:** CLawTeam's inbox/task management could be handled by OpenClaw's existing tools (`web_search`, `memory_*`, messaging).
4. **v0.3 is immature:** No production-grade guarantees, no auth, no cross-machine support.
5. **Resource overhead:** Git worktrees + tmux per agent is heavier than OpenClaw's session model.

### What We Should Extract

1. **The leader-as-LLM pattern:** Our orchestrator (72B) should decompose tasks and spawn specialists — this is already our design.
2. **Task dependency chains:** If a specialist task depends on another's output, the orchestrator should model this (currently our sessions_chain handles ordering).
3. **Git worktree isolation for coding agents:** When spawning a coding specialist, give it a clean worktree with only relevant context.
4. **Team templates as TOML:** Reusable team configurations (e.g., "research team: researcher + summarizer + validator") could be pre-defined in our workspace.

### Architecture Comparison

| Aspect | CLawTeam | Our OpenClaw Design |
|--------|----------|---------------------|
| **Orchestration** | LLM leader (agentic) | LLM orchestrator (agentic) ✅ Same! |
| **Spawning** | CLI (`clawteam spawn`) | Native (`sessions_spawn`) ✅ Ours is built-in |
| **Isolation** | Git worktrees + tmux | Session isolation ✅ Ours is lighter |
| **Communication** | CLI inbox (file/P2P) | Session context + messaging ✅ Ours is native |
| **Task deps** | `--blocked-by` CLI | Orchestrator ordering ✅ Ours is programmatic |
| **Monitoring** | Board (tmux/web UI) | Session state + logs ✅ Ours is integrated |
| **Integration** | Wraps external CLIs | Native OpenClaw ✅ Ours is tighter |
| **Maturity** | v0.3 (pre-production) | Production (current OpenClaw) ✅ Ours is stable |

**Verdict:** CLawTeam proves that **leader-as-LLM self-organization is the right pattern** — but we already have this in our OpenClaw architecture. Instead of integrating CLawTeam, we should refine our `sessions_spawn` implementation to be more agentic (let the orchestrator decide team structure dynamically).

**Specific recommendation:** Use CLawTeam's autoresearch demo (2430 experiments across 8 GPUs) as inspiration for our research workflow: spawn many parallel research specialists, aggregate results, reassign based on best findings. But implement it natively in OpenClaw, not via CLawTeam's CLI layer.

---

## Key References

- **GitHub:** https://github.com/HKUDS/ClawTeam
- **Docs:** https://github.com/HKUDS/ClawTeam/blob/main/README.md
- **API Docs:** https://github.com/HKUDS/ClawTeam/blob/main/README.md#%EF%B8%8F-clawteam-cli
- **Roadmap:** https://github.com/HKUDS/ClawTeam/blob/main/ROADMAP.md
- **License:** MIT (https://github.com/HKUDS/ClawTeam/blob/main/LICENSE)
- **Autoresearch Demo:** https://github.com/novix-science/autoresearch
- **CLawTeam Release v0.2:** https://github.com/HKUDS/ClawTeam/releases/tag/v0.2.0
- **Karpathy's autoresearch (inspiration):** https://github.com/karpathy/autoresearch
