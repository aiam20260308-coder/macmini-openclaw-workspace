# Cross-VM Governance Standard

_Defining the governance framework for managing multiple VMs (current: host + Alice) and planning for future expansions._

<!-- observed: 2026-11-21 | status: active | last audit: 2026-11-21 -->

## Current Setup

| Component | Details |
|-----------|---------|
| **Host** | Mac mini (this machine), IP 192.168.50.233:18790 |
| **Alice** | OrbStack Ubuntu arm64 VM, IP 192.168.139.94:18789 |
| **Relationship** | Independent gateways, same hardware, different process spaces |
| **Shared resources** | Same disk, same RAM, same CPU, same OMLX model pool (via separate endpoints) |

## Cross-VM Policies

### 1. VM Lifecycle

| Phase | Criteria | Action |
|-------|----------|--------|
| **Create** | Dedicated compute needed, network isolation required, or sandbox for testing | Deploy OrbStack VM with OpenClaw |
| **Monitor** | Gateway running, automation executing, SSH accessible | Regular health checks via `alice-healthcheck.sh` |
| **Review** | Quarterly (or after incidents) | Check status, update `infra/<name>.md` |
| **Retire** | No longer needed, or hardware replacement | Archive `infra/<name>.md`, remove VM, update infrastructure map |

### 2. SSH Governance

| Policy | Detail |
|--------|--------|
| **Key management** | Manual (OrbStack manages keys) |
| **Key storage** | `~/.orbstack/ssh/` (git-ignored) |
| **Access users** | `alexlam` only |
| **Key rotation** | Manual — triggered by security incident or admin request |
| **Subagent access** | **Not supported** — isolated contexts lack SSH keys. Workaround: run SSH scripts from main session. |

### 3. Failover Procedures

**Host fails:**
- Alice continues running independently (independent gateway, independent processes).
- No automatic failover — if host gateway goes down, Alice's automations (memory-dreaming) continue.
- Recovery: Restart host gateway, re-sync automations via `sync-automations.sh`.

**Alice fails:**
- Host continues running independently.
- Alice-specific automations (e.g. memory-dreaming targeting Alice) will be suppressed/fail — alerts via heartbeat.
- Recovery: `orbstack start Alice`, verify gateway status.

**Both fail (power outage, hardware failure):**
- Both gateways recover on system restart.
- Automations resume on next scheduled run.
- No data loss (all data local, no external dependencies).

### 4. New VM Creation Criteria

**Create a new VM when:**
- Dedicated compute is needed for heavy work (long-running tasks that would compete with host).
- Network isolation is required (different network segment).
- Testing requires isolation from production state.
- User requests a separate environment.

**Do NOT create a new VM when:**
- The task can run on the host (most agent sessions).
- A subagent session would suffice (short-lived, on-demand).
- The VM would duplicate an existing VM's purpose (Alice already covers the "sandbox" use case).

### 5. Cross-VM Agent Routing

| Route | From | To | Mechanism |
|-------|------|----|-----------|
| Host → Alice (SSH) | Main session | Alice VM | `ssh alexlam@Alice@orb` |
| Host → Alice (API) | Main session | Alice gateway | curl to `http://192.168.139.94:18789` |
| Alice → Host (API) | Alice gateway | Host (not configured) | No direct routing from Alice to host. |

**Note:** Alice's automations run independently. If Alice goes offline, its scheduled jobs are suppressed (heartbeat reports errors).

### 6. Cross-VM Automation Policy

| Automation | Gateway | Notes |
|------------|---------|-------|
| heartbeat:main | Host | Runs every 30 min, monitors host gateway |
| memory-dreaming | Host (isolated) | Runs at 3 AM, can target specific gateway |
| vault-maintenance | Host (isolated) | Runs at 11 AM HKT, manages knowledge vault |

**Rule:** Automations are configured per-gateway. Host automations manage host state; Alice automations (if any) manage Alice state. Cross-gateway automations should be explicit.

## Cross-VM Limitations

### MCP Servers (Critical)

**As of 2026-11-25:** Both MCP servers on the host (`code-graph`, `knowledge-vault`) are **stdio-only**. Neither supports SSE/HTTP.

**Impact:** Alice's VM (or any future VM) cannot connect to these MCP servers remotely.

**Workarounds:**
1. **Duplicate on each VM** (recommended) — Install the same MCP servers locally on each VM
2. **Build a network proxy** (complex) — Bridge stdio to HTTP/SSE
3. **Skip** — No MCP access on VMs for now

**Governance rule:** When deploying new VMs, always verify whether the required tools support stdio-only or can be accessed over HTTP. This affects whether tools can be shared or must be duplicated.

## Future VM Planning

If new VMs are created:

1. **Naming:** Use a consistent naming scheme (currently: "Alice"). Next would be "Bob", etc. or functional names (e.g., "coder", "research").
2. **Infrastructure doc:** New VM gets its own `infra/<name>.md`.
3. **Infrastructure map:** Update `INFRASTRUCTURE.md` overview and index.
4. **Agent registry:** Update `governance/agent-registry.md` with new VM and its agents.
5. **Security review:** Verify network isolation, SSH access, firewall status before going live.
6. **Automation setup:** Configure at least one health-check automation before considering the VM "active".

## Checklist for New VM Deployment

- [ ] VM created via OrbStack
- [ ] OpenClaw installed and configured
- [ ] Gateway accessible on expected IP:port
- [ ] SSH configured and accessible from host
- [ ] OMLX model endpoint configured (if needed)
- [ ] At least one automation (heartbeat) running
- [ ] `infra/<name>.md` created
- [ ] `INFRASTRUCTURE.md` updated
- [ ] `governance/agent-registry.md` updated
- [ ] Security reviewed (network exposure, SSH access)
- [ ] Test: SSH in, check `openclaw status`, verify automation
