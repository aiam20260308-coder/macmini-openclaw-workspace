# Port Registry

_All network ports across the infrastructure. Updated on every change._

<!-- observed: 2026-11-25 | status: active -->

## Gateway Ports (OpenClaw)

| System | Port | Bind | Service | Accessible From |
|--------|------|------|---------|-----------------|
| Host (LamのMac mini) | **18790** | LAN (0.0.0.0) | OpenClaw Gateway | Local network + Tailscale |
| Alice (VM) | **18789** | LAN (0.0.0.0) | OpenClaw Gateway | OrbStack subnet + Tailscale |
| Tutoral (VM) | **18791** | LAN (0.0.0.0) | OpenClaw Gateway | OrbStack subnet + Tailscale |

## Model Serving (OMLX / vLLM)

| Service | Port | Address | Notes |
|---------|------|---------|-------|
| vLLM (OMLX) | **8000** | 127.0.0.1 (host loopback) | Host runs OMLX locally |

## Network Addresses

| System | Local IP | OrbStack IP | Notes |
|--------|----------|-------------|-------|
| Host | 192.168.50.233 | 192.168.139.3 | OrbStack virtual interface |
| Alice | 192.168.139.94 | 192.168.139.94 | Pure OrbStack VM |
| Tutoral | 192.168.139.106 | 192.168.139.106 | Pure OrbStack VM |

## SSH Ports

| System | Port | Method | Notes |
|--------|------|--------|-------|
| All systems | **22** | SSH key-based | Standard SSH |
| Alice via OrbStack | `ssh alexlam@Alice@orb` | OrbStack SSH alias | Uses `~/.orbstack/ssh/id_ed25519` |
| Tutoral via OrbStack | `ssh alexlam@Tutoral@orb` | OrbStack SSH alias | Uses `~/.orbstack/ssh/id_ed25519` |

## Rules

- **Port allocation:** Gateway ports increment by 1 (18789, 18790, 18791, ...). Never reuse a port.
- **OMLX:** Always served from host at 127.0.0.1:8000 (loopback), reachable from VMs via 192.168.139.3:8000 on OrbStack subnet.
- **Conflict check:** Before setting a new port, verify with `ss -tlnp` or check this file.
- **Tutoral naming:** Likely meant "Tutorial" — consider renaming the VM if intentional.

## Historical Changes

| Date | System | Old Port | New Port | Reason |
|------|--------|----------|----------|--------|
| 2026-11-25 | Tutoral | 18790 (conflict) | 18791 | Port conflict with host resolved |
