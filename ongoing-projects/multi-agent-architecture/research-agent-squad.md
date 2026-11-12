# Research: Agent Squad (`2FastLabs/agent-squad`) Deep-Dive

Date: 2026-11-12

Reference: https://github.com/2FastLabs/agent-squad
Docs: https://2fastlabs.github.io/agent-squad/
Formerly: `aws-labs/multi-agent-orchestrator` → renamed, migrated to `2fastlabs` org

---

## 1. Resources Needed

### Hardware Requirements (Python / TypeScript)
- **Python**: Python 3.11+
- **TypeScript**: Node.js (standard)
- **Swift**: iOS 16+ / macOS 14+ (on-device runtime — no server needed)
- **No GPU required** — it's an orchestration library, not an LLM runner
- **Memory/Disk**: Very lightweight. Library packages are small (npm: `agent-squad`, PyPI: `agent-squad`). No persistent storage required.

### LLM Provider Requirements
- **Does NOT require Claude or any specific provider.**
- **Python/TypeScript classifiers (can use local models):**
  - Bedrock, Anthropic, OpenAI — configurable per agent
  - Any OpenAI-compatible API → **our vLLM endpoint on Alice can work**
  - Lex, Lambda — also supported
- **JevClassifier (cloud ONLY — NOT localizable):**
  - Uses TypeSafe AI's System One model — hosted API only
  - Requires `TYPESAFE_API_KEY` — no local fallback option
  - **Critical for our use case: the JevClassifier requires a cloud API**
- **Swift runtime (on-device):**
  - `ChatCompletionsClient` with `gpt-4o-mini` shown in examples
  - Can point at any OpenAI-compatible endpoint (including local vLLM)

### Minimum Viable Spec for Local Setup (using built-in classifiers, NOT JevClassifier)
| Resource | Minimum | Recommended |
|---|---|---|
| RAM | ~512 MB (library only) | 1-2 GB |
| CPU | 1 core | 2 cores |
| Disk | < 50 MB (library) | 100 MB |
| GPU | Not required | Not required |

---

## 2. Setup Difficulty

### Installation (Python)
```bash
pip install "agent-squad[aws]"  # or [anthropic], [openai], [all]
```

### Installation (TypeScript)
```bash
npm install agent-squad
```

### Installation (Swift)
```swift
// Package.swift
dependencies: [
  .package(url: "https://github.com/2FastLabs/agent-squad", branch: "main")
]
```

### Configuration Required
- Define agents with name, description, and model provider
- Route requests via `orchestrator.routeRequest()`
- That's it — the framework handles the rest

### Verdict on Setup Difficulty
**Very easy** for the library itself. The complexity is only in defining agents and their descriptions. For a local-model setup:
1. Install library (one command)
2. Point agents to your local LLM endpoint (vLLM)
3. Define agent descriptions
4. Route requests

**Not "plug-and-play"** for our exact use case (no Telegram integration, no OpenClaw `sessions_spawn`), but the core library is extremely simple to use.

---

## 3. Maintenance Status

### Active Development
- **Last activity**: Issues from July 2026 (#382), September 2026 (#376)
- **Maintainers**: Corneliu Croitoru, Anthony Bernabeu (small team)
- **Project history**: `aws-labs/multi-agent-orchestrator` → renamed/migrated to `2fastlabs/agent-squad`
- **Migration reason**: Appears to be a project acquisition or rebrand (from AWS Labs to independent 2FastLabs)
- **Three independent runtimes**: Python, TypeScript, Swift — feature parity maintained
- **Active examples**: 15+ runnable demo apps (Streamlit, chat demos, ecommerce, etc.)
- **Podcast appearances**: Yes (shows active community)

### Risk Assessment
- **Moderate risk** — Small team (2 named maintainers), but active development through mid-2026
- **Migration from AWS Labs** suggests commercial rebranding, not abandonment
- **Three runtimes maintained simultaneously** indicates genuine investment
- **MIT License** — can fork/modify freely

---

## 4. Architecture & Design

### Three Built-in Agent Types

| Agent Type | Purpose | How It Works |
|---|---|---|
| **LLMAgent** (Bedrock/Anthropic/OpenAI) | Standard agent with tool access | Calls LLM, processes tool results, returns to orchestrator |
| **SupervisorAgent** | Parallel sub-agent coordination | Runs agents in parallel, aggregates results, maintains shared context |
| **GroundedAgent** | Anti-hallucination pattern | Two LLMs: gatherer (sees tools/results) + presenter (speaks to user, no tools) |

### JevClassifier — Intent Classification
- Uses TypeSafe AI's System One decision model
- Sends registered agents as **choice question options** (NOT a free-text generation)
- Returns a **typed decision** (winning agent label + calibrated confidence) — **no text parsing needed**
- Low latency, low cost: **input tokens only** (output tokens free ~0.01 USD per 1M tokens)
- Routes follow-up queries ("yes, go ahead") back to the right agent using conversation history
- Built-in **unknown option** — out-of-scope requests return `selectedAgent: null`
- Automatic retries with exponential backoff on 429/5xx errors

### Pattern Comparison to Our Plan

| Aspect | Our Plan | Agent Squad | Match? |
|---|---|---|---|
| Routing | LLM-based (35B decides) | JevClassifier (decision model, ~$0.01/routing) | ⚠️ Different mechanism |
| OR | JevClassifier NOT localizable | Built-in Bedrock/Anthropic/OpenAI classifiers → **can use local models** | ✅ |
| Aggregation | Orchestrator collects | SupervisorAgent aggregates parallel results | ✅ Same pattern |
| Error handling | Manual retry | JevClassifier retries with backoff | ⚠️ They handle it |
| Context management | Custom | Built-in conversation history across agents | ✅ They have this |

### Key Architectural Insight
The **SupervisorAgent** implements the "leader + parallel specialists" pattern exactly as we're designing:
```
User input → Classifier routes to SupervisorAgent
SupervisorAgent fans out to parallel specialists (agents-as-tools)
SupervisorAgent aggregates results → returns to user
```

This is essentially a "hierarchical coordinator-workers" pattern where the SupervisorAgent itself can be registered in a Classifier to build "teams of teams."

---

## 5. OpenClaw Compatibility

- **No direct OpenClaw skill or integration** (unlike SwarmClaw)
- **Does not use `sessions_spawn`** — it's a library that you import into your code
- **Cannot be used as an OpenClaw agent** directly — it's a Python/TypeScript library
- **Could potentially wrap OpenClaw API calls** within agents, but no built-in support
- **Workaround**: Could define an "OpenClawAgent" that calls our Telegram bot via OpenClaw API — but this adds complexity

### Verdict
Not designed for OpenClaw. Would require custom adapter code. However, the **SupervisorAgent** and **GroundedAgent** patterns are architecturally interesting and could inform our agent designs even if we don't use the library.

---

## 6. Memory Model

- **Per-session JSON file storage** (TypeScript)
- **SQLite-backed chat storage** (Python) — persists across restarts
- **SwiftData or JSON-file persistence** (Swift) — on-device local storage
- **Conversation history** maintained across agents — if user says "yes, go ahead," it routes back to the correct agent
- **OTLP tracing** (Swift) — Langfuse, LangSmith, Datadadog
- **Per-session unique identifiers** (userId, sessionId)

### Durability
- SQLite (Python) and JSON files (TypeScript) persist across restarts
- No cloud dependencies for memory (unlike JevClassifier)

---

## 7. Security / Trust Model

- No explicit sandboxing or per-agent isolation (it's a library, not a service)
- Trust boundaries are defined by how you configure agents and their access to tools/APIs
- JevClassifier: sends all conversation history + user input to TypeSafe's servers — **data leaves your machine**
- No per-agent permission model (agents trust what you give them)
- **Not designed as a trust system** — it's an orchestration library

---

## 8. Known Limitations — JevClassifier (Cloud-Only Routing)

These are the most critical limitations for our self-hosted local-model setup:

1. **Hosted API only** — Jev is not open-weight, runs on TypeSafe's servers. Every classification sends conversation history and user input to TypeSafe. ⚠️ **Major blocker for local-only setup**

2. **API key required** — `TYPESAFE_API_KEY` is mandatory for JevClassifier. No local fallback.

3. **At most 254 agents** — Jev choice question accepts at most 255 options (one reserved for "unknown").

4. **Context length** — 64k tokens per request, state + longest question to 32k tokens.

5. **Text only, English first** — images/audio/video not supported. CJK scripts handled less accurately.

6. **Adversarial input** — user input becomes part of the Jev state; Jev does not treat state as hostile. Crafted messages can steer routing.

7. **Weak at numbers, dates, multi-hop reasoning** — routing rules depending on arithmetic/date comparison should be evaluated in code, not described in agent descriptions.

### Limitations — Local-Classifiers (Bedrock/Anthropic/OpenAI)
- Slower than Jev (full LLM call per routing decision, not just a tiny decision model)
- More expensive (full LLM tokens, not just input tokens for routing)
- **But works with local models** — our vLLM on Alice can serve as any OpenAI-compatible endpoint

---

## 9. Verdict

### Should We Use Agent Squad?

**No — not as our orchestration framework. But borrow its patterns.**

### Reasons to Skip

1. **JevClassifier is cloud-only** — requires `TYPESAFE_API_KEY`, sends all data to TypeSafe. Directly conflicts with our local-only, self-hosted requirement.

2. **No OpenClaw integration** — it's a library, not an OpenClaw skill. No `sessions_spawn` equivalent.

3. **No Telegram integration** — no chat interface at all. You'd build the Telegram bot yourself.

4. **Migration risk** — migrated from AWS Labs to 2FastLabs; small team; unclear long-term viability.

### Reasons to Study It

1. **SupervisorAgent pattern** — "agents-as-tools" parallel execution with shared context. This is exactly the pattern we're designing. Studying their implementation could save us design time.

2. **GroundedAgent (anti-hallucination)** — Two-LLM pattern (gatherer + presenter) where the presenter can only speak from curated tool output. Could prevent hallucination errors in our coding agents.

3. **Built-in classifiers work with local models** — Bedrock/Anthropic/OpenAI classifiers can point at any OpenAI-compatible endpoint (our vLLM). The JevClassifier is the cloud-only part.

4. **Conversation history across agents** — follow-up routing ("yes, go ahead") is a pattern we should consider.

5. **Swift on-device runtime** — their Swift implementation runs entirely on Apple Silicon devices. Could inform a future mobile integration.

6. **Three runtimes (Python, TypeScript, Swift)** with feature parity — shows serious engineering.

### Recommendation
**Skip Agent Squad for implementation, but study these patterns:**
- SupervisorAgent's parallel sub-agent execution (agents-as-tools pattern)
- GroundedAgent's anti-hallucination two-LLM design
- Built-in routing (non-Jev) classifiers that work with local OpenAI-compatible endpoints
- Conversation history management across agents

**Our architecture (OpenClaw + sessions_spawn + Qwen3.6-35B) remains the right choice.** But we should incorporate the SupervisorAgent parallel execution pattern and GroundedAgent anti-hallucination design into our custom agent specifications.

---

## Appendix: Key Links

- **GitHub**: https://github.com/2FastLabs/agent-squad
- **Docs**: https://2fastlabs.github.io/agent-squad/
- **npm**: https://www.npmjs.com/package/agent-squad
- **PyPI**: https://pypi.org/project/agent-squad/
- **Swift README**: https://github.com/2FastLabs/agent-squad/blob/main/swift/README.md
- **Jev Classifier docs**: https://2fastlabs.github.io/agent-squad/classifiers/built-in/jev-classifier
- **Maintainers**: Corneliu Croitoru, Anthony Bernabeu (LinkedIn)
- **License**: MIT (inferred from library distribution)
- **Former name**: `aws-labs/multi-agent-orchestrator`
- **Active issues sample**: #382 (Jul 2026), #376 (Sep 2026)
- **Jev pricing**: ~0.01 USD per 1M input tokens (output tokens free)
- **Jev API limits**: 250,000 tokens/second, 1,200 requests/minute
