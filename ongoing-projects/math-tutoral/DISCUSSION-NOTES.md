# Math Tutoral — Discussion & Decisions

**Recorded**: 2026-11-25  
**Based on**: Conversation between Lam (Alexlammm) and Communication centre (AIamab_bot)

---

## 1. Initial Requirements (Lam's Decisions)

### Platform
- **Discord only** — all communication through Discord with different channels

### Tutoring Style
- Both direct help AND Socratic help, but **limited**
- **Lam (teacher) does most of the actual teaching**
- AI serves as assistant between classes

### Scale
- 1-on-1 or small group preferred

### Priorities (in order)
1. **Fast problem-solving**
2. **Recording interactions**
3. **Reports** (if available)

---

## 2. System Design Decisions

### Discord Channel Structure

```
📂 Math Tutoral Server
 ├── 📢 announcements       — Class schedule, updates
 ├── 📝 general             — Teacher-student chat, logistics
 ├── 🔧 tools               — AI helper commands
 ├── 📊 results             — AI solved problems, logs
 └── [voice channels]       — Live tutoring sessions
```

| Channel        | Purpose                                                          | AI Role                                |
| -------------- | ---------------------------------------------------------------- | -------------------------------------- |
| #announcements | Teacher posts schedule, reminders                                | Automated reminders only               |
| #general       | Class logistics, announcements                                   | Read-only AI (no problem solving here) |
| #tools         | The tutoring channel — where you and students post math problems | AI solves step-by-step, shows work     |
| #results       | Auto-posts: solutions, practice problems, summaries              | Auto-posts from #tools                 |
| Voice channels | Live tutoring (your actual teaching)                             | Not used by AI — just your voice       |

### How It Works
1. **Student posts a problem** in `#tools` (text, image of handwritten work, or LaTeX)
2. **AI responds in `#tools`** with:
   - Step-by-step solution (formatted, readable)
   - Key concepts used
   - Optional: a similar practice problem
3. **Lam reviews, jumps into voice, or adds human corrections**
4. `#results` auto-gets a summary: "Problem solved, topic: [algebra], difficulty: [medium], student: [X]"

### Logging & Reports
- **Session log**: Every solved problem → saved with timestamp, problem, solution, topic
- **Per-student progress**: Topics covered, recurring mistakes, improvement trend
- **Weekly summary**: "This week: 12 problems, mostly calculus, student X improving on derivatives"

### Technical Setup
- **Discord bot** on Tutoral VM (port 18791)
- **Custom agent**: `tutor-bot` with math-focused system prompt
- **Storage**: Discord messages as primary log, optionally structured notes
- **Feature**: `/solve` slash command, or just respond to math in `#tools`

---

## 3. Decision Points (Q&A with Lam)

### Q1: Problem Input Format
**Decision**: Screenshots are the most probable input format.  
**Requirement**: Discord must record time, which student, which question/problem asked.  
**AI role**: Works between classes when Lam is not available.

### Q2: Diagram Generation
**Decision**: Diagrams are **a must** — must be generated locally on the device.  
**Approach**: Python (matplotlib / plotly) on the VM — deterministic, fast, reliable, no model involved.  
**Architecture**: Model outputs problem parameters → Python script generates the diagram/image.

### Q3: Model Verification
**Question**: Is Qwen3.6-35B-A3B-4bit text-only, or can it handle vision?  
**Result**: **It IS a vision model** — confirmed through direct testing.  
- Sent a 10x10 white PNG to the model via vLLM API
- Model correctly replied: "The image is white." with full reasoning chain
- HuggingFace confirms it's `Qwen3_5MoeForConditionalGeneration` (MoE) with vision encoder config
- **No external API needed** — everything stays local

### Q4: Online References
**Key findings from comparison with existing projects:**

| Project | Approach | What We'd Do Differently |
|---------|----------|------------------------|
| Khanmigo (Khan Academy) | GPT-4 vision + API calls | Local model, no API cost |
| Photomath (McAfee) | OCR pipeline + solver | Model sees images directly, no separate OCR step |
| MathGPT (Poe) | Cloud API + Discord bot | Fully local, class structure, session logging |
| MathPad | `/solve`, `/tutor`, `/ocr` commands | Single command: model handles image→text→solve internally |

**Key insight**: No existing project combines all of these: local model + Discord bot + class structure + session logging + voice tutoring + diagrams.

### Q5: Channel Classification
**Decision**: Separate by topic (Option C), but keep AI global.  
**Topics identified**: algebra, geometry, calculus, statistics, probability, kinematics, 3D geometry.  
**Note**: Full channel classification deferred until **HKDSE syllabus research** is complete.

### Q6: HKDSE Syllabus
**Decision**: Research HKDSE topics in depth first, then finalize channel classification.  
**Scope**: Covers Core Part (Foundation + Non-Foundation) and Extended Part (M1 + M2).  
**Output**: Full syllabus document saved as `HKDSE-SYLLABUS.md` in the project folder.

---

## 4. Architecture Summary

```
Student posts screenshot → #tools
        │
        ▼
  Model sees image (Qwen3.6 vision)
        │
        ▼
  Problem parsed to text (internal to model)
        │
        ├──→ Solves step-by-step  →  posts in #tools
        │
        ├──→ If geometry/graph needed  →  Python script (matplotlib) → image → posts in #results
        │
        └──→ Session log entry  →  saved (timestamp, topic, student, problem, solution)
```

### What This Would Include

**1. Communication Layer**
- Discord bot: Text channels for Q&A, voice chat for live lessons
- Channel structure: Separate channels per class, per student, or per topic
- Announcements: Class schedule, homework, reminders

**2. Math Problem Solving (AI Core)**
- Step-by-step solutions: Input a problem → get structured solution with reasoning
- LaTeX rendering: Formatted math display (Discord supports basic LaTeX)
- Diagram generation: Geometric figures, graphs, charts (SVG or image output)
- Error detection: Student shows work → AI finds mistakes and guides correction

**3. Interactive Tutoring Features**
- Direct help + Socratic mode (limited)
- Practice mode: Generate similar problems with increasing difficulty
- Homework checker: Verify answers and explain
- Progress tracking: Record topics, mistakes, improvement

**4. Student Management**
- Session logs: Every interaction archived (searchable, for review with parents)
- Student profiles: Current level, weak topics, preferred learning style
- Parent report: Optional summary of what was covered in a session

**5. Classroom Organization**
- Class channels: Per class (e.g., #algebra-101, #geometry-basics)
- Office hours: Voice channel for drop-in questions
- Resource library: Pinned messages with notes, formulas, past lessons
- Schedule bot: Reminders for upcoming classes

---

## 5. Technical Infrastructure

### Host Machine (Mac mini)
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

### Current State (updated 2026-12-04)
- ✅ Running OrbStack Ubuntu arm64 VM
- ✅ OpenClaw gateway on port 18791 (bind: lan), systemd service `openclaw-gateway.service`
- ✅ vLLM model accessible at 192.168.139.3:8000
- ✅ SSH access confirmed (Mac → VM; VM cannot SSH back to Mac — isolation by design)
- ✅ Qwen3.6-35B-A3B-4bit confirmed as vision model (tested)
- ✅ Diagrams approach confirmed (Python/matplotlib)
- ✅ HKDSE syllabus research completed (see `HKDSE-SYLLABUS.md`)
- ✅ Discord bot "Tutorial bot#0107" (app 1577599369539100685) on Tutoral VM
- ✅ LoggerBot deployed on VM — Node.js 24/7 process, logs voice join/leave/move events to `~/.openclaw/workspace/math-tutoral-logger/logs/voice-activity.log` (append-only)
- ✅ VM agent configured (2026-12-04): identity files (IDENTITY.md/SOUL.md/AGENTS.md), `users-map.md`, tool allowlist (read/ls/exec/process/write/edit/apply_patch/message), both Discord accounts marked owner (`commands.ownerAllowFrom`)
- ✅ Scope decision: passive logging + on-demand class organizing (Option B); tutoring/problem-solving features deferred
- ❌ No Telegram bot on Tutoral VM (Discord only, per Lam's preference)
- ❌ Summary script + cron removed 2026-12-04 (not the main job; on-demand Q&A instead)

---

## 6. Next Steps (Action Items)

### Completed ✅
- [x] Initial requirements discussion with Lam
- [x] Proposed system architecture (Discord channels, AI workflow)
- [x] Grill session with 5 hard questions
- [x] Verified Qwen3.6-35B-A3B-4bit is a vision model (tested)
- [x] Research online (Khanmigo, Photomath, MathGPT, MathPad)
- [x] Confirmed diagrams approach (Python/matplotlib)
- [x] HKDSE syllabus research completed
- [x] Discord bot set up on Tutoral VM (configured, enabled)
- [x] LoggerBot deployed on VM (voice activity logging, 24/7)
- [x] VM agent configured (identity, AGENTS.md, users-map, tool allowlist, owner marking)
- [x] Gateway restarted on VM with new config (2026-12-04)

### Pending ⏳
- [ ] Test VM agent: send message from alexlam233 / aiam0308, verify senderIsOwner + identity compliance
- [ ] Finalize channel classification (from HKDSE syllabus research) — deferred with tutoring features
- [ ] Tutoring features (problem solving, diagrams, progress tracking) — deferred (Option B: passive logging first)
- [ ] Optional: fix VM systemd drain timeout (TimeoutStopSec=90) flagged by gateway status

---

## 7. Key Reference Points

### Why This Setup Is Unique
- **Offline/local** (runs on your Mac mini) — no external API costs
- **Screenshot + vision model** (Qwen3.6-35B handles both seeing and solving)
- **Discord bot with class/channel structure** (not just a generic bot)
- **Session logging + progress reports** (added feature, not standard)
- **Voice tutoring** (Discord voice channels, handled by Lam)
- **Diagrams via deterministic Python tools** (not the model — reliable, fast)

### What Existing Projects Don't Do
- Khanmigo costs per-student API fees (cloud-based)
- Photomath uses separate OCR + solver pipeline
- MathGPT/Mathepad are cloud bots without class structure
- No one combines: local model + Discord + class structure + session logging + voice + diagrams

### Model Notes
- `Qwen3.6-35B-A3B-4bit` is a MoE (Mixture of Experts) model
- 35B total parameters, 3B active — fast inference
- 4-bit quantized = ~2.5GB VRAM, slower than unquantized but functional
- Full vision support — no external API needed for image processing
- Available models on vLLM server (192.168.139.3:8000):
  - Qwen3.6-35B-A3B-4bit (MoE, vision ✅, 262K tokens)
  - Qwen3.8-27B-4bit (text, unknown vision, 262K tokens)
  - QwQ-32B-8bit (reasoning, unknown vision, 131K tokens)
  - gpt-oss-20b-MLX-8bit (—, unknown, 262K tokens)
  - Qwen3-Coder-Next-4bit (coder, unknown vision, 262K tokens)
  - Inkling-2-Mini-oQ4e-mtp (—, unknown, 1M tokens)
  - Muse-Glimmer-30B-OptiQ-4bit (—, unknown, 262K tokens)
  - Ornith-1.5-35B-A3B-* variants (—, unknown, 262K tokens)
