<!-- observed: 2026-11-27 | status: active -->

# agent-desktop — Desktop Automation Skill

Controls the macOS desktop via Vercel Labs' agent-desktop CLI (installed v1.3.1).

## Prerequisites (macOS 27)

1. **Accessibility** grant: System Settings > Privacy & Security > Device Control and Data Access — add Terminal/iTerm (the launcher).
2. **Screen Recording** grant: System Settings > Privacy & Security > Screen Recording — add Terminal/iTerm.
3. **Automation**: May show `unknown` until System Events processes the grant.

Verify from a live Terminal session: `agent-desktop status`

## Architecture: MCP bridge (already installed)

agent-desktop runs via a **launchd-managed MCP bridge** that auto-starts when you log in.

- **Bridge script**: `/tmp/mcp-bridge-proper.sh`
- **LaunchAgent**: `~/Library/LaunchAgents/io.agent-desktop.mcp.plist`
- **Message queue**: `/tmp/mcp_queue/` (JSON-RPC commands via command files)
- **Auto-start**: Runs on login, stays alive, no manual setup needed

When you need desktop operations, write a JSON-RPC command file to `/tmp/mcp_queue/cmd_NNN.json` and read the response from `/tmp/mcp_queue/resp_TIMESTAMP.json`.

## Key Commands (use full path)

```bash
# Check status (from live Terminal)
~/local/bin/agent-desktop status

# Check permissions (from live Terminal)
~/local/bin/agent-desktop permissions --guide

# List all windows and apps
~/local/bin/agent-desktop list-windows

# Snapshot focused element (Terminal)
~/local/bin/agent-desktop snapshot

# Snapshot a specific app by window ID
~/local/bin/agent-desktop --window w-XXX snapshot

# Find UI elements
~/local/bin/agent-desktop find <role>:<text>

# Click an element (uses ref from snapshot)
~/local/bin/agent-desktop click @refID

# Type text into focused element
~/local/bin/agent-desktop type --element @refID "text"

# List available surfaces (window, menu, sheet, etc.)
~/local/bin/agent-desktop list-surfaces

# Get element info
~/local/bin/agent-desktop get-info --element @refID

# Check version
~/local/bin/agent-desktop version
```

## The Snapshot/Ref Loop

Standard workflow for UI interaction:

1. `agent-desktop snapshot --app <AppName>` — get JSON with `@ref` IDs (e.g., `@s8f3k2p9:e5`)
2. `agent-desktop click @s8f3k2p9:e5` — click using the ref
3. If the ref is stale (UI changed), snapshot again and pick a fresh ref

Refs are snapshot-scoped. A bare `@eN` without a snapshot ID is rejected.

## Supported Surface Types

window, focused, menu, menubar, sheet, popover, alert, dock, menu-bar-extras

## Security Gating

- **This skill must never be activated ambiently.** Only through explicit user request.
- Permissions granted per-launcher (Terminal/iTerm), not system-wide.
- Do not use for autonomous surveillance. All actions require explicit trigger.

## Constraints

- Binary at `~/local/bin/agent-desktop` (no sudo, user-space only).
- Helper at `~/local/bin/agent-desktop-macos-helper`.
- Global options go before the command: `agent-desktop --window ID snapshot`.
- Path must be full (`~/local/bin/agent-desktop`) or `~/local/bin` must be in PATH.

## State Root

Initializes on first run. Directory: `~/.agent-desktop/`
