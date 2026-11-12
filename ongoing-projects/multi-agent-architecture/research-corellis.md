# Research: Corellis Deep-Dive

Date: 2026-11-12

Reference: https://github.com/CorellisOrg/Corellis
GitHub: https://github.com/CorellisOrg/Corellis

---

## 1. Resources Needed

### Hardware Requirements (their production setup)
- **Server**: 64GB RAM, 16 vCPU (runs 28 lobsters)
- **Per lobster**: ~2-4GB RAM (Docker container with OpenClaw gateway, Chrome, VNC/noVNC)
- **Disk**: Docker images + data files — ~20-30GB for 28 lobsters
- **GPU**: Not required

### LLM Provider Requirements
Corellis **requires either AWS Bedrock or Anthropic API** (from `.env.example`):

```
AWS_ACCESS_KEY_ID=     # recommended
AWS_SECRET_ACCESS_KEY=
AWS_REGION=us-west-2
# OR
ANTHROPIC_API_KEY=
```

Optional:
- **Brave Search API** (web search)
- **ElevenLabs** (TTS voice)
- **Google Gemini** (alternative model)
- **Azure OpenAI** (for o3/o4 models)

### Critical Finding: **Does NOT support local models (Ollama/vLLM)**
- All providers listed are cloud-based (AWS Bedrock, Anthropic, OpenAI, Azure)
- No Ollama, no LM Studio, no vLLM support
- No way to point to a local OpenAI-compatible endpoint like our Alice VM

### Minimum Viable Spec
| Resource | Per Lobster | For 5 Lobsters (our scale) |
|---|---|---|
| RAM | 2-4 GB | 15-25 GB total |
| CPU | 1-2 cores | 5-10 cores |
| Disk | 2-5 GB | 15-30 GB |
| GPU | Not required | Not required |

---

## 2. Setup Difficulty

### Installation Steps
```bash
git clone https://github.com/CorellisOrg/corellis.git
cd corellis
cp .env.example .env     # add your LLM API key (AWS Bedrock or Anthropic)
docker compose up -d     # launch your first lobster
```

### Additional Setup Required
1. **Create Slack bot** for each lobster:
   ```bash
   ./scripts/create-slack-app.sh <name>
   # → Follow install link, click Allow, get tokens
   ```
2. **Spawn each lobster**:
   ```bash
   ./scripts/spawn-lobster.sh alice U0XXXXXXXXX xoxb-... xapp-...
   ```
3. **Configure Teamind** (optional but recommended):
   - Set up vector embeddings (OpenAI `text-embedding-3-small` or Gemini)
   - Configure SQLite database for message indexing
   - Set up crons for incremental indexing and daily digests

### Verdict on Setup Difficulty
**High — heavily configured.** It's not plug-and-play. The `git clone + docker compose` is simple, but:
- Requires **Slack bot apps** for each agent (mandatory in current design)
- Requires **cloud API keys** (AWS Bedrock or Anthropic — no local models)
- Requires **Docker Desktop** with full system access
- Requires **Node.js** for Teamind (vector embeddings, search)
- Slack is the primary communication channel — **no Telegram support documented**

For a local-only setup with Qwen3.6 on Alice: **Not feasible** without significant rewrites.

---

## 3. Maintenance Status

### Production-Tested (real production use)
- **Running continuously since February 2026** (not experimental)
- **28 lobsters on a single server** (64GB RAM, 16 vCPU)
- **50,000+ Slack messages indexed** across 30+ channels
- **500+ self-corrections detected and persisted**
- **200+ goals decomposed and coordinated**
- **17+ fleet-wide + custom per-lobster skills**

### Evidence of Active Maintenance
- 24 operational scripts, battle-tested in production
- CI/CD pipeline with automated testing
- Regular new features (goal coordination, confidence-based routing, self-improving)

### Risk Assessment
- **Real production use** by CorellisOrg's own team (28 lobsters handling ops, marketing, releases, weekly reports)
- **Small but dedicated team** — they run their own company with it
- **No indication of abandonment** — active since Feb 2026 with real workload
- **MIT License** — can fork/modify freely if needed

---

## 4. Architecture & Design

### 4-Layer Architecture
```
┌─────────────────────────────────────────┐
│  Layer 4: Governance & Skills           │
│  AGENTS.md, manifest.json, 17 skills    │
│  → Defines behavior, protocols, perms   │
├─────────────────────────────────────────┤
│  Layer 3: Fleet Operations              │
│  24 shell scripts + Teamind (Node.js)   │
│  → Spawn, sync, upgrade, monitor, backup│
├─────────────────────────────────────────┤
│  Layer 2: Container Isolation           │
│  Docker + bind mounts + secrets         │
│  → Per-lobster isolation with shared r  │
├─────────────────────────────────────────┤
│  Layer 1: OpenClaw Runtime              │
│  Gateway, sessions, tools, cron, ACP    │
│  → Execution engine for each lobster    │
└─────────────────────────────────────────┘
```

### Corellis owns Layers 2-4. Layer 1 (OpenClaw) is the upstream dependency.

### How GoalOps Works (Goal Orch
stration)
```
Owner: "Launch competitive analysis for product X"
    │
    ▼
Controller: Breaks into 6 sub-goals
    │
    ├──→ Lobster A (market research) → Sub-tasks → Report back
    ├──→ Lobster B (feature comparison) → Sub-tasks → Report back
    ├──→ Lobster C (payments)
    ├──→ Lobster D (partnerships)
    ├──→ Lobster E (ops)
    └──→ Lobster F (frontend)
    │
    (P2P coordination between lobsters)
    │
    ▼
Controller: Full analysis delivered to owner
```

### Key Design Points
- Controller **decomposes and delegates** — does not micromanage
- Lobsters **self-organize and coordinate peer-to-peer** (not all through controller)
- `goal-participant` skill defines the complete protocol each lobster follows
- Confidence-based routing for ACP coding agents (Claude Code, Codex, Cursor): high confidence → auto-execute, medium → structured prompt + review, low → ask human first
- **Lobsters are persistent** (running 24/7 in Docker containers) — not per-request like our plan

### Pattern Comparison to Our Plan
| Aspect | Our Plan | Corellis | Match? |
|---|---|---|---|
| Orchestrator-workers | sessions_spawn per task | Persistent lobsters, GoalOps | ⚠️ Different model |
| Routing | OpenClaw `sessions_spawn` | Controller decomposes + assigns | ✅ Similar intent |
| Aggregation | Orchestrator collects results | Controller collects results | ✅ Same pattern |
| Error handling | Manual retry | Confidence-based routing + review | ⚠️ They have a system |
| Chat interface | Telegram (custom) | **Slack** (primary — no Telegram) | ❌ No match |
| Memory | Custom memory keeper | 4-layer memory + Teamind | ⚠️ They have this |
| Local models | Qwen3.6 via vLLM | **Cloud only** (AWS/Anthropic) | ❌ No match |
| Persistence | Per-request (stateless) | 24/7 persistent containers | ❌ Different approach |
| Docker | Not required | **Required** (per lobster) | ❌ Extra dependency |

**Key insight:** Corellis is fundamentally a **governance layer** for OpenClaw, running persistent agents in Docker containers. It's not a replacement for our per-request `sessions_spawn` model — it's a different architecture entirely designed for **persistent organizational teams**, not ad-hoc task delegation.

---

## 5. OpenClaw Compatibility

### What is Corellis?
Corellis is **a fleet management layer ON TOP of OpenClaw**. Per the documentation:

> "OpenClaw provides the AI runtime (LLM sessions, tool execution, cron, sub-agents). Reimplementing this would be wasteful. Lobster Farm adds the fleet layer: multi-agent coordination, shared memory, governance, and operational tooling."

### Relationship to OpenClaw
- Corellis **requires OpenClaw** — it cannot run standalone
- Corellis manages: spawning, monitoring, broadcasting, upgrading, health checks
- OpenClaw handles: LLM sessions, tool execution, cron, sub-agents (Layer 1)
- Corellis manages Docker containers, shared directories, 24 shell scripts (Layers 2-4)
- Analogy: Corellis is to OpenClaw what Helm is to Kubernetes

### Can We Use It Alongside Our Architecture?
**Not really.** Corellis replaces the entire multi-agent concept:
- Instead of: `Telegram → OpenClaw → sessions_spawn → LLM (local)`
- Corellis: `Slack → Corellis Controller → Docker Lobsters (each with OpenClaw) → LLM (cloud)`

Corellis is designed for a **28-agent team running 24/7**. Our plan is for a **single user, per-request delegation**. The architectures serve different purposes.

### Can We Adapt Parts of It?
Potentially:
- **4-layer memory model** (company → channel → member → private) — interesting pattern
- **Self-improving (2nd Me)** system — semantic correction detection, lesson promotion
- **Skill tier system** (base/restricted/admin) — useful permission model
- **Teamind** (collective memory with vector embeddings) — interesting but requires cloud APIs

---

## 6. Memory Model

### 4-Layer Memory Architecture
```
┌────────────────────────────────────────────┐
│ Layer 4: Company Knowledge (read-only)     │
│   company-memory/, company-skills/         │
│   → All lobsters can read, none can write  │
├────────────────────────────────────────────┤
│ Layer 3: Channel Memory                    │
│   team/channels/<ChannelID>.md             │
│   → Shared within a Slack channel          │
├────────────────────────────────────────────┤
│ Layer 2: Member Personal                   │
│   team/members/<UserID>.md                 │
│   → Individual + their lobster + controller│
├────────────────────────────────────────────┤
│ Layer 1: Owner Private                     │
│   MEMORY.md, daily logs                    │
│   → Only the lobster's owner sees this     │
└────────────────────────────────────────────┘
```

### Teamind — Collective Team Memory
- Vector embeddings index all Slack messages (OpenAI or Gemini)
- SQLite database with message embeddings and LLM-generated thread summaries
- Semantic search: "what was decided about the pricing model?" → ranked results
- Daily personalized digest per lobster (markdown)
- Indexer runs incrementally every hour, digest daily

### Self-Improving (2nd Me)
- Lobsters detect user corrections (semantic, not keyword-based)
- Record in `.learnings/corrections.md`, `.errors.md`, `.reflections.md`, `.best-practices.md`
- Daily cron promotes validated patterns (3+ occurrences) to `MEMORY.md` or `AGENTS.md`
- Fleet-wide sync broadcasts changes to all lobsters

### Verdict
Memory model is **well-designed and sophisticated**, but relies heavily on:
- **Slack** (Teamind indexes Slack messages)
- **Cloud APIs** (vector embeddings via OpenAI/Gemini)
- **Persistent containers** (lobsters running 24/7 with private state)

---

## 7. Security / Trust Model

### What We Found
- **Docker containers** — each lobster in an isolated Docker container
- **Read-only bind mounts** — shared knowledge is read-only to lobsters
- **Separate private storage** — each lobster has its own `configs/<name>/workspace/` with private RW storage
- **Tiered skill access** (base/restricted/admin via `manifest.json`)
- **4-layer memory isolation** — private memory flows downward only, never upward without explicit action
- **Gateway watchdogs** (24 operational scripts)

### Concerns for LAN Setup
- **Requires Docker** — we need Docker Desktop, which adds complexity
- **Slack bot apps** are mandatory (no Slack = much reduced functionality)
- **Cloud API dependency** — no local model support
- **No mention of per-lobster network isolation** beyond Docker containers
- **Shared directories** — bind mounts could be a security concern if misconfigured

### Verdict
Security model is **solid for their use case** (a team running 28 lobsters on a single server). However:
- Docker requirement adds a layer we don't want
- Slack dependency eliminates this for our Telegram-first design
- Cloud API requirement eliminates local-model use

---

## 8. Known Limitations

### Showstoppers for Our Use Case

1. **No local model support** — requires AWS Bedrock or Anthropic API. No Ollama, no vLLM, no OpenAI-compatible endpoints. **This is a complete blocker** for our Alice setup.

2. **Slack is mandatory** — the entire communication model is built around Slack bots. There's no Telegram support. The README explicitly states: "Teamind and some broadcast scripts require Slack."

3. **Docker required** — each lobster runs in its own Docker container. Our Alice VM may not have Docker Desktop available, and even if it does, managing containers adds complexity.

4. **Hardware too heavy** — their 64GB/16 vCPU server runs 28 agents. For 5 agents, you'd still need 15-25GB RAM. Alice's specifications are unknown but likely much lighter.

5. **Cloud API costs** — embeddings, API calls, and services all add up with 24/7 running agents.

6. **Persistent agents** — 24/7 running containers, not per-request spawned agents. This contradicts our resource-minimizing approach.

### Other Limitations
- **Single server dependency** — all 28 lobsters on one machine; no multi-node support documented
- **Small community** — built by one team for their own company use; limited external contributions
- **No cross-platform** — macOS/Linux with Docker; no Windows support documented

---

## 9. Verdict

### Should We Use Corellis?

**No — it's fundamentally the wrong architecture for our use case.**

### Reasons to Skip

1. **No local model support** — requires AWS Bedrock or Anthropic API. Our entire plan is based on Qwen3.6-35B on Alice.

2. **Slack-only communication** — built around Slack bots. No Telegram support. Our interface is Telegram-first.

3. **Docker dependency** — adds a heavy infrastructure layer we don't need.

4. **Hardware requirements too high** — 64GB RAM, 16 vCPU for 28 agents. We don't have this.

5. **Persistent 24/7 agents** — contradicts our per-request, minimal-resource approach.

6. **Cloud API costs** — ongoing costs for API keys, embeddings, etc. We want local/zero-cost.

### Reasons to Study It

1. **4-layer memory model** (company → channel → member → private) — elegant hierarchy worth studying for our knowledge vault integration
2. **Self-improving (2nd Me)** system — semantic correction detection and lesson promotion is a clever pattern
3. **Skill tier system** (base/restricted/admin) — useful permission model for our agents
4. **Teamind** (collective memory with vector search) — interesting concept, though cloud-dependent
5. **GoalOps pattern** (decompose → delegate → self-organize) — similar to our coordinator-workers but with P2P coordination

### Recommendation
**Skip Corellis entirely for architecture, but adopt the memory model patterns:**
- 4-layer memory hierarchy (adapt for our knowledge vault)
- Self-improving correction detection (add to our memory keeper agent)
- Skill tier system (add to our AGENTS.md files)
- Teamind concept (but using local embeddings, not cloud APIs)

**Corellis proves that building multi-agent systems on OpenClaw is viable** (they run 28 agents in production). However, its architecture (Docker, cloud-only, Slack) is incompatible with our design (local models, Telegram, per-request spawning).

---

## Appendix: Key Links

- **GitHub**: https://github.com/CorellisOrg/Corellis
- **Arch
https://github.com/CorellisOrg/Corellis/blob/main/ARCHITECTURE.md
- **Capabilities**: https://github.com/CorellisOrg/Corellis/blob/main/docs/capabilities.md
- **Tutorial (3-person team)**: https://github.com/CorellisOrg/Corellis/blob/main/docs/tutorial-3-person-team.md
- **License**: MIT
- **Production**: 28 lobsters on 64GB/16vCPU, running since Feb 2026
- **Primary dependency**: OpenClaw (Layer 1)
