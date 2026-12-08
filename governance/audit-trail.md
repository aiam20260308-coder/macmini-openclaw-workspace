# Audit Trail Policy

_Defining how agent and system changes are recorded, reviewed, and traced back to decisions._

<!-- observed: 2026-12-04 | status: active | last audit: 2026-12-04 -->

## Overview

This policy establishes the audit trail for all governance-relevant changes: agent creation/deletion, model assignments, infrastructure changes, and automation updates. The audit trail serves two purposes: (1) traceability — knowing who/what made a change and why, and (2) accountability — having a record for periodic review.

## Current State (First Audit, 2026-11-21)

_No prior audit records exist. This document establishes the baseline._

### Agents (as of 2026-11-21)

| Agent | Gateway | Created | Model | Status | Decision Reference |
|-------|---------|---------|-------|--------|-------------------|
| **main** | Host (192.168.50.233:18790) | ~2026-10-25 | Qwen3.6-35B-A3B-4bit | ✅ active | Initial Governor setup |
| **ciso** | Host (192.168.50.233:18790) | ~2026-11 | Qwen3.6-35B-A3B-4bit | ✅ active | Security agent setup |

**Known changes:** None recorded (no audit trail before this date).

### Infrastructure (as of 2026-11-21)

| Change | Date | Reference |
|--------|------|-----------|
| Host gateway configured | ~2026-10 | Initial setup |
| Alice VM created (OrbStack) | ~2026-11 | infra/alice.md |
| Models catalog created | 2026-11-19 | catalog/models.md |
| Infrastructure map created | 2026-11-19 | INFRASTRUCTURE.md |
| Automations created (3) | 2026-11-19 | automations.md |

## Audit Log Format

Every governance-relevant change should be recorded with:

| Field | Description |
|-------|-------------|
| **Date** | YYYY-MM-DD (or timestamp) |
| **Action** | create / modify / retire / audit |
| **Subject** | Agent ID, machine, model, automation |
| **Reason** | Why the change was made |
| **Decision Reference** | Link to relevant doc (e.g., `ongoing-projects/xxx/`) |
| **Approved By** | Who/what authorized the change (user decision, automated process) |
| **Notes** | Any additional context |

### Example Entry

```
| 2026-11-19 | create | agent: main | Qwen3.6-35B-A3B-4bit on host | Governance agent setup | decision: initial setup | authorized: user (Alexlam) |
```

## Scheduled Audits

| Audit Type | Frequency | Scope | Owner |
|-----------|-----------|-------|-------|
| **Agent registry review** | Quarterly (or on request) | All agents across all gateways | The Governor (governance agent) |
| **Security audit** | Quarterly | Network exposure, SSH access, credential rotation | The Governor |
| **Resource audit** | Monthly | Disk usage, model load status, concurrent agent count | The Governor |
| **Automation health check** | Every 30 minutes (heartbeat) | Running automations, error states | Automated (heartbeat) |
| **Infrastructure map review** | Quarterly or on change | Machine inventory, status, connections | The Governor |
| **Script inventory review** | On script addition or quarterly | Scripts folder, tracking status, outputs | The Governor |

## Ad-Hoc Audit Triggers

Audits should be triggered outside the regular schedule when:

| Trigger | Action |
|---------|--------|
| A new agent is created | Record in agent-registry.md with decision reference |
| A model is reassigned | Record in audit log + update models.md |
| A gateway goes offline for >24h | Record incident + root cause |
| SSH keys are rotated | Record in security-standards.md |
| Disk usage exceeds 80% | Record event + action taken |
| User requests a system change | Record with decision reference |
| A new VM is deployed | Record in infra/ + update INFRASTRUCTURE.md |

## Audit Log

| Date | Action | Subject | Reason | Decision Reference | Authorized By | Notes |
|------|--------|---------|--------|-------------------|--------------|-------|
| 2026-10-25 | create | agent: main | Initial Governor setup | Initial setup | user (Alexlam) | Default gateway agent |
| 2026-10-25 | create | agent: ciso | Security agent setup | Security setup | user (Alexlam) | Separate workspace, no routing |
| 2026-11-XX | create | VM: Alice | OrbStack sandbox VM | Sandbox requirement | user (Alexlam) | Ubuntu arm64, independent gateway |
| 2026-11-19 | create | catalog/models.md | Model standardization | Governance documentation | user (Alexlam) | 7 OMLX models documented |
| 2026-11-19 | create | infra/ docs | Per-machine documentation | Governance documentation | user (Alexlam) | host.md + alice.md |
| 2026-11-19 | create | automations (3) | Scheduled monitoring | Governance automation | user (Alexlam) | heartbeat, memory-dreaming, vault-maintenance |
| 2026-11-25 | investigate | MCP: code-graph, knowledge-vault | Confirmed stdio-only, no SSE support | Alice's VM cannot connect remotely | user (Alexlam) | Both servers CLI-focused, cannot be bridged remotely |
| 2026-11-25 | find | MCP SSE support | Confirmed: neither server supports SSE/HTTP | Remote access via SSE ruled out | user (Alexlam) | Options: duplicate on Alice's VM, or build custom network proxy
| 2026-12-03 | create | LoggerBot (Tutoral VM) | Voice activity logging for Math Tutoral server | ongoing-projects/math-tutoral/ | user (Alexlam) | Node.js + discord.js, logs to voice-activity.log; initially ad-hoc process |
| 2026-12-04 | modify | Tutoral: main agent | Class-assistant identity + governance | ongoing-projects/math-tutoral/vm-agent-config/ | user (Alexlam) | IDENTITY/SOUL/AGENTS.md, users-map.md, tool allowlist, ownerAllowFrom (both Discord accounts); gateway restarted |
| 2026-12-04 | remove | Summary script + cron (Tutoral VM) | Direction change: on-demand Q&A instead of daily summaries | ongoing-projects/math-tutoral/ | user (Alexlam) | summarize.js + 10 PM cron deleted per user request |
| 2026-12-04 | create | service: math-tutoral-logger (Tutoral VM) | LoggerBot was ad-hoc process, died silently | ongoing-projects/math-tutoral/ | user (Alexlam) | systemd user service, Restart=always, restart-tested; logs/service.log added |
| 2026-12-04 | modify | model: fleet-wide alignment | Qwen4-35B-A3B-oQ4e-mtp assigned to host (main+defaults), Alice (defaults+7 agents), Tutoral (defaults) | catalog/models.md | user (Alexlam) | One model fleet-wide to avoid memory churn; Qwen3.6 kept as host fallback only |
| 2026-12-04 | create | manim-videos project | Manim math video pipeline on host (manim 0.22.1 + texlive + dvisvgm, no sudo); Phase 0 spike verified | ongoing-projects/manim-videos/PROJECT.md | user (Alexlam) | Owner-only access initially; Discord routing deferred to Phase 2 |
| 2026-12-07 | modify | Tutorial bot: Discord allowlist (Tutoral VM) | Added AIam server (guild 1563596150903148626, all channels via "*") so Tutorial bot can converse with Alice (host gateway) | governance/gateways.md + infra/tutoral.md | user (Alexlam) | Config backed up first; gateway restarted; cross-bot mention test Alice→Tutorial bot verified in channel 一般 (1563596152019091638) |
| 2026-12-07 | fix | governance docs: guild IDs | Corrected swapped guild IDs — 林sir is 1563595898079027350 (Tutorial bot), AIam is 1563596150903148626 (Alice); docs previously attributed AIam's ID to 林sir | governance/gateways.md, infra/host.md, infra/tutoral.md | The Governor (self-audit) | Verified live via Discord API on both gateways; IDs are near-identical snowflakes, easy to confuse |
| 2026-12-07 | fix | governance drift-check (weekly probe) | Version drift: host docs said 2026.11.2, live is 2026.11.9 (0032b1d); Alice CLI/Gateway version placeholder → 2026.11.1 (4ffdd20); Alice Discord listed "not configured" in gateways.md but probe shows AIam guild 1563596150903148626 / channel 1563596152019091638 (一般) enabled; model count corrected 9→10 (live OMLX verified via Alice); removed stale `openclaw` agent row from infra/host.md (probe + `openclaw agents list` show only main, ciso) | governance/gateways.md, infra/host.md, infra/tutoral.md | The Governor (weekly drift-check) | All IDs verified against live infra-probe.sh output 2026-12-07T05:54Z; all three gateways healthy/live |

## 2026-12-07 — Workspace cleanup (user-authorized)

- Trashed stale artifacts: `media/Tex/` (leftover render cache), `plugins-research.md` (stale root research doc from Nov 9). Both recoverable via Trash.
- No archive folder created: completed projects stay in `ongoing-projects/` and are marked completed in `ONGOING-PROJECTS.md` (rule added to AGENTS.md lifecycle section).
- `ONGOING-PROJECTS.md` rewritten as accurate index (2 active: math-tutoral, manim-videos; 4 completed/stale marked with dates).
- `governance/script-tracking.md` synced to actual layout (`scripts/admin/`, `scripts/governance/`), added infra-probe registry note.
- `.gitignore` extended with `.env` patterns after finding untracked `ongoing-projects/math-tutoral/logger-bot/.env/.bot-token` — github-sync.sh does `git add .` + push, so the token would have been published. Verified excluded from commit.
- Committed ~14 previously untracked governance docs, catalog/, ongoing-projects/, skills/, script moves (commit e61a1aa).
- Flagged (not fixed): `knowledge-vault-mcp/node_modules/` (~26MB, 3657 files) was committed before node_modules/ was gitignored. Purge requires history rewrite — deferred pending user decision.

## 2026-12-07 — Git history rewrite: purge node_modules (user-authorized)

- Purged `knowledge-vault-mcp/node_modules/` (~3,700 files, introduced in old commit 3135e2a "Auto-sync") from entire git history via `git filter-branch --index-filter`.
- Safety: full bundle backup at `/tmp/workspace-pre-rewrite.bundle` before rewrite; backup branch + refs/original cleaned after verification.
- Verified: no ref (local or remote) contains node_modules; `.git` shrank 5.8M → ~4.7M packed.
- Remote had diverged (7 old auto-sync/setup commits); verified local tree was complete (all 39 "missing" files existed on disk), then force-pushed with `--force-with-lease`.
- Remote main now = local main (353c90a). GitHub repo no longer carries the dependency blob.
- Note: anyone with an existing clone must re-clone (history rewritten). Only this workspace clones it.

## 2026-12-07 — Design decision: personal assistant on MacBook Air (design only, not built)

- Lam plans to buy a MacBook Air as a dedicated personal-assistant machine ("CEO assistant": preferences, calendar, CV, school records). Master of Predictive Analytics at Curtin University (Australia) planned — both machines will travel together, so they stay on the same LAN.
- Decision: NO new VM. Air = assistant's home (own gateway, own bot token, private workspace repo); Mac mini remains model farm (OMLX) + governance gateway. No local fallback model needed (machines co-located); 16GB Air sufficient.
- Security stance: scoped access only (OAuth calendar/email, path-limited files), no stored passwords, sensitive actions require user confirmation. Air baseline: FileVault, screen lock, no inbound ports, LAN-only SSH, private repo only. Personal data never enters the public workspace repo.
- Build deferred until hardware arrives. Pending decisions: Air specs at purchase, calendar/email ecosystem (Google vs iCloud), assistant identity + channel, Curtin campus/intake confirmation.
- Governance follow-ups on build day: assign gateway port (candidate :18792), add infra/<name>.md, INFRASTRUCTURE.md row, ports.md entry, drift-check registry line, security-standards.md addendum, audit entry.

## 2026-12-08 — Locked architecture: personal assistant estate (design only, not built)

Full design converged over the 2026-12-08 design session (Lam + Governor). Marked "locked" but explicitly provisional — Lam may revise after observing the system in use.

**Machines**
- Mac mini (unchanged): governance gateway :18790 (me), OMLX :8000 loopback-only, VMs Alice (:18789) + Tutorial (:18791), 64GB. Model farm + general-knowledge workspace.
- MacBook Air (to be purchased): assistant's home — own gateway (candidate port :18792), own bot token, own private workspace repo, own channel to Lam. Native gateway process, NO VM (nested isolation rejected; isolation boundary = the physical machine + agent tool policy).

**Agents**
- Governor (mini): governance, standards, health monitoring.
- Researcher (mini): permanent research agent — own workspace/memory/AGENTS.md with explicit research rules; NO personal-data access (web search/fetch + vault knowledge inbox only).
- Assistant (Air): Lam's personal assistant — interface, capture, recall, local self-audit.
- Vault structure on Air: two zones — `vault/personal/` (Air-only, never shared: CV, school, medical, financial) and `vault/knowledge/` (shared read-only across Tailnet devices: research notes, reference, course knowledge) with `knowledge/inbox/` as the researcher drop folder.

**Cross-machine communication (corrected design)**
- No native cross-gateway agent messaging exists in OpenClaw — `sessions_send` is same-gateway only (verified against docs 2026-12-08; earlier claim of cross-gateway sessions_send was wrong and corrected).
- NO SSH to the Air (Lam's decision): smallest attack surface on the most sensitive machine. Trade accepted: Governor loses SSH-based monitoring; replaced by gateway health endpoint check over Tailscale (read-only). Admin access to the Air = Lam physically (or sessions Lam explicitly opens).
- Tailscale mesh as transport: mini + Air (+ iPhone and future devices). Gateway API interaction token-authenticated over Tailnet only.
- Hand-off pattern: researcher writes findings to `vault/knowledge/inbox/` on the Air; assistant is told the location and picks up locally. No data pushed through the Governor.
- Discord stays human-facing only (as with Tutorial). Not for agent-to-agent data.

**Tailscale share rules (governance conditions)**
1. ACLs: only mini + Air (+ Lam's own devices, read-only for knowledge zone) can reach the share. Personal zone never enters any share path.
2. Write scopes: researcher writes `knowledge/inbox/` only; assistant read-write to vault, no write elsewhere. Share scoped to vault directories, not whole disk.
3. Encryption at rest: vault in encrypted volume/container on the Air.

**Auditing (closes the no-SSH maintenance gap)**
- Governor sets the standard (checklist in governance docs: FileVault, firewall, updates, backups, login items, Tailscale health, share scopes).
- Assistant executes audits natively on the Air (no remote access needed).
- Lam receives plain-language reports and approves fixes. The Air answers to Lam, audited by its own assistant, standards set by the Governor.

**Build order (when Air arrives)**
1. Security baseline (FileVault, screen lock, updates, firewall, no inbound ports except Tailnet gateway API).
2. OpenClaw install + gateway (:18792 candidate), own bot token + Lam's channel.
3. Tailscale membership + ACLs; share setup with zone split; gateway health check replaces SSH probe in drift-check registry.
4. Governance registration: infra/<name>.md, INFRASTRUCTURE.md row, ports.md entry, probe-targets.env line (health-endpoint variant), security-standards.md addendum, audit entry.
5. Assistant + researcher agent workspaces, vault two-zone layout, AGENTS.md rules, assistant self-audit checklist.

**Still open (not blocking the design, blocking the build)**
- Air purchase decision: awaiting battery cycle counts (tiebreaker for the 1000 HKD premium unit).
- Calendar/email ecosystem: Google vs iCloud.
- Assistant identity/name + channel.
- Curtin campus/intake: Perth 2-year vs Singapore 16-month Data Science variant.

---

## 2026-12-08 — Infrastructure finding: OrbStack SSH proxy owns mini port 22

**Observation (during math-tutoral Phase 2 backup build):** VM→mini SSH key auth is rejected even with a byte-identical key in `~/.ssh/authorized_keys`. Root cause: **OrbStack's SSH proxy (PID vmgr) listens on the mini's port 22**, intercepting inbound SSH and authenticating with its own key set — the mini's own sshd is not listening. Loopback SSH to the mini works (same key accepted); VM→mini :22 does not.

**Consequence:** VM→mini push (scp/ssh) is not a reliable backup path. Backup direction reversed: **mini pulls from VM** (`~/tutoral-backups/pull-backup.sh`, cron 03:30 daily, 7-day retention). Restore verified 2026-12-08.

**Governance note:** Any future VM→mini automation must use the pull direction or a non-22 path. When Tailscale joins the VMs (Air build), revisit — Tailscale SSH or a direct tailnet route may change this.
