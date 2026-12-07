# Governance Gap Assessment

**Status:** Draft  
**Date:** 2026-11-20  
**Last Updated:** 2026-11-20

## Goal

Document what governance is in place, what's missing, and what needs to be built next. This serves as a living checklist for the governance layer.

## What's Working (Verified)

| Category | Status | Details |
|----------|--------|---------|
| **Core docs (tracked by git)** | ✅ | AGENTS.md, SOUL.md, IDENTITY.md, USER.md, INFRASTRUCTURE.md |
| **Governance outputs** | ✅ | automations.md (auto-generated), catalog/models.md |
| **Machine docs (git-ignored)** | ✅ | infra/alice.md, infra/host.md |
| **Scripts (3 total)** | ✅ | alice-healthcheck.sh, github-sync.sh, sync-automations.sh |
| **Scheduled automations** | ✅ | 3 jobs (heartbeat, memory-dreaming, vault-maintenance) |
| **Ongoing projects** | ✅ | 3 (governance-scripts, knowledge-vault-mcp, multi-agent-architecture) |
| **Agents configured** | ✅ | main (default), ciso (shared host gateway) |
| **Alice VM** | ✅ | Independent OpenClaw gateway, 1 automation (memory-dreaming) |
| **Model standard** | ✅ | Qwen3.6-35B-A3B-4bit (non-reasoning) across all agents |

## What's Missing (Gaps)

### 1. No agent registry
**Gap:** No authoritative list of *all* agents across all gateways with creation dates and status.
**Current state:** 2 agents exist (main, ciso), but no documentation of:
- When agents were created
- Who authorized each agent
- When agents should be reviewed or retired
- Cross-gateway agent count

**Recommendation:** Create a living agent registry in `governance/agent-registry.md` that lists:
- Agent ID
- Gateway (host vs Alice)
- Creation date
- Model assigned
- Status (active/inactive)
- Authorizing decision (if any)
- Last audit date

### 2. No security standards document
**Gap:** No written policy covering:
- Which models are approved (Qwen3.6-35B-4bit is the current standard)
- SSH access rules (who has SSH to Alice, when it expires)
- Gateway security (firewall rules, exposed ports)
- What's off-limits (no cloud costs, no external keys in workspace)
- Data handling rules (where credentials live, what gets pushed to git)

**Recommendation:** Create `governance/security-standards.md` with:
- Approved model list (current + sunset policy)
- Network security (ports, SSH, firewall)
- Credential management (where keys live, what gets pushed)
- Data classification (what's safe to push vs what's local-only)
- Audit frequency

### 3. No resource allocation policy
**Gap:** Memory, CPU, model context limits, and disk usage thresholds are not documented.
**Current state:** Known constraints exist (constrained resources, 3 AM checks to avoid competition), but nothing written down.

**Recommendation:** Create `governance/resource-allocation.md` with:
- Per-agent memory limits (context window, max output)
- CPU priority rules (what runs during active hours vs off-peak)
- Disk usage thresholds (when to trigger cleanup)
- Model lifecycle (when to evaluate newer models, sunset policy)

### 4. No cross-VM governance standard
**Gap:** Alice has her own gateway but no documented policy on:
- How agents on Alice relate to the host
- Failover procedures (what happens if Alice goes down)
- SSH policies (who can access, how often keys rotate)
- Automation independence (Alice's automations vs host's)
- When to spin up new VMs vs adding agents to existing

**Recommendation:** Create `governance/cross-vm-policy.md` with:
- VM lifecycle (create, monitor, retire)
- SSH governance (key rotation, access control)
- Failover procedures (host ↔ Alice)
- New VM creation criteria (when to do it, what's required)
- Cross-VM agent routing rules

### 5. No audit trail
**Gap:** No record of when agents were created, removed, or modified — only git history shows *that* changes happened, not *why* or *by what decision*.

**Recommendation:** Add to each new agent's AGENTS.md:
- Created by (who/what decision)
- Creation date
- Decision reference (which ongoing project or governance decision)
- Review date (when to re-evaluate)

### 6. Scripts are partially untracked
**Gap:** 3 scripts exist but only 1 (github-sync.sh) is tracked in git.
**Current state:** alice-healthcheck.sh and sync-automations.sh are untracked (won't commit to GitHub).

**Recommendation:** Either:
- Track governance scripts in git (add `scripts/governance/` and `scripts/admin/` to `.gitignore` exceptions), OR
- Accept they're local-only tools (acceptable for operational scripts, but governance scripts should be versioned)

## Gap Summary

| # | Gap | Priority | Time to Fix | Status |
|---|-----|----------|-------------|--------|
| 1 | No agent registry | **High** | 30 min (read-only audit + markdown) | ✅ Implemented (governance/agent-registry.md) |
| 2 | No security standards | **High** | 45 min (document current state) | ✅ Implemented (governance/security-standards.md) |
| 3 | No resource allocation policy | **Medium** | 30 min (document known constraints) | ✅ Implemented (governance/resource-allocation.md) |
| 4 | No cross-VM governance standard | **Medium** | 30 min (document current Alice setup) | ✅ Implemented (governance/cross-vm-policy.md) |
| 5 | No audit trail | Low | 15 min (add to agent docs) | ✅ Implemented (governance/audit-trail.md) |
| 6 | Scripts untracked | Low | 5 min (update .gitignore) | ✅ Implemented (governance/script-tracking.md + scripts/ restructured) |
| 7 | No agent/VM creation procedure | **Medium** | 30 min (document the steps) | ✅ Implemented (governance/agent-vm-creation.md) |
| 8 | No automation scripting | **Low** | TBD (build later with other agents) | ⏳ Deferred (per user request)

**Total effort to full governance:** ~2.5 hours (all gaps)
**High-priority effort (gaps 1-2):** ~1 hour

## Next Steps (Recommended Order)

1. **Implement governance-scripts proposal** (from `ongoing-projects/governance-scripts/`)
   - Creates folder structure, enables scripts to produce governance docs
   
2. **Create agent registry** (`governance/agent-registry.md`)
   - Read-only audit of all agents across all gateways
   
3. **Create security standards** (`governance/security-standards.md`)
   - Document current state, not policy changes

4. **Create resource allocation** (`governance/resource-allocation.md`)
   - Document known constraints

5. **Create cross-VM policy** (`governance/cross-vm-policy.md`)
   - Document Alice setup, failover, SSH policies

6. **Address remaining gaps** (audit trail, script tracking)
   - Low priority, can be done when convenient
