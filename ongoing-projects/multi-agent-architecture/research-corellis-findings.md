# Corellis Findings - Summary for Our Architecture

Date: 2026-11-12
Reference: https://github.com/CorellisOrg/Corellis

---

## Quick Verdict

**Can't run (cloud-only, Slack, Docker, heavy).** But **highly valuable as design inspiration** — they proved multi-agent on OpenClaw works in production.

**Real numbers from CorellisOrg:**
- Running since **February 2026** (6+ months production)
- **28 agents** ("lobsters") on a single server (64GB RAM, 16 vCPU)
- **50,000+ Slack messages** indexed across 30+ channels
- **500+ self-corrections** detected and persisted
- **200+ goals decomposed** and coordinated
- **17+ fleet-wide + per-lobster skills**

---

## 6 Patterns We Can Borrow (Design-Only)

### 1. 4-Layer Memory Model
```
Level 4: Company knowledge (read-only to all agents)
Level 3: Channel memory (shared within a chat)
Level 2: Member personal (individual agent state)
Level 1: Owner private (user's personal notes)
```
→ Memory flows **downward only** (private never leaks up unless explicitly allowed).

### 2. Skill Tier System (base / restricted / admin)
Agent manifests define which skills each agent can access. Prevents a specialist from calling tools it shouldn't.

### 3. Self-Improving (2nd Me)
Lobsters detect **semantic** user corrections (not keyword matching). Corrections logged to:
- `.learnings/corrections.md`
- `.errors.md`
- `.reflections.md`
- `.best-practices.md`

A daily cron promotes validated patterns (3+ occurrences) into `MEMORY.md` or `AGENTS.md`.

### 4. Confidence-Based Routing
- **High confidence** → auto-execute
- **Medium confidence** → structured prompt + human review
- **Low confidence** → ask human first

### 5. GoalOps Pattern (Decompose → Delegate → Self-Organize)
Controller breaks a goal into sub-goals, delegates to agents. Agents **coordinate peer-to-peer** (not all through the controller).

### 6. Peer-to-Peer Coordination
Agents talk to each other directly when they need to (not all traffic flows through the controller). Reduces bottlenecks for complex multi-step tasks.

---

## What We CANNOT Copy (and Why)

| Corellis Feature | Why Not For Us | Our Alternative |
|---|---|---|
| Persistent 24/7 agents (Docker containers) | Too heavy for per-request model | `sessions_spawn` per task |
| Teamind (vector embeddings for Slack) | Requires cloud APIs (OpenAI/Gemini) | Local embeddings (if Alice supports) |
| Slack bot dependency | No Telegram support | Our Telegram-first design |
| Cloud API requirement | AWS Bedrock / Anthropic only | Qwen3.6 via vLLM on Alice |
| 64GB/16vCPU per 28 agents | Far beyond our hardware | Per-request, minimal resources |

---

## Key Quote (from their docs)

> "OpenClaw provides the AI runtime (LLM sessions, tool execution, cron, sub-agents). Reimplementing this would be wasteful. Lobster Farm adds the fleet layer: multi-agent coordination, shared memory, governance, and operational tooling."

→ Corellis is to OpenClaw what Helm is to Kubernetes. It's a **governance layer ON TOP**, not a replacement.

---

## Bottom Line

**Study Corellis → Adopt patterns → Build our own.**

They prove multi-agent on OpenClaw works. We can't run it (cloud, Slack, Docker), but the **memory hierarchy, skill tiers, self-improving memory, confidence routing, and P2P coordination** are all reusable design ideas for our local-model Telegram setup.

---
<!-- project: github.com/aiam20260308-coder/macmini-openclaw-workspace -->
