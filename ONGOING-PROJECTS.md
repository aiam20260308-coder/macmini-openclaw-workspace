# Ongoing Projects

Index of project folders under `ongoing-projects/`. Files under this directory can be modified without confirmation for each individual execution.

<!-- last audit: 2026-12-08 -->

## Rule

Completed projects **stay in place** — no archive folder. Mark them completed here with the date. Throwaway scratch belongs in `/tmp`; reusable tools get promoted to `scripts/` and registered in `governance/script-tracking.md`.

## Active

### math-tutoral
**Status:** Active (Phase 1 deployed 2026-12-04 — LoggerBot + VM agent; **Phase 2 student-records BUILT 2026-12-08** — schema+seed, scoped tool, #registration channel, DM allowlist, daily backup w/ verified restore, AGENTS.md rules; pending first real lesson)
**Location:** `ongoing-projects/math-tutoral/`
LoggerBot Discord bot + Tutoral VM agent config. VM: 192.168.139.106:18791. See `infra/tutoral.md`. Phase 2 spec: `PHASE2-STUDENT-RECORDS.md` (§8 has build status).

### manim-videos
**Status:** Active (capability confirmed 2026-12-04; test scripts trashed 2026-12-06, architecture decision kept)
**Location:** `ongoing-projects/manim-videos/`
Local Manim rendering for 3Blue1Brown-style tutoring material. Rendering knowledge lives in skill `manim-math-graph-rendering`.

### personal-assistant
**Status:** Active (design locked 2026-12-08, provisional; build blocked on MacBook Air purchase)
**Location:** `ongoing-projects/personal-assistant/`
Personal-assistant estate: Air gateway + assistant agent + two-zone vault, Tailscale link, no SSH to the Air. Design of record in `governance/audit-trail.md` (2026-12-08 entry).

## Completed

### governance-scripts
**Status:** Completed 2026-11-21
**Location:** `ongoing-projects/governance-scripts/`
Produced the `scripts/admin/` + `scripts/governance/` layout and `script-tracking.md` policy. Scripts are live.

### multi-agent-architecture
**Status:** Completed 2026-11-12 (research + synthesis)
**Location:** `ongoing-projects/multi-agent-architecture/`
Five agent specs; the agents themselves are deployed under `agents/`. Research docs kept as historical reference.

### knowledge-vault-mcp
**Status:** Completed (MCP server registered and live)
**Location:** `ongoing-projects/knowledge-vault-mcp/` (planning docs) — **code lives at workspace root `knowledge-vault-mcp/` as live infrastructure**
Exposes `/Volumes/external/knowledge-vault/` to agents via MCP.

### governance-gap-assessment
**Status:** Stale draft (2026-11-20) — gaps listed have since been closed
**Location:** `ongoing-projects/governance-gap-assessment/`
Superseded by `governance/` docs: agent-registry.md, script-tracking.md, automations.md, audit-trail.md.

## How to Use

When starting a new project:
1. Create `ongoing-projects/<project-name>/` with a `README.md` (goals, steps)
2. Add an entry under **Active** here

When a project completes:
- Move its entry to **Completed** with the completion date
- Keep the folder in place; do not create an archive tree
