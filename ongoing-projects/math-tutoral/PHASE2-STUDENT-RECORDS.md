# Phase 2 — Student Records & Lesson Tracking

**Status:** Design approved by Lam 2026-12-08 — ready to build
**Scale target:** ~10 students now; design must scale to 50+ students, 3 subjects, years of history
**Subjects:** DSE Math (Core + M1/M2 references), expandable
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
  active INTEGER NOT NULL DEFAULT 1,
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

- [x] **M1/M2:** start alongside Core — depends on which students join. Schema handles it (subjects are rows); seed M1/M2 topics when the first M1/M2 student enrolls.
- [x] **Channel structure:** NO per-student channels (too many for ~10 students). Instead: **one channel per subject** (DSE Math, M1, M2 as they start) + **DMs for private per-student queries**. Records live in the DB; the bot answers privately. Cross-student visibility: none — each student only ever sees their own records via DM.
- [x] **Parent reports:** out of scope. Students are mostly adults; Lam reports to students directly.

### 8. Build order (confirmed, ready to execute)

1. Create `~/tutoral-data/` on Tutorial VM; init SQLite schema (v1 above) + seed subjects (DSE_MATH) + topics from HKDSE-SYLLABUS.md.
2. Bot tooling: read/write helpers the agent uses around lessons (log lesson, append mistake, update progress, query student history).
3. Backup job: daily snapshot to mini via Tailscale; verify restore once.
4. Wire into agent workflow: AGENTS.md rule — bot logs every lesson end (topics, summary, mistakes, homework) before closing the session.
5. First real lesson → validate the loop → adjust schema if reality disagrees.
