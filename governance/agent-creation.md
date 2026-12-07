# Agent Creation Guide

_Procedures for creating and retiring agents. Use `grill-me` before any creation. Record decisions in audit-trail.md and agent-registry.md. VM creation is handled manually by the user — only cloud VMs are created through automation."

<!-- observed: 2026-11-22 | status: active -->

## Decision Flow

```
Need a new agent?
  │
  ├─ No → Done
  │
  ├─ Could a subagent session handle it? → Yes → Skip (short-lived)
  ├─ Does an existing agent (agent-registry.md) already do this? → Yes → Reuse it
  └─ None of the above → Grill design → Document → Create → Record
```

## Before Creating: Checklist

- [ ] Checked `governance/agent-registry.md` — no duplicate purpose
- [ ] Checked `governance/audit-trail.md` — no recent similar creation
- [ ] Used `grill-me` to validate the design (purpose, necessity, alternatives)
- [ ] Decision recorded in `governance/audit-trail.md`

### What to Record in audit-trail.md

| Question | Answer |
|----------|--------|
| **Why?** | What problem does this solve? |
| **Alternatives?** | Why not existing agent/subagent? |
| **Who approved?** | User decision or automated? |
| **Review date?** | When should this be re-evaluated? |
| **Reference** | Link to `ongoing-projects/xxx/` |

---

## Creating an Agent (Host)

### When to Create

- Distinct, recurring need with different identity, behavior, or workspace.
- Not already covered by an existing agent (check agent-registry.md).

### When NOT to Create

- Task can be handled by `main` (The Governor) or an existing agent.
- Task is ephemeral (use subagent session instead).

### Steps

```bash
# 1. Grill the design (grill-me skill)

# 2. Create the agent
openclaw agents create <agent-id> \
  --name "<Display Name>" \
  --workspace "~/.openclaw/workspace-<agent-id>"

# 3. Verify
openclaw agents list

# 4. Test
openclaw sessions send --agent <agent-id> "test"

# 5. Record: agent-registry.md + audit-trail.md
```

### Post-Creation Checklist

- [ ] Agent in `openclaw agents list`
- [ ] Model is `Qwen3.6-35B-A3B-4bit` (or deviation documented)
- [ ] Workspace directory exists (`~/.openclaw/workspace-<agent-id>/`)
- [ ] AGENTS.md exists in agent workspace (if custom)
- [ ] Added to `governance/agent-registry.md`
- [ ] Decision recorded in `governance/audit-trail.md`

### Example

```bash
openclaw agents create ciso \
  --name "ClawGuardian" \
  --workspace "~/.openclaw/workspace-ciso" \
  --model vllm/Qwen3.6-35B-A3B-4bit@vllm:setup-cea283ed-b447-4f85-06dd8dbde8d3
```

Note: CISO uses a specific OMLX endpoint (`setup-cea283ed`). Document deviations in agent-registry.md.

---

## Creating a VM

Creating a new VM is handled manually by the user. Only cloud VMs are created through automation.

---

## Retirement Procedure

```bash
# Agent
openclaw agents delete <agent-id>
```

Then:
- [ ] Record in `governance/audit-trail.md` (reason for retirement).
- [ ] Update `governance/agent-registry.md` (mark as retired or remove).

---

## Summary

| Create? | Check |
|---------|-------|
| **New agent?** | Existing agent in agent-registry.md? Subagent session suffice? |
| **None of the above?** | Grill → Document → Create → Record. |
