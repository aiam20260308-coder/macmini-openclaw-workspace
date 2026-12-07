# Math Tutoral — Requirements Draft

**Created**: 2026-11-25
**Status**: Phase 1 deployed — LoggerBot + VM agent configured (2026-12-04); tutoring features deferred
**VM**: Tutoral (OrbStack, 192.168.139.106, port 18791)

---

## What the System Could Include

### 1. Communication Layer
- **Discord bot**: Text channels for Q&A, voice chat for live lessons
- **Telegram bot**: Backup / mobile-friendly access
- **Channel structure**: Separate channels per class, per student, or per topic
- **Announcements**: Class schedule, homework, reminders

### 2. Math Problem Solving (AI Core)
- **Step-by-step solutions**: Input a problem → get structured solution with reasoning
- **LaTeX rendering**: Formatted math display (Discord supports basic LaTeX via some integrations)
- **Diagram generation**: Geometric figures, graphs, charts (SVG or image output)
- **Error detection**: Student shows work → AI finds mistakes and guides correction

### 3. Interactive Tutoring Features
- **Socratic mode**: AI asks guiding questions instead of giving direct answers
- **Practice mode**: Generate similar problems with increasing difficulty
- **Homework checker**: Student submits answer → AI verifies and explains
- **Progress tracking**: Record which topics a student has covered, mistakes, improvement

### 4. Student Management
- **Session logs**: Every interaction archived (searchable, for review with parents)
- **Student profiles**: Current level, weak topics, preferred learning style
- **Parent report**: Optional summary of what was covered in a session

### 5. Classroom Organization
- **Class channels**: Per class (e.g., #algebra-101, #geometry-basics)
- **Office hours**: Voice channel for drop-in questions
- **Resource library**: Pinned messages with notes, formulas, past lessons
- **Schedule bot**: Reminders for upcoming classes

### 6. Technical Infrastructure
- **Tutoral VM**: Dedicated OpenClaw instance (already running, port 18791)
- **vLLM model**: Qwen3.6-35B-A3B-4bit (same as host, shared via OMLX at 192.168.139.3)
- **Discord bot**: Needs token, permissions, configured with appropriate roles
- **Optional**: Web dashboard for parents/students (lightweight Node app)

---

## Model Discovery (2026-11-25 19:29)

### CONFIRMED: Qwen3.6-35B-A3B-4bit IS a Vision Model

**Test results (19:32):**
- Sent a 10x10 white PNG image to the model via vLLM API
- Model correctly replied: "The image is white." with reasoning chain
- **The model accepts `image_url` in the API payload and processes it**
- HuggingFace confirms it's `Qwen3_5MoeForConditionalGeneration` (MoE) with vision encoder config
- **NOT a text-only model — vision support is built in**

### Available models on the vLLM server (at 192.168.139.3:8000):

| Model | Type | Vision? | Max Tokens |
|-------|------|---------|------------|
| Qwen3.6-35B-A3B-4bit | MoE (35B, 3B active) | ✅ **Yes** | 262,144 |
| Qwen3.8-27B-4bit | Text | ❓ Unknown | 262,144 |
| QwQ-32B-8bit | Reasoning model | ❓ Unknown | 131,072 |
| gpt-oss-20b-MLX-8bit | — | ❓ Unknown | 131,072 |
| Qwen3-Coder-Next-4bit | Coder | ❓ Unknown | 262,144 |
| Inkling-2-Mini-oQ4e-mtp | — | ❓ Unknown | 1,048,576 |
| Muse-Glimmer-30B-OptiQ-4bit | — | ❓ Unknown | 131,072 |
| Ornith-1.5-35B-A3B-* variants | — | ❓ Unknown | 262,144 |

### Implications for Tutoral:
- **No external API needed** for screenshot parsing — the local model handles it
- Students upload screenshots → model sees them → solves → diagrams output
- **All local, all free** (after initial model download)
- 4-bit quantized means ~2.5GB VRAM, slower than unquantized but functional

---

## OpenClaw Setup Details (Discussed 2026-11-25)

### Host Configuration
- **Model**: `Qwen3.6-35B-A3B-4bit` (local vLLM, vision-enabled)
- **vLLM API**: `http://192.168.139.3:8000/v1`
- **Vision support verified**: model accepts `image_url` in API payload, correctly processes images
- **4-bit quantized** (~2.5GB VRAM) — all local, no external API needed
- **Two Discord bots** already connected to the host machine

### Tutoral VM (192.168.139.106)
- OrbStack Ubuntu arm64 VM
- OpenClaw gateway running on port **18791** (bind: lan)
- vLLM model accessible at `192.168.139.3:8000` (shared via OMLX)
- SSH access confirmed (port 22)

### Current State
- ✅ Running OrbStack Ubuntu arm64 VM
- ✅ OpenClaw gateway on port 18791 (bind: lan)
- ✅ vLLM model accessible at 192.168.139.3:8000
- ✅ SSH access confirmed
- ✅ Discord bot configured and enabled on Tutoral VM
- ❌ No Telegram bot on Tutoral VM (Discord only, per Lam's preference)
- ❌ No custom agents (only default `main`)
- ❌ No plugins enabled beyond anthropic/codex (session catalog disabled)
- ❌ Browser connection to user's Chrome profile blocked (permission issue, unresolved)
