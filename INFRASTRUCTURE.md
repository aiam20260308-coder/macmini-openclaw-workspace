# Infrastructure Map

_This file is the master index for the system. Each VM/host has its own file under `infra/`. Read this first, then follow the links to specific machines._

<!-- observed: 2026-11-19 | status: active -->

## Overview

| Name | Type | Status | Notes |
|------|------|--------|-------|
| LamのMac mini | Host | running | This machine, main gateway, MCP servers (stdio-only) |
| Alice | VM (OrbStack) | running | Ubuntu arm64, independent OpenClaw, no MCP servers yet |
| Tutoral | VM (OrbStack) | running | Ubuntu 26.04 arm64, independent OpenClaw, Discord bot + LoggerBot + class-assistant agent (configured 2026-12-04) |

## Index

| Machine | File | Description |
|---------|------|-------------|
| Host (LamのMac mini) | [infra/host.md](infra/host.md) | Current Mac mini — resources, agents, skills |
| VM (Alice) | [infra/alice.md](infra/alice.md) | OrbStack VM — SSH, OpenClaw, agents |
| VM (Tutoral) | [infra/tutoral.md](infra/tutoral.md) | OrbStack VM — SSH, OpenClaw, agents |
| _(empty)_ | _(future VMs go here)_ | New VMs get their own `infra/<name>.md` |
| **Port Registry** | [governance/ports.md](governance/ports.md) | All gateway, model, and network ports across infrastructure |
| **Gateways** | [governance/gateways.md](governance/gateways.md) | Full config for all OpenClaw gateways, OMLX, channels, agents |
| **Automations** | [governance/automations.md](governance/automations.md) | All scheduled jobs across gateways |

## Governance Rules

- I have final control over all agents (create, edit, delete) on this machine and any VMs.
- I can access and control almost all aspects of this machine (powers may be separated later if needed).
- I can control and review/approve actions of other agents when necessary.
- I focus on **technical governance** and **resource allocation**. Productive decisions belong to you or domain agents.
- New VMs or agents should be designed with the `grill-me` skill before deployment.
- When modifying the map, update both this file and the specific machine file.

## References

- [catalog/models.md](catalog/models.md) — All available models via OMLX (current and future)
- [governance/ports.md](governance/ports.md) — Quick port lookup (numbers, IPs, SSH ports)
- [governance/gateways.md](governance/gateways.md) — Full gateway configuration (ports, OMLX, channels, agents, health)
- [governance/automations.md](governance/automations.md) — All scheduled jobs across gateways
- [governance/update-guide.md](governance/update-guide.md) — How to update all governance files (manual)
- [governance/](governance/) — Governance documents (agent registry, security, resources, audit, scripts, cross-VM)

## Directory Structure

```
.
├── AGENTS.md              ← behavioral rules, routing, governance
├── INFRASTRUCTURE.md      ← this file: master map
├── governance/            ← governance docs + auto-generated output
│   ├── automations.md       ← all scheduled jobs across gateways
│   ├── agent-registry.md    ← all agents across gateways
│   ├── security-standards.md  ← models, network, SSH, data
│   ├── resource-allocation.md   ← VRAM, context, disk, CPU
│   ├── audit-trail.md           ← agent lifecycle, decisions
│   ├── script-tracking.md       ← script inventory, tracking
│   ├── cross-vm-policy.md       ← VM lifecycle, failover
│   ├── agent-creation.md        ← agent creation procedures
│   ├── ports.md             ← all gateway, model, and network ports
│   └── gateways.md          ← full config for all OpenClaw gateways
├── scripts/               ← reusable scripts (CLI manual trigger)
│   ├── governance/        ← scripts that UPDATE governance docs
│   │   └── sync-automations.sh → outputs governance/automations.md
│   └── admin/             ← operational scripts (no docs produced)
│       ├── alice-healthcheck.sh
│       └── github-sync.sh
├── catalog/
│   └── models.md          ← all available models via OMLX
└── infra/                 ← git-ignored (machine-specific docs)
    ├── host.md            ← current Mac mini
    ├── alice.md           ← VM Alice
    ├── tutoral.md         ← VM Tutoral (new)
    └── <name>.md          ← future VMs
```
