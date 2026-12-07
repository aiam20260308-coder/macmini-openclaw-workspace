# Personal Assistant Estate

**Goal:** Stand up a dedicated personal-assistant machine (MacBook Air, pending purchase) running its own OpenClaw gateway with an assistant agent, linked to the Mac mini estate via Tailscale — no SSH to the Air, two-zone vault, drop-folder research hand-offs.

**Status:** Design locked 2026-12-08 (provisional — Lam may revise after observing in use). Build blocked on hardware purchase.

**Design of record:** `governance/audit-trail.md` → entry "2026-12-08 — Locked architecture: personal assistant estate". This README is the working index; the audit trail entry is the decision record.

## Architecture summary

- **Mac mini (unchanged):** governance gateway :18790, OMLX :8000 (loopback), VMs Alice + Tutorial. Hosts me (Governor) + permanent researcher agent + general-knowledge workspace.
- **MacBook Air (new):** assistant's home — own gateway (candidate :18792), own bot token, private workspace repo, own channel to Lam. Native process, no VM. Hosts assistant agent + two-zone vault.
- **Vault zones (Air):** `vault/personal/` — Air-only, never shared. `vault/knowledge/` — shared read-only across Tailnet devices; `knowledge/inbox/` is the researcher drop folder.
- **Link:** Tailscale mesh (mini + Air + Lam's devices). Gateway API token-auth over Tailnet. No SSH to the Air. Researcher writes findings to the Air's knowledge inbox; assistant picks up locally.
- **Auditing:** Governor sets standards, assistant executes locally on the Air, Lam approves fixes.

## Open blockers (purchase/build gating)

- [ ] Air purchase decision — awaiting battery cycle counts (tiebreaker: 1000 HKD premium unit; candidate prices: M4 24/512 @ 8700, mint M4 @ ~9700, M3 24/1TB @ 9000, M2 24 @ 6400 HKD)
- [ ] Calendar/email ecosystem: Google vs iCloud
- [ ] Assistant identity/name + channel
- [ ] Curtin campus/intake: Perth 2-year vs Singapore 16-month Data Science variant

## Build order (when Air arrives)

1. Security baseline: FileVault, screen lock, macOS updates, firewall, no inbound ports except Tailnet gateway API.
2. OpenClaw install + gateway (port :18792 candidate), own bot token + Lam's channel.
3. Tailscale membership + ACLs; vault share with zone split; gateway health-endpoint probe replaces SSH in drift-check registry.
4. Governance registration: `infra/<name>.md`, INFRASTRUCTURE.md row, ports.md entry, probe-targets.env line, security-standards.md addendum, audit entry.
5. Assistant + researcher agent workspaces; vault two-zone layout; AGENTS.md rules; assistant self-audit checklist.

## Governance conditions (non-negotiable)

1. Tailscale ACLs: only mini + Air + Lam's devices (read-only, knowledge zone only) reach the share.
2. Write scopes: researcher → `knowledge/inbox/` only; assistant → vault read-write, nothing else.
3. Encryption at rest: vault in encrypted volume on the Air.
4. No passwords stored anywhere; scoped OAuth grants only; sensitive/irreversible actions require Lam's confirmation.
5. Personal data never enters the public workspace repo; Air uses its own private repo.
