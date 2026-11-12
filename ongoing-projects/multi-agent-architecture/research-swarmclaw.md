# Research: SwarmClaw Deep-Dive

Date: 2026-11-12

Reference: https://github.com/swarmclawai/swarmclaw
Docs: https://swarmclaw.ai/docs
Latest version: **v1.9.40** (MIT License)

---

## 1. Resources Needed

### Hardware Requirements
- **Node.js**: >= 22.6.0 (TypeScript/Next.js stack)
- **Memory**: No official minimum stated, but includes **lean session history storage** (compacts transcript blobs after persistence, reduces page-load memory pressure on lower-RAM devices). Desktop releases note "leaner chat history" improvements — suggests ~4-8GB RAM should work.
- **Disk**: Node.js project + npm dependencies. Docker image uses `node:22-slim` base (roughly ~200MB base + node_modules). No GPU requirement.
- **CPU**: Standard — no GPU needed. SwarmClaw doesn't run LLMs itself; it's an orchestration layer.

### LLM Provider Requirements
- **Does NOT require Claude.** Supports 24+ built-in providers:
  - Claude Code CLI, Codex CLI, OpenCode CLI, Gemini CLI, GitHub Copilot CLI, Cursor Agent CLI, **Qwen Code CLI**
  - Anthropic, OpenAI, OpenRouter, Google Gemini, DeepSeek, Groq, Together, Mistral, xAI, Fireworks, Nebius, DeepInfra
  - **Ollama** ✅ (local models — this is our Qwen3.6 path)
  - **LM Studio** ✅ (local models)
  - **OpenClaw** ✅ (direct gateway integration)
  - Goose, Hermes Agent
  - Plus custom endpoints (any OpenAI-compatible)

**Key point:** SwarmClaw can run entirely on local models (Ollama, LM Studio) or API keys. No mandatory cloud provider. For our setup: we could run Qwen3.6-35B on Alice's vLLM through any OpenAI-compatible endpoint, or use Ollama.

### Minimum Viable Spec for Local Setup
| Resource | Minimum | Recommended |
|---|---|---|
| RAM | 4 GB | 8+ GB |
| CPU | 2 cores | 4+ cores |
| Disk | 2 GB (project + deps) | 5 GB (with data + agents) |
| GPU | Not required | Not required |

---

## 2. Setup Difficulty

### Installation Paths (3 options)

**Option A: npm global install (simplest)**
```bash
npm i -g @swarmclawai/swarmclaw
swarmclaw
```
Starts server on `http://localhost:3456`. That's it.

**Option B: Quickstart from source**
```bash
git clone https://github.com/swarmclawai/swarmclaw.git
cd swarmclaw
nvm use
npm run quickstart
```
Installs deps, prepares config, starts server on `localhost:3456`.

**Option C: Docker**
```bash
git clone https://github.com/swarmclawai/swarmclaw.git
cd swarmclaw
mkdir -p data
touch .env.local
docker compose up -d --build
```
Requires Docker Desktop. Data persists in mounted `data/` volume.

### OpenClaw Integration
SwarmClaw has a **direct OpenClaw skill**:
```bash
openclaw skills install swarmclaw
```
This installs a SwarmClaw skill into your OpenClaw agents. What it does:
- Exposes SwarmClaw as an OpenClaw skill that agents can call
- Enables routing from OpenClaw gateways into SwarmClaw agents
- Uses SwarmClaw's protocol v4 for gateway communication

### Configuration Required
After install, you configure:
1. **Model providers** — API keys for any LLM you want to use (Anthropic, OpenAI, or local Ollama/LM Studio endpoints)
2. **Agents** — Define agent personalities, system prompts, tool selection, skills
3. **Connectors** — Connect chat platforms (Telegram, Discord, Slack, Matrix) or local file queues
4. **Memory/Knowledge** — Long-term memory, knowledge sources, grounding

### Verdict on Setup Difficulty
**Moderate.** The server itself installs in 2 commands. The complexity is in configuring:
- Multiple agent definitions
- Provider credentials (whether cloud API keys or local model endpoints)
- Chat connectors (Telegram bot token, etc.)
- Memory and knowledge bases

For a local-only setup with Qwen3.6 on Alice:
1. Install SwarmClaw (2 commands)
2. Point it to Alice's vLLM endpoint as a custom OpenAI-compatible provider
3. Define agents and their roles
4. (Optional) Connect Telegram

**No, it's not "plug-and-play" ready for our exact use case.** It requires configuration — but the configuration is straightforward once the server is running.

---

## 3. Maintenance Status

### Active Development
- **Last commit**: June 30, 2026 (5 months active, with commits scattered through June)
- **Latest version**: **v1.9.40** (as of Nov 2026)
- **Release cadence**: Frequent — changelog shows releases v1.9.10 through v1.9.40 in what appears to be a ~3-4 month window
- **Maintainer**: SwarmClaw team (noreply@swarmclaw.ai), appears to be a small active team

### Evidence of Active Maintenance
- Regular new features: provider updates, desktop app improvements, Docker image publishing (linux/amd64 + linux/arm64), bug fixes
- Active PRs and contributions from external contributors (e.g., kriptoburak)
- CI/CD pipeline with automated testing
- Discord community server

### Risk Assessment
- **Established, not experimental** — v1.9.x implies ~1.9 years of active development
- **Small team** — maintainers appear to be a small group; risk of single-point-of-failure
- **No indication of abandonment** — active development through mid-2026
- **MIT License** — can fork/modify freely if needed

---

## 4. Architecture & Design

### Core Model (5 surfaces)
| Surface | Purpose |
|---|---|
| **Direct chat** | Open-ended work with one agent |
| **Chatroom** | Persistent free-form multi-agent collaboration |
| **Structured Session** | Bounded runs with outputs, operator controls, completion |
| **Task** | Concrete queued work with ownership, dependencies, retry history |
| **Project** | Durable scope grouping agents, tasks, schedules, and goals |
| **Inbox** | Isolated external sender conversations from connectors |
| **Memory** | Durable recall tied to agents, chats, and learned behavior |
| **Knowledge** | Shared sources, ingestion, grounding, citations across workspace |

### Delegation Model
- **Agent-to-agent delegation** — agents can spawn other agents (similar to our OpenClaw `sessions_spawn`)
- **CLI delegation** — agents can delegate to Claude Code, Codex, OpenCode, Gemini CLI, Cursor Agent CLI, Qwen Code CLI, and other configured backends
- **Schedules** — background tasks with retries, delivery status tracking, credential preflight

### Pattern Comparison to Our Plan
| Aspect | Our Plan | SwarmClaw | Match? |
|---|---|---|---|
| Orchestrator-workers | Custom OpenClaw agents | Built-in agents with CLI backends | ✅ Similar concept |
| Routing | OpenClaw `sessions_spawn` | Agent-to-agent delegation | ✅ Same pattern |
| Aggregation | Orchestrator collects results | Structured Sessions with outputs | ✅ Same pattern |
| Error handling | Manual retry in orchestrator | Built-in retry with backoff | ⚠️ They handle it |
| Chat interface | Telegram (custom) | Built-in connectors (Telegram, Discord, etc.) | ⚠️ They have this |
| Memory | Custom memory keeper | Built-in memory + knowledge system | ⚠️ They have this |
| Local models | Qwen3.6 via vLLM | Ollama, LM Studio, custom endpoints | ✅ Supported |

**Key insight:** SwarmClaw essentially packages everything we're planning into one system. Instead of:
```
OpenClaw frontend → sessions_spawn orchestrator → sessions_spawn specialists
```

SwarmClaw provides:
```
Chat connector (Telegram) → SwarmClaw agent → delegation to CLI backends (local LLM)
```

The fundamental architecture (coordinator spawns workers, aggregates results) is the same.

---

## 5. OpenClaw Compatibility

### What the OpenClaw Skill Does
The `openclaw skills install swarmclaw` integration:
1. Installs a SwarmClaw skill into your OpenClaw agents
2. Exposes SwarmClaw as an callable tool within OpenClaw agents
3. Routes agent commands through SwarmClaw's protocol v4
4. Enables OpenClaw gateways to delegate to SwarmClaw agents

### Does It Replace or Augment OpenClaw?
**Augments.** SwarmClaw is a separate server running on `localhost:3456`. It doesn't replace OpenClaw — it's a parallel orchestration layer that OpenClaw agents can call.

Key architectural concern: **This creates a layer between our agents and the LLMs.** With SwarmClaw, the flow becomes:
```
Telegram → OpenClaw Gateway → SwarmClaw (via skill) → LLM (Ollama/vLLM)
```

That adds latency and complexity compared to our original plan:
```
Telegram → OpenClaw Gateway → sessions_spawn → LLM (Ollama/vLLM)
```

**Verdict:** The integration exists but adds a dependency layer we may not need. We'd get SwarmClaw's features (memory, scheduling, connectors) but at the cost of an additional service to run and configure.

---

## 6. Memory Model

### How Agents Share/Persist State
- **better-sqlite3** for structured storage (database-backed, not in-memory)
- **Transcript compaction** — legacy transcript blobs migrate into `session_messages` table, compacted from session records after persistence
- **Long-term memory** — durable recall tied to agents, chats, and learned behavior
- **Knowledge bases** — shared sources, ingestion, grounding, citations across workspace
- **Data directory** — OS app-data location (`~/.config/SwarmClaw` on Linux, `~/Library/Application Support/SwarmClaw` on macOS)
- **Docker** — persists data via mounted `data/` volume

### Durability
- Data persists across restarts (SQLite-backed)
- Transcript compaction reduces memory pressure on lower-RAM devices
- Schedule delivery status recorded back to schedules (visible without digging)
- Dead-letter queue for repeatedly failing tasks

### Concerns for Our Use
- SQLite is file-based — works on local hardware, no separate database needed
- No in-memory-only state — good for persistence across restarts
- Data stored in standard OS directories — accessible for backups

---

## 7. Security / Trust Model

### What We Found
- No explicit mention of sandboxing beyond Docker sandbox browser
- Credentials managed per-provider (API keys)
- Local file-queue connectors with inbox/outbox/archive/error folders for JSON command handoff
- No mention of per-agent permission models or trust boundaries

### Concerns for LAN Setup
- **Single trust boundary** — SwarmClaw itself runs as one process; if compromised, all agents are accessible
- **No mention of per-agent isolation** — unlike our plan where each specialist is a separate OpenClaw agent with its own `AGENTS.md`
- **Docker sandbox** exists for browser execution but not for agent code execution
- The Electron desktop app runs the server locally, which is good for LAN-only setup but means any network-exposed API could be a concern

### Verdict
SwarmClaw doesn't have the granular trust boundaries we'd need for a security-conscious setup. Our OpenClaw per-agent approach (separate `AGENTS.md` per agent) might actually be MORE secure than a monolithic SwarmClaw instance.

---

## 8. Known Limitations

### Limitations for Our Use Case

1. **Local model performance unknown** — While Ollama and LM Studio are supported, no benchmarks for Qwen3.6-35B specifically through SwarmClaw's routing layer

2. **Added abstraction layer** — Introduces a separate service (port 3456) between OpenClaw and the LLM. This adds:
   - Network latency between OpenClaw → SwarmClaw → LLM
   - An additional service to maintain, update, and monitor
   - A dependency on SwarmClaw's protocol (v4) which may change

3. **No per-agent security isolation** — Single process, single trust boundary. Our per-agent `AGENTS.md` approach provides better isolation.

4. **Requires Node.js 22.6+** — Modern Node.js requirement, but we're already using it

5. **No GitHub stars / community metrics provided** — Appears to be a smaller community project

6. **Desktop-first design** — Electron app + Next.js web UI. We only need the CLI/server, not the GUI.

7. **Docker requires root for certain operations** — The setup requires `git/python3/make/g++` for building better-sqlite3

8. **No evidence of Telegram bot integration as a first-class feature** — SwarmClaw has connectors but no mention of Telegram bot as a primary interface (unlike the `multi-agent-or` project which explicitly supports Telegram inline buttons)

---

## 9. Verdict

### Should We Use SwarmClaw?

**No — not as a replacement for our architecture. But worth studying.**

### Reasons to Skip

1. **Adds unnecessary abstraction** — OpenClaw's `sessions_spawn` already handles hierarchical delegation natively. SwarmClaw would sit between OpenClaw and our LLM, adding latency and complexity.

2. **Different trust model** — SwarmClaw runs as a single process. Our per-agent approach provides better security isolation.

3. **Configuration overhead** — We'd need to run and maintain a separate Node.js server on top of our OpenClaw gateway.

4. **No Telegram-first design** — Built as a web/desktop dashboard first, with connectors bolted on. Our use case is Telegram-first.

5. **Small community** — Riskier long-term than the bigger frameworks (crewAI, LangGraph).

### Reasons to Study It

1. **Direct OpenClaw skill integration** — Shows how the community already solved the OpenClaw ↔ multi-agent bridge
2. **Memory system** — Its SQLite-backed, compaction-aware memory model is worth studying
3. **Connector architecture** — Telegram/Discord integration patterns it implements
4. **Protocol v4** — Its protocol for gateway communication may inform how we design agent-to-agent communication

### Recommendation
**Skip SwarmClaw for our architecture, but incorporate insights:**
- Use its memory model concepts (SQLite-backed, compacted transcripts)
- Adopt its connector patterns for Telegram integration (if we ever add web UI)
- Study the OpenClaw skill integration for API patterns

**Our architecture (OpenClaw + sessions_spawn + local Qwen3.6) remains simpler and more secure.**

---

## Appendix: Key Links

- **GitHub**: https://github.com/swarmclawai/swarmclaw
- **Docs**: https://swarmclaw.ai/docs
- **npm**: https://www.npmjs.com/package/@swarmclawai/swarmclaw
- **Discord**: https://discord.gg/sbEavS8cPV
- **ClawHub listing**: https://clawhub.ai/waydelyle/swarmclaw
- **License**: MIT
- **Latest version**: v1.9.40
- **Last commit**: June 30, 2026
