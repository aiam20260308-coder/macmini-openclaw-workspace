<!-- observed: 2026-11-12 | status: active -->

# Architecture Synthesis: Multi-Agent System on Alice's VM

**Date:** 2026-11-12
**Status:** Research complete, agent specifications drafted
**Model:** vllm/Qwen3.6-35B-A3B-4bit (single local model, sequential execution)

---

## Architecture Overview

```
User (Telegram)
  └─ Frontend (persistent session, 35B)
       └─ sessions_spawn(agentId: "orchestrator")
            └─ Orchestrator (35B, per-request)
                 ├─ sessions_spawn(agentId: "researcher")  — sequential
                 ├─ sessions_spawn(agentId: "coder")        — sequential
                 └─ sessions_spawn(agentId: "memory-keeper") — when triggered
                    └─ Aggregates specialist outputs → returns to orchestrator
                        └─ Telegram reply to user
```

**Key design decisions:**
- **Single local model:** All 4 agents (Frontend, Orchestrator, Researcher, Coder, Memory Keeper) run on the same Qwen3.6-35B-4bit model via vLLM. No concurrent subagents.
- **Sequential execution:** Tasks run one after another, ordered by dependency.
- **Telegram-first interface:** No web dashboard. All interaction via Telegram messages.
- **OpenClaw native:** Uses OpenClaw's `sessions_spawn`, not a separate orchestration layer.

---

## Pattern Sources & Implementation Map

### From Corellis (CorellisOrg/Corellis)
| Pattern | Where Used | Status |
|---------|-----------|--------|
| Confidence-based routing (high/medium/low) | **Orchestrator** — route decision step | ✅ Implemented |
| 4-Layer memory hierarchy (company/channel/member/private) | **Memory Keeper** — storage & routing | ✅ Implemented |
| GoalOps (decompose → delegate → self-organize) | **Orchestrator** — task decomposition | ✅ Implemented (simplified) |
| Self-improving corrections (3+ occurrences → promote) | **Memory Keeper** — corrections_log → promotions | ✅ Implemented |
| Skill tier system (base/restricted/admin) | **All agents** — scoped to per-agent trust boundaries | ✅ Implemented (implicit) |
| P2P agent communication | **Not used** — all via Orchestrator (per user constraint) | ❌ Skipped |

### From Agent Squad (2FastLabs/agent-squad)
| Pattern | Where Used | Status |
|---------|-----------|--------|
| SupervisorAgent (coordinator ↔ sub-agents) | **Orchestrator** — spawns specialists, aggregates | ✅ Implemented |
| GroundedAgent (gather → present anti-hallucination) | **Researcher** — gather sources, present with citations | ✅ Implemented |
| Intent classification routing | **Orchestrator** — classify into intent categories | ✅ Implemented |
| JevClassifier (decision model, sub-second routing) | **Not used** — too heavy for local model | ❌ Skipped |

### From Raven (EverMind-AI/Raven)
| Pattern | Where Used | Status |
|---------|-----------|--------|
| DAG planning with `depends_on` fields | **Orchestrator** — task decomposition with dependencies | ✅ Implemented |
| Ready-set scheduler (parallel execution of independent nodes) | **Orchestrator** — planned sequentially (user constraint) | ⚠️ Deferred (architecture ready, execution sequential) |
| Kleene-logic guards (when: condition) | **Not implemented** — too complex for now | ❌ Skipped |
| Decision nodes (routing branches) | **Not implemented** — simple if/else sufficient | ❌ Skipped |
| Per-Node output isolation (`.out.md`) | **All agents** — each writes to dedicated workspace | ✅ Implemented |

### From CLawTeam (HKUDS/ClawTeam)
| Pattern | Where Used | Status |
|---------|-----------|--------|
| Task dependency chains (`--blocked-by`) | **Orchestrator** — `depends_on` in task decomposition | ✅ Implemented |
| Git worktree isolation per task | **Coder** — dedicated `workspace/outputs/code/<task_id>/` | ✅ Implemented |
| Team templates (TOML) | **Not used** — use AGENTS.md format (OpenClaw native) | ❌ Skipped |
| Autoresearch parallel workers | **Not used** — sequential execution (user constraint) | ❌ Skipped |
| Leader-as-LLM orchestration | **Orchestrator** — AI decides routing, not hardcoded rules | ✅ Implemented |

### From OpenClaw Bundled Templates
| Pattern | Where Used | Status |
|---------|-----------|--------|
| Coordinator template (Chief-of-staff) | **Orchestrator** — full implementation | ✅ Implemented |
| Researcher template (gather & evaluate) | **Researcher** — full implementation | ✅ Implemented |
| Writer template (produce usable drafts) | **Not yet implemented** — planned for V2 (content generation) | ⏳ Future |
| Reviewer template (check artifacts) | **Not yet implemented** — planned for V2 (review workflow) | ⏳ Future |

### From 6 Evaluated Repos (snarktank/antfarm, Zhengyi003/openclaw-agent-team, etc.)
| Pattern | Where Used | Status |
|---------|-----------|--------|
| Intent routing (not keyword matching) | **Orchestrator** — intent classification | ✅ Implemented |
| SOUL.md role templates | **All agents** — follow similar role-definition pattern | ✅ Applied |
| Telegram group control with inline buttons | **Not used** — direct Telegram messaging (simpler) | ❌ Skipped |
| Shared memory files (GOALS.md, DECISIONS.md) | **Memory Keeper** — 4-layer memory replaces shared files | ✅ Implemented (improved) |
| Cron-based automation (cron.json) | **Memory Keeper** — scheduled maintenance | ✅ Implemented |
| Pre-built team configurations (4-person startup) | **Not used** — custom agents tailored to our needs | ❌ Skipped |
| Channel bindings per agent | **Not used** — single Telegram channel (simpler) | ❌ Skipped |

---

## Why We Chose Specific Patterns (and Rejected Others)

### Why Confidence-Based Routing (Corellis) instead of Keyword Matching?
Keyword matching is brittle — "build me a scraper" could be research or code. Intent classification + confidence scoring handles ambiguity better at the cost of one extra LLM inference (the routing decision itself).

### Why Sequential Execution (not Parallel)?
Per user constraint: single local model cannot handle concurrent subagents without severe performance degradation. Parallelism would cause timeout, OOM, or corrupted outputs. Sequential is slower but reliable.

### Why No P2P Agent Communication (Corellis)?
P2P adds complexity: agents talking to each other requires a messaging protocol between agents, error handling for inter-agent failures, and shared state management. The Orchestrator-as-hub pattern is simpler and sufficient for our use case.

### Why Git Worktree Isolation (CLawTeam) instead of Shared Workspace?
Shared workspace leads to file collisions, accidental overwrites, and debugging nightmares. Per-task git directories allow clean rollbacks, clear provenance, and no cross-contamination.

### Why Not Use SwarmClaw, Corellis, or Raven as Is?
- **SwarmClaw** adds an unnecessary abstraction layer (OpenClaw → SwarmClaw → LLM) and has worse security isolation (single trust boundary).
- **Corellis** requires Slack, Docker, cloud APIs, and 64GB RAM — all mismatches with our Telegram-first, local-model, single-VM setup.
- **Raven** is too complex (42 source directories, EverOS dependency, multi-LLM orchestration) for our needs. Its DAG mechanism is studied but not fully adopted.

---

## Agent Specifications

### Orchestrator
- **Role:** Central hub. Receives user requests, makes routing decisions, spawns specialists, aggregates outputs.
- **Key capabilities:** Confidence-based routing (high/medium/low), intent classification (6 categories), task decomposition with dependencies, failure handling with retry logic.
- **File:** `/Users/alexlam/.openclaw/workspace/agents/orchestrator/AGENTS.md`

### Researcher
- **Role:** Gather and evaluate evidence. Produce cited briefs from primary sources.
- **Key capabilities:** GroundedAgent anti-hallucination protocol (gather → present), freshness-aware sourcing, confidence scoring, unverified claim flagging.
- **File:** `/Users/alexlam/.openclaw/workspace/agents/researcher/AGENTS.md`

### Coder
- **Role:** Write, test, and debug code. Produce working, documented solutions.
- **Key capabilities:** Git worktree isolation (per-task directories), quality assessment (working/partial/broken), dependency-aware execution (checks for upstream outputs), honest failure reporting.
- **File:** `/Users/alexlam/.openclaw/workspace/agents/coder/AGENTS.md`

### Memory Keeper
- **Role:** Manage persistent memory across sessions.
- **Key capabilities:** 4-layer memory hierarchy (private/member/channel/company), self-improving corrections (3+ occurrences → promote), scheduled maintenance (daily/weekly/monthly cron), index management.
- **File:** `/Users/alexlam/.openclaw/workspace/agents/memory-keeper/AGENTS.md`

---

## What's Not Yet Implemented (V2 Planning)

1. **Writer agent** — content generation (articles, summaries, translations) based on OpenClaw's Writer template.
2. **Reviewer agent** — quality gate that checks specialist outputs against requirements (based on OpenClaw's Reviewer template).
3. **Browser agent** — web browsing automation (form filling, screenshot capture, rendered page analysis).
4. **Vision agent** — image/chart analysis, diagram generation.
5. **V2.5: DAG-ready scheduler** — when we add multiple local models, enable true parallel execution of independent sub-tasks.

---

## Conclusion

We evaluated 5 major open-source frameworks (SwarmClaw, Corellis, Agent Squad, CLawTeam, Raven) and 6 additional template repos, then extracted **the strongest patterns from each** and integrated them into 4 agent specifications tailored to our constraints:

- **Single local model** (Qwen3.6-35B-4bit)
- **Sequential execution** (no concurrent subagents)
- **Telegram-first interface**
- **OpenClaw native** (using `sessions_spawn`, not external orchestration)
- **Self-hosted on Alice's VM**

The resulting architecture is **lighter than any evaluated framework** while borrowing the best ideas from all of them: Corellis's confidence routing and 4-layer memory, Agent Squad's intent classification and anti-hallucination protocols, Raven's DAG task dependencies, CLawTeam's git worktree isolation and task chains, and the OpenClaw bundled template structure.

Nothing else on the market combines all these elements for a single-user, local-model, Telegram-first setup.

---
<!-- project: github.com/aiam20260308-coder/macmini-openclaw-workspace -->
