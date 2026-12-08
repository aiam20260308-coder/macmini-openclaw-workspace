# Phase 2 — Student Records & Lesson Tracking

**Status:** Approved by Lam 2026-12-08 — **built and deployed on Tutorial VM 2026-12-08** (steps 1–6 done; step 7 = first real lesson)
**Scale target:** ~10 students now; design must scale to 50+ students, 3 subjects, years of history
**Subjects:** CORE (DSE Math) + M1/M2 (students choose **either M1 or M2, not both** — per HKDSE-SYLLABUS.md). M1 = "Calculus and Statistics", M2 = "Algebra and Calculus".
**Storage host:** Tutorial VM (192.168.139.106), private data directory

---

## Design decisions

### 1. Storage: SQLite on the VM (not markdown, not a server DB)

- Single file, WAL mode, zero server overhead — right-sized for a VM running one agent.
- 10 students × ~3 lessons/week × 3 subjects × 6 years ≈ well under 100k rows. SQLite handles this with ease; the "scale" concern is schema design, not engine capacity.
- Git-backed for history/backup (same pattern as workspace), but the DB file itself is binary — back up via scheduled snapshot (see §5), git only tracks schema + materials.
- **Escape hatch:** if the estate ever outgrows it (multi-teacher, web dashboard, hundreds of students), migrate to Postgres on a VM. The schema below is portable; no logic is locked to SQLite.

### 2. Data model (schema v1)

```sql
-- Subjects: DSE_MATH now; M1, M2, future subjects added as rows
CREATE TABLE subjects (
  id INTEGER PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,        -- 'DSE_MATH', 'M1', 'M2'
  name TEXT NOT NULL,
  syllabus_ref TEXT                 -- pointer to syllabus doc section
);

-- Syllabus topics: canonical tree, keyed per subject
-- (seeded from HKDSE-SYLLABUS.md; M1/M2 topics added when teaching starts)
CREATE TABLE topics (
  id INTEGER PRIMARY KEY,
  subject_id INTEGER NOT NULL REFERENCES subjects(id),
  code TEXT NOT NULL,               -- e.g. 'NA-QUADRATIC'
  name TEXT NOT NULL,
  parent_id INTEGER REFERENCES topics(id),  -- hierarchy: unit > topic > subtopic
  section TEXT,                     -- 'Foundation' / 'Non-Foundation' / 'M2'
  priority TEXT                     -- 'Very High' / 'High' / 'Medium'
);

-- Students
CREATE TABLE students (
  id INTEGER PRIMARY KEY,
  display_name TEXT NOT NULL,
  discord_user_id TEXT UNIQUE,      -- links to Discord identity for channel scoping
  level TEXT,                       -- 'S4', 'S5', 'S6'
  learning_style TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',  -- pending | active | withdrawn
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Lessons (one row per session)
CREATE TABLE lessons (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  subject_id INTEGER NOT NULL REFERENCES subjects(id),
  occurred_at TEXT NOT NULL,        -- lesson date/time
  topics_covered TEXT NOT NULL,     -- JSON array of topic ids
  summary TEXT,                     -- what happened, plain language
  homework TEXT,                    -- assigned homework description
  materials_path TEXT               -- pointer into materials/ folder
);

-- Mistake log: the core of "learning and growing"
-- One row per observed mistake — the bot appends during/after lessons
CREATE TABLE mistakes (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  topic_id INTEGER NOT NULL REFERENCES topics(id),
  lesson_id INTEGER REFERENCES lessons(id),
  occurred_at TEXT NOT NULL,
  description TEXT NOT NULL,        -- what the mistake was
  pattern TEXT,                     -- recurring-pattern tag (nullable; set when 2+ similar)
  severity TEXT,                    -- 'slip' / 'conceptual' / 'misconception'
  resolved INTEGER NOT NULL DEFAULT 0,
  resolved_at TEXT
);

-- Progress snapshots: per topic per student, updated as evidence accrues
CREATE TABLE progress (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  topic_id INTEGER NOT NULL REFERENCES topics(id),
  mastery REAL NOT NULL,            -- 0.0–1.0
  evidence_count INTEGER NOT NULL DEFAULT 0,
  last_assessed_at TEXT NOT NULL,
  UNIQUE(student_id, topic_id)
);

-- Indexes for the queries the bot actually runs
CREATE INDEX idx_lessons_student ON lessons(student_id, occurred_at DESC);
CREATE INDEX idx_mistakes_student_topic ON mistakes(student_id, topic_id);
CREATE INDEX idx_mistakes_open ON mistakes(student_id, resolved) WHERE resolved = 0;
```

### 3. Why this shape scales

- **Mistakes are the growth engine.** Every mistake is a row with topic + pattern tag. The bot can later run: "which patterns does this student repeat?" and "which topics have the most unresolved mistakes across the class?" — class-wide analytics come free from the same table.
- **Progress is evidence-based, not vibes.** `mastery` updates only when `evidence_count` grows (correct answers on assessed attempts). No silent drift.
- **Subject dimension from day one** — M1/M2 are just rows in `subjects`; topics hang off them. No schema change when M1/M2 starts.
- **Topic hierarchy** matches the syllabus tree (unit → topic → subtopic), so coverage reports map 1:1 to the syllabus document.

### 4. Materials layer (folders, not DB)

```
data/materials/<student-slug>/<subject>/<topic>/
  notes.md            -- lesson notes
  practice.md         -- generated practice sheets
  figures/            -- manim-rendered diagrams (from manim-videos pipeline)
```

- Markdown = bot-searchable natively; PDFs for printouts.
- `lessons.materials_path` points here; DB stays light, documents stay browsable.

### 5. Governance & privacy

- **Location:** Tutorial VM, `~/tutoral-data/` (private dir, NOT in any public repo). DB file + materials.
- **Backup:** daily snapshot of `~/tutoral-data/` to the mini over Tailscale (same transport as the estate), retained 7 daily + 4 weekly. Student data never leaves your infrastructure.
- **Access:** bot reads/writes its own data dir; you have full access; **no student's records are exposed to other students** — Discord channel scoping per student (users-map.md already maps identities).
- **Retention:** records kept indefinitely (small data); deletion on request (student leaves) — log the deletion, keep an anonymized aggregate if ever needed for analytics.
- **Minors:** student records may involve minors — treat as sensitive personal data; no third-party services, no analytics exports without your approval.

### 6. Build order (Phase 2)

1. Create `~/tutoral-data/` on Tutorial VM; init SQLite schema (v1 above) + seed subjects/topics from HKDSE-SYLLABUS.md.
2. Bot tooling: read/write helpers the agent uses around lessons (log lesson, append mistake, update progress, query student history).
3. Backup job: daily snapshot to mini via Tailscale; verify restore once.
4. Wire into agent workflow: AGENTS.md rule — bot logs every lesson end (topics, summary, mistakes, homework) before closing the session.
5. First real lesson → validate the loop → adjust schema if reality disagrees.

### 7. Decisions (answered by Lam 2026-12-08)

- [x] **M1/M2:** start alongside Core — depends on which students join. Schema handles it (subjects are rows); seed M1/M2 topics when the first M1/M2 student enrolls. **Note:** DSE students choose either M1 or M2, not both — a student takes Core + at most one module.
- [x] **Subject codes:** `CORE`, `M1`, `M2` with display names ("DSE Mathematics (Core)", "M1: Calculus and Statistics", "M2: Algebra and Calculus").
- [x] **Channel structure:** NO per-student channels (too many for ~10 students). Instead: **one channel per subject** (CORE, M1, M2 as they start) + a **#registration channel** for intake + **DMs for private per-student queries**. Records live in the DB; the bot answers privately. Cross-student visibility: none.
- [x] **Parent reports:** out of scope. Students are mostly adults; Lam reports to students directly.

### 7b. Security model (no passwords anywhere)

Five layers, none depending on the LLM "remembering to be careful":
1. **Envelope identity** — gateway injects the verified sender Discord ID; the model never sees or sets it.
2. **Scoped retrieval tool** — `get_my_records` keyed to the envelope sender ID; **no parameter for another student's ID exists**. Materials retrieval goes through the same path. Prompt injection hits a wall: the tool has no cross-student capability.
3. **DM allowlist** — bot only talks to approved IDs (owner + enrolled students). Agent adds IDs only through the approved-enrollment path.
4. **Approval gate** — registration creates `status=pending` rows; Lam approves → `status=active` + allowlist entry + welcome DM. Agent is clerk, not admissions officer.
5. **Write rules** — lesson logging from Lam's sessions or verified student context; destructive ops (delete, edit history) require Lam.

Discord identity = authentication; allowlist = admission; DB scoping = authorization; LLM = reasoning only.

### 7c. Registration flow (revised 2026-12-08 — approval-first, then info collection, split languages)

1. Student posts "I want to register" in #registration (public signal only, no personal info).
2. Agent does TWO things immediately: (a) replies in-channel "I will DM you and continue the process after I have the approval"; (b) DMs Lam's teacher account (`discord:170727204500668416`) with ONLY the student's Discord username + ID, asking "approve?".
3. Lam approves.
4. **ONLY AFTER approval** (approved action), agent then: (i) adds the student's Discord ID to the DM allowlist itself, (ii) runs `register` → pending row → `approve --owner` → active, (iii) DMs the student to collect name, level (S4-S6), subject(s) (CORE/M1/M2), **chat language**, and **study language** — stored via `complete --chat-language zh|en --study-language zh|en`.
5. Agent chats with the student in their **chat language**; produces/selects study materials in their **study language**.
6. Rejected/ignored registrations stay `pending` (no records accrue, no DM data access).

**Split language fields (2026-12-08):** two separate columns on `students`, deliberately named to avoid confusion:
- `chat_language` — the language the student uses to **chat** with the tutor (DMs, explanations, feedback). Default `en`.
- `study_language` — the language of the actual **study materials** (worksheets, exam papers, terminology). Default `en`.
- These can differ: a student may chat in Chinese but study in English. Collected post-approval via `complete`.

**Why DM-first:** personal info (name, school level) never posted publicly; the registration conversation lives in the student's isolated session; #registration stays a clean signal channel. Note: an unapproved user can open a DM conversation but cannot access any records (scoped tool requires an enrolled student ID) — the allowlist controls data access, not conversation entry.

**Button upgrade — REJECTED 2026-12-08 (Lam's decision):** Discord components v2 support verified in docs, but OpenClaw's callback registry expires buttons (30 min default, max 24h via `agentComponents.ttlMs`). A button that silently dies is worse than none — a student pressing a dead button gets nothing. **Decision: text-based registration only.** #registration = pure signal channel; agent replies "Please DM me"; all personal info collected in the student's isolated per-peer DM session. VM agent AGENTS.md updated to match (2026-12-08).

### 8. Build order (confirmed) — STATUS 2026-12-08

1. ✅ **Done.** `~/tutoral-data/` on Tutorial VM; SQLite schema v1 (with `status` column) at `schema/init.sql`; subjects seeded as CORE/M1/M2; 45 CORE topic rows (42 topics + 3 unit rows) from HKDSE-SYLLABUS.md §1.
2. ✅ **Done.** Scoped tool `~/tutoral-data/tutoral-records.py`: `records`/`materials` keyed to `--sender-id` (no cross-student parameter exists — verified `records --help` has 0 occurrences of student-id); `log-lesson`/`log-mistake`/`update-progress`; `register`/`approve` (approve requires `--owner`). End-to-end loop tested; cross-student isolation verified; test data cleared.
3. ✅ **Done.** #registration channel created in the Math Tutoral guild (id `1579717715579371571`), enabled in gateway config, topic text set. Agent AGENTS.md rule: register → ping Lam → never self-approve.
4. ✅ **Done.** DM allowlist: `channels.discord.dmPolicy=allowlist`, `allowFrom` = Lam's two Discord IDs (teacher `170727204500668416`, owner account `1563594784377937931`). Students added on approval (AGENTS.md rule 3 reminds Lam).
5. ✅ **Done — with a design correction.** Backup is a **mini-side daily pull** (`~/tutoral-backups/pull-backup.sh`, cron 03:30), NOT VM→mini push. Reason: OrbStack's SSH proxy owns port 22 on the mini and rejects VM→mini key auth; mini→VM pull works cleanly. 7-daily retention; restore verified 2026-12-08 (full DB integrity from archive). Tailscale migration noted for when the Air joins.
6. ✅ **Done.** VM agent AGENTS.md: Student Records section — always use the tool via exec, sender-ID discipline, registration rules, lesson-logging-at-end-of-lesson rule, mistake severity/pattern tagging, identity-contradiction rule.
7. ✅ **Partially done.** Registration flow validated live 2026-12-08: Lam registered via aiam account in #registration, agent captured Discord ID correctly, approval flow worked (row: Alex lam, S4, CORE+M2, status=active).
8. ✅ **DM session isolation** (added after live test): `session.dmScope: "per-peer"` set on VM gateway — each DM partner gets an isolated session, preventing cross-student transcript bleed. Complements the scoped tool: tool protects records, per-peer sessions protect conversation context.

### 9. Open items
- ⏳ First real lesson → validate lesson-logging loop → adjust schema if reality disagrees.
- ⏳ Test student row (id 1, "Alex lam") still active in DB — keep as first record or clear after testing (Lam's call).
