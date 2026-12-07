# Script Tracking Policy

_Documenting all scripts, their status, what they produce, and whether they are tracked by git._

<!-- observed: 2026-11-21 | status: active | last audit: 2026-12-07 -->

## Current Script Inventory

| Script | Location | Produces | Git Tracked? | Purpose |
|--------|----------|----------|--------------|---------|
| **alice-healthcheck.sh** | `scripts/admin/` | Terminal output (network, system, agent status) | ❌ No | SSH-based health check on Alice VM |
| **github-sync.sh** | `scripts/admin/` | Git push to remote | ✅ Yes | Daily git sync automation |
| **sync-automations.sh** | `scripts/governance/` | `automations.md` (governance doc) | ✅ Yes | Sync automation status from all gateways |
| **infra-probe.sh** | `scripts/governance/` | JSON snapshot (stdout) | ✅ Yes | Read-only live-state probe of all gateways (registry-driven via `probe-targets.env`); feeds weekly drift-check automation |

### Detailed Inventory

#### alice-healthcheck.sh
- **Path:** `~/.openclaw/workspace/scripts/admin/alice-healthcheck.sh`
- **Type:** Operational (SSH-based)
- **Output:** Terminal (network ping, system stats, agent status)
- **Git tracked:** No
- **Reason:** Operational script, requires SSH keys (not portable across sessions)
- **Can be run by:** Main session only (isolated subagents lack SSH keys)

#### github-sync.sh
- **Path:** `~/.openclaw/workspace/scripts/admin/github-sync.sh`
- **Type:** Operational (git push)
- **Output:** Git remote push
- **Git tracked:** Yes
- **Reason:** Core automation tool, needs version control
- **Can be run by:** Any session with git access

#### sync-automations.sh
- **Path:** `~/.openclaw/workspace/scripts/governance/sync-automations.sh`
- **Type:** Governance output (generates `automations.md`)
- **Output:** `governance/automations.md` (governance document)
- **Git tracked:** Yes
- **Reason:** Governance script, tracked per policy
- **Note:** Not currently scheduled by any automation or cron; manual-run only.

#### infra-probe.sh (+ probe-targets.env)
- **Path:** `~/.openclaw/workspace/scripts/governance/infra-probe.sh`
- **Registry:** `~/.openclaw/workspace/scripts/governance/probe-targets.env` (one line per gateway: `name|type|ssh_target|gateway_port`)
- **Type:** Governance (read-only live-state probe)
- **Output:** JSON snapshot to stdout
- **Git tracked:** Yes
- **Used by:** "Governance drift-check" automation (weekly, Mondays 04:00 HKT)
- **Adding a new gateway:** add one registry line + write its `infra/<name>.md` doc; no script changes needed.

## Tracking Policy

### Rules

1. **Governance scripts** (those that produce `.md` output) should be **tracked in git** — they are part of the governance documentation.
2. **Operational scripts** (SSH-based, require local config) may remain **untracked** if they require local state (SSH keys, etc.).
3. **All scripts** are inventoried here regardless of tracking status.
4. When a new script is added, it must be recorded in this inventory.

### Git Status Matrix

| Category | Tracked? | Rationale |
|----------|----------|-----------|
| Governance scripts (produce `.md`) | ✅ Should be tracked | Part of governance docs, need version control |
| Operational scripts (SSH-based) | ⚠️ Can be untracked | Require local state, not portable |
| Core automation (github-sync) | ✅ Should be tracked | Core infrastructure tool |

## Git Tracking Recommendation

Per the governance-scripts proposal (`ongoing-projects/governance-scripts/`):

1. **Restructure scripts folder:**
   - `scripts/admin/` — Operational scripts (alice-healthcheck.sh)
   - `scripts/governance/` — Governance scripts (sync-automations.sh)

2. **Update .gitignore:**
   - Keep `scripts/admin/` **untracked** (SSH-based scripts need local state)
   - Start tracking `scripts/governance/` (produce governance docs)

3. **This file** (`script-tracking.md`) should be committed to `.gitignore` exceptions (tracked manually or via governance output).

## Future Scripts

When adding a new script:

1. Determine its category (governance or operational).
2. Place it in the correct subfolder (`scripts/governance/` or `scripts/admin/`).
3. Determine if it should be tracked (governance → yes, operational → case-by-case).
4. Update this inventory.
5. Update `scripts/` reference in `INFRASTRUCTURE.md`.

## Proposed Folder Structure (from governance-scripts proposal)

```
scripts/
├── admin/
│   ├── alice-healthcheck.sh   ← operational, untracked, SSH-based
│   └── github-sync.sh         ← operational, tracked, git-based
├── governance/
│   └── sync-automations.sh    ← governance, tracked, produces .md
└── (future scripts go here)
```

## Audit Schedule

- **On script addition:** Immediately update this inventory.
- **Quarterly review:** Verify all scripts are accounted for, check tracking status, verify scripts still serve their purpose.
