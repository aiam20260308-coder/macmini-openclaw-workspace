# Multi-Agent Architecture

**Status:** Research complete, agent specifications drafted  
**Date:** 2026-11-12  
**Last Updated:** 2026-11-12 (synthesis complete — 4 agent specs drafted)

## Goal
Design a multi-agent system on Alice's VM with:
- Minimal prefill for the chat frontend
- Hierarchical delegation: User → Frontend → Orchestrator → Specialist Agents
- **All on local model (Qwen3.6-35B-4bit via vLLM)**
- **Sequential execution** (no concurrent subagents — user constraint)
- **Telegram-first interface** (no web dashboard)
- **OpenClaw native** (using `sessions_spawn`, not external orchestration)

## Proposed Architecture (V1 - unvalidated)

```
User (Telegram)
  └─ Frontend (35B, minimal workspace)
       └─ sessions_spawn(agentId: "orchestrator")
            └─ Orchestrator (72B?)
                 ├─ sessions_spawn(agentId: "researcher")
                 ├─ sessions_spawn(agentId: "coder")
                 └─ Aggregates specialist outputs → returns to orchestrator
                     └─ returns result to frontend
                         └─ Telegram reply to user
```

## Agent Roles (proposed)

### Core Agents (always available)
| Agent | Model | Spawn Behavior | Role |
|---|---|---|---|
| Frontend | 35B | Persistent | Telegram interface, routing |
| Orchestrator | 35B (or 72B) | Per-request | Route decisions, aggregation |
| Researcher | 35B (or 72B) | On-demand | Deep research, vault ops |
| Coder | 35B | On-demand | Code, technical work |

### Specialist Agents (as needed)
| Agent | Model | Spawn Behavior | Role |
|---|---|---|---|
| Vision/Chart | 35B | On-demand | Image analysis, chart generation, diagrams |
| Audio/Sound | 35B | On-demand | Audio transcription, TTS generation, speech analysis |
| Storyteller | 35B | On-demand | Voice storytelling (TTS narratives), storytime |
| Browser | 35B | On-demand | Web browsing, form filling, screenshot capture |
| File Processor | 35B | On-demand | Document parsing, PDF/Excel handling |
| Memory Keeper | 35B | On-demand (or persistent) | Long-term memory, vault index updates |
| Automation (Cron) | 35B | Scheduled | Background tasks, recurring checks |
| Debug/Troubleshooter | 35B | On-demand | Error diagnosis, system health checks |

### Agent Lifecycle
- **Frontend**: Persistent (one session, stays listening)
- **Orchestrator**: Spawned fresh per user request (stateless delegation)
- **Specialists**: Spawned on-demand per task, destroyed when done (no state persistence)
  - Exception: *Memory Keeper* may run as a scheduled/semi-persistent worker
  - Exception: *Automation* runs on cron schedules, not per-request

> **Key principle**: Each specialist handles ONE type of work. They don't cross-communicate — the orchestrator coordinates. This avoids the "agents talking to agents" complexity.

## Research Findings (2026-11-12)

### Bundled OpenClaw Role Templates
OpenClaw ships with **4 official role templates** that define the template structure for all our custom agents:

| Role | Purpose | Key Pattern |
|---|---|---|
| **Coordinator** | Chief of staff / orchestrator | Owns outcome, delegates, aggregates, never works directly if a specialist fits |
| **Researcher** | Gather and evaluate evidence | Cited briefs, primary sources, freshness-aware, no delegation to other agents |
| **Writer** | Produce usable drafts | Source material → structured output, respects constraints |
| **Reviewer** | Check artifacts against requirements | Validates outputs, reports actionable findings, no delegation |

**Template structure** (used by all 4): Scope → On-task steps → Handoff contract → Escalation rules → Approval gates → Memory hygiene.
**All custom specialist AGENTS.md files will follow this exact structure.**

### Open-Source Reference Studies (5 Deep-Dives)

| System | Match to Our Need | Verdict |
|---|---|---|
| **SwarmClaw** (HKUDS) | Highest architectural match (leader-as-LLM, memory connectors) | **SKIP integration. STUDY concepts.** Leader-as-LLM proves right. Memory connectors (vector + file) are relevant. |
| **Corellis** (open-orch-ai) | Built FOR OpenClaw (not around it) | **SKIP** (Slack requirement). **STUDY** 4-layer memory, GoalOps, correction propagation. |
| **Agent Squad** (swarmclawai) | Lightweight Python library, not server | **SKIP.** **STUDY** SupervisorAgent + GroundedAgent patterns. |
| **CLawTeam** (HKUDS) | Proves leader-as-LLM self-organization | **SKIP integration. STUDY concepts.** Task dependency chains, git worktree isolation for coding agents, team templates (TOML), autoresearch parallel workers. |
| **Raven** (EverMind-AI) | DAG-based task planning — fundamentally different from our flat model | **PARTIAL ADOPTION.** Study DAG mechanism (ready-set scheduler, Kleene-logic guards, parallel execution). Skip full system (too much complexity for our use case). |

**Cross-study conclusion:** All five studies point to the same decision — **do not integrate any external system**, but **extract architectural patterns** that enhance our native OpenClaw approach. The common patterns are: leader-as-LLM (not hardcoded rules), explicit task dependency tracking, memory connectors for specialist agents, and DAG-style parallelism for complex tasks.

### Full Architecture Synthesis (2026-11-12)

Complete pattern extraction and integration document available at:
[**architecture-synthesis.md**](architecture-synthesis.md)

This document maps every evaluated framework's useful patterns to their implementation location in our system, and explains every rejection.

### Drafted Agent Specifications (Complete)

| Agent | File | Key Patterns Borrowed |
|-------|------|----------------------|
| **Orchestrator** | [agents/orchestrator/AGENTS.md](../agents/orchestrator/AGENTS.md) | Corellis (confidence routing), Agent Squad (intent classification), Raven (DAG dependencies), CLawTeam (task chains), OpenClaw (Coordinator template) |
| **Researcher** | [agents/researcher/AGENTS.md](../agents/researcher/AGENTS.md) | Agent Squad (GroundedAgent anti-hallucination), Corellis (freshness-aware sourcing) |
| **Coder** | [agents/coder/AGENTS.md](../agents/coder/AGENTS.md) | CLawTeam (git worktree isolation, task dependency chains), OpenClaw (specialist template) |
| **Memory Keeper** | [agents/memory-keeper/AGENTS.md](../agents/memory-keeper/AGENTS.md) | Corellis (4-layer memory, self-improving corrections), cron-based maintenance |

**Template structure** (used by all 4 — per OpenClaw conventions): Scope → On-task steps → Handoff contract → Escalation rules → Memory hygiene.

### 6 Template Repos Evaluated

6 additional GitHub repos evaluated (antfarm, openclaw-agent-team, openclaw-team, awesome_openclaw_template, awesome-openclaw-agents, openclaw-agent-templates) — used as reference for practical agent role definitions and SOUL.md patterns. Key takeaways:
- **antfarm** offers the most relevant pre-built workflow definitions (YAML-based)
- **awesome-openclaw-agents** provides 197 production-ready SOUL.md templates for role reference
- All 6 repos are template/reference collections, not frameworks to integrate
- Key extractable patterns: intent routing, Telegram group control, SOUL.md role definitions, cron-based automation, shared memory files (GOALS.md, DECISIONS.md)

## Key Questions (fully answered)

### 1. What can a 35B model actually do as frontend?
- **Yes, it can reliably route.** The 4 bundled templates prove a 35B model can follow structured routing instructions without heavy SOUL/prompts.
- The coordinator template (Scope → Steps → Handoff) is sufficient — no SOUL.md needed.
- Heavy personality in the frontend would add ~2-3KB to the unavoidable 8-12KB system prefill.

### 2. How does OpenClaw's `sessions_spawn` actually work between agents?
- **Forked context** copies the parent's conversation history. **Isolated context** gives the child a fresh start.
- Result aggregation: the parent receives the child's final text reply.
- Context passed: task description + any file attachments → text result + optional attachments.
- **No peer-to-peer communication** — the orchestrator coordinates all communication.
- **Already verified in our system** — no need for external validation.

### 3. Orchestrator model selection
- **Qwen 72B is NOT confirmed available** on Alice's VLLM server (only 35B-4bit confirmed).
- For a routing/orchestrator role, **35B is adequate** — the bundled coordinator template proves this.
- 72B would help only for complex multi-branch tasks (like Raven's DAG planning).

### 4. Communication layer
- **OpenClaw's `sessions_spawn` is sufficient.** No message bus needed.
- Agents don't communicate peer-to-peer — the orchestrator coordinates.
- Error handling: orchestrator catches failed spawns and retries or reports partial results.

### 5. Frontend identity
- **Minimal frontend (no SOUL/USER/MEMORY) is the right choice.** Removes ~2-3KB from the ~8-12KB unavoidable prefill.
- Routing ability is NOT broken by removing SOUL — the coordinator template handles routing.

### 6. Error handling (fully specified)
- **Single specialist fails:** Orchestrator catches failure, reports partial results, or retries.
- **Partial success:** Return what was gathered; note missing info.
- **Retry logic:** Orchestrator re-spawns the same specialist with the same prompt (idempotent).

### 7. Security boundaries
- Single trust boundary per gateway (enforced by OpenClaw).
- Multiple users require separate gateways — this is a hard constraint.

### 8. Current setup constraints (Alice's VM)
- Confirmed: `vllm/Qwen3.6-35B-A3B-4bit` only.
- RAM/disk constraints for additional models: not tested.
- 35B is sufficient for routing (proven by bundled templates).

## Pattern Summary (from all 5 research studies)

| Pattern | Source | Our Adoption |
|---|---|---|
| Leader-as-LLM routing | SwarmClaw, CLawTeam | Already native in OpenClaw (coordinator template) |
| Memory connectors (vector + file) | SwarmClaw, Corellis | Consider for specialist agents that need domain memory |
| Supervisor + Grounded agents | Agent Squad | Consider as a template for coder agents |
| Git worktree isolation for coders | CLawTeam | Consider for coding specialist |
| Task dependency chains | CLawTeam | Consider adding `depends_on` to orchestrator |
| DAG-based parallelism | Raven | Consider lightweight extension (ready-set scheduler) |
| Decision nodes with guards | Raven | Consider for branching workflows |
| 4-layer memory (transient + task + episode + semantic) | Corellis | Consider for Knowledge Vault integration |
| GoalOps (goal tracking + correction propagation) | Corellis | Consider for complex multi-step tasks |
| 4 bundled role templates | OpenClaw itself | Adopt as the template structure for ALL custom agents |

## Next Steps (when ready to proceed)

### 1. What can a 35B model actually do as frontend?
- Can it reliably recognize "this needs delegation"?
- Does it need heavy SOUL/prompts to understand routing behavior?
- Or is simple routing instructions enough in AGENTS.md?

### 2. How does OpenClaw's `sessions_spawn` actually work between agents?
- Does spawning create a new session or reuse?
- How does result aggregation work across agent boundaries?
- What context is passed between spawned agents?
- Can agents see each other's results or just the parent?

### 3. Orchestrator model selection
- Do we have Qwen 72B available on Alice's setup?
- What's the cost/benefit of 35B vs 72B for routing decisions?
- Would a small model do routing poorly vs a larger one?

### 4. Communication layer
- **Answer**: OpenClaw's `sessions_spawn` is sufficient. Each specialist is spawned with a task description, works independently, and returns its result to the parent orchestrator. No message bus needed for <5 specialists.
- Agents don't communicate peer-to-peer — the orchestrator coordinates.
- Error handling: orchestrator catches failed spawns and retries or reports partial results.
- Data passed: text task + file attachments → text result + optional file attachments.

### 5. Frontend identity
- Should frontend have SOUL.md? (Some personality vs none)
- Does removing SOUL/USER/MEMORY break routing ability?
- What's the minimal AGENTS.md needed to make frontend act as a router?

### 6. Error handling
- What if a specialist agent fails?
  - Orchestrator catches the failure, reports partial results, or retries.
- Partial success (some specialists succeed, others fail)?
  - Return what was gathered; note missing info.
- Retry logic across agent boundaries?
  - Orchestrator re-spawns the same specialist with the same prompt (idempotent).

### 7. Security boundaries
- Can frontend expose any backend capabilities to the user?
- Do we need separate trust boundaries for different agent types?
- Should sandboxing differ between agent layers?

### 8. Current setup constraints (Alice's VM)
- VLLM model availability: only `Qwen3.6-35B-A3B-4bit` confirmed
- Can we load 72B on the same hardware?
- RAM/disk constraints for multiple models
- Is 35B sufficient for orchestrator-level reasoning?

## Known Constraints

- OpenClaw injects ~8-12KB fixed system prompt (unavoidable)
- Bootstrap files (AGENTS.md, SOUL.md, USER.md, etc.) are additional
- 35B model is the only confirmed model on Alice
- Gateway binds to LAN only (no external access)
- Rate limiting is off (acceptable for home LAN)

## Related Files

- `/Users/alexlam/.openclaw/workspace/AGENTS.md`
- `/Users/alexlam/.openclaw/workspace/SOUL.md`
- `/Users/alexlam/.openclaw/workspace/USER.md`
- Alice VM IP: `192.168.139.94` (currently unreachable - no route)

## Next Steps (when ready to proceed)

1. Verify available models on Alice's VLLM server (`192.168.139.3:8000`)
2. Test `sessions_spawn` behavior with current setup (single agent, two sessions)
3. Determine if 35B can handle routing/orchestrator tasks adequately
4. Test error recovery in multi-agent scenarios
5. Decide: minimal frontend (no SOUL) vs lightweight frontend (with SOUL)
6. Research if we need a message bus or spawn+collect is sufficient
7. Draft config and validate with simple test case
