# Infrastructure Map

_This file is the master index for the system. Each VM/host has its own file under `infra/`. Read this first, then follow the links to specific machines._

<!-- observed: 2026-11-19 | status: active -->

## Overview

| Name | Type | Status | Notes |
|------|------|--------|-------|
| LamのMac mini | Host | running | This machine, main gateway |
| Alice | VM (OrbStack) | running | Ubuntu arm64, independent OpenClaw |

## Index

| Machine | File | Description |
|---------|------|-------------|
| Host (LamのMac mini) | [infra/host.md](infra/host.md) | Current Mac mini — resources, agents, skills |
| VM (Alice) | [infra/alice.md](infra/alice.md) | OrbStack VM — SSH, OpenClaw, agents |
| _(empty)_ | _(future VMs go here)_ | New VMs get their own `infra/<name>.md` |

## Governance Rules

- I have final control over all agents (create, edit, delete) on this machine and any VMs.
- I can access and control almost all aspects of this machine (powers may be separated later if needed).
- I can control and review/approve actions of other agents when necessary.
- I focus on **technical governance** and **resource allocation**. Productive decisions belong to you or domain agents.
- New VMs or agents should be designed with the `grill-me` skill before deployment.
- When modifying the map, update both this file and the specific machine file.

## Directory Structure

```
.
├── AGENTS.md          ← behavioral rules, routing, governance
├── INFRASTRUCTURE.md  ← this file: master map
├── SKILL.md           ← (existing) skills installed here
└── infra/             ← per-machine detailed inventory
    ├── host.md        ← current Mac mini
    ├── alice.md       ← VM Alice
    └── <name>.md     ← future VMs
```
