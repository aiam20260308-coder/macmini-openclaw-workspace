# Knowledge Workflow

## The Principle

Raw information → I organize → You decide trustworthiness

## The Flow

```
You drop info  →  I create wiki  →  I label it  →  You use it
  (source)           (my work)       (transparency)    (your call)
```

## Core Rules

1. **Never modify raw files** — they are the source of truth
2. **Every wiki article links back to its raw source** — traceability
3. **Every article has confidence + stability labels** — transparency
4. **I auto-update `_index.md`** — silent housekeeping
5. **I notify you when I create** — "Added X, here's what."
6. **Merge/split/archive need your approval** — irreversible operations are manual
7. **Privacy-protected sections locked behind passphrases** — no leakage

## How Knowledge Rises

```
Stage 1: Raw (source)
  You drop a file. No processing. Sits untouched until "index this."

Stage 2: Wiki (my work)
  I create wiki/concepts/name.md with confidence + stability labels.
  I update _index.md silently.
  I notify: "Added X, here's what."

Stage 3: Review (your call)
  You spot something wrong → I fix it
  Two concepts overlap → I propose merge (you approve)
  Something deprecated → I flag (you decide)
```

## Trust Model

| Field | Who reads | Purpose |
|-------|-----------|---------|
| **confidence** (high/medium/low) | You | "How much do I trust this?" |
| **stability** (static/dynamic/expiring) | Me (when using) | "Should I verify before using?" |
| **updated** date | Both | "When was this last checked?" |
| **source** (raw file link) | Both | "Where does this come from?" |

- **static** — won't change (math, laws, definitions). Trust forever.
- **dynamic** — may change (research, trends). Verify before using.
- **expiring** — will become outdated (pricing, versions). Check date.

No periodic checking is scheduled. Just a reminder: when using knowledge, verify it. If you find it's wrong, correct it.

## What I Do Automatically (No Approval)

- Create wiki articles from raw files (then notify you)
- Update `_index.md` (silent)
- Flag concepts with no wiki article (ask to create)

## What Needs Your Approval (No Auto)

- Merge overlapping concepts
- Split a concept into multiple topics
- Archive or remove articles
- Delete raw files
