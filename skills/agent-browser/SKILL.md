<!-- observed: 2026-12-02 | status: active -->

# agent-browser — Browser Automation via CLI

Controls a Chromium-based browser via the **external `agent-browser` CLI binary** (Homebrew, `/opt/homebrew/bin/agent-browser`, v0.45.0).

**CRITICAL: This is NOT OpenClaw's built-in browser tool.** This is a separate, external browser automation tool installed from the Vercel Labs repository (vercel-labs/agent-browser). Never substitute this with OpenClaw's built-in browser API.

## Prerequisites

- `agent-browser` installed via Homebrew: `/opt/homebrew/bin/agent-browser` (v0.45.0)
- Chrome installed at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`

## Key Commands

```bash
# Check browser status
agent-browser doctor

# Open a URL
agent-browser open https://example.com

# Take a snapshot (see page elements)
agent-browser snapshot -i

# Click an element
agent-browser click @e3

# Fill a form field
agent-browser fill @e20 "some text"

# Type text into a field
agent-browser type @e20 "more text"

# Select from a dropdown
agent-browser select @e25 "option value"

# Screenshot
agent-browser screenshot screenshot.png

# Read page text
agent-browser get text @e10

# Evaluate JavaScript
agent-browser eval "document.title"

# List tabs
agent-browser tab list

# Cookie management
agent-browser cookies get
agent-browser cookies set --curl cookies.txt

# Storage management
agent-browser storage session set key value

# Session management
agent-browser session
agent-browser session list

# Authentication profiles
agent-browser auth save mylogin --url https://example.com --username user --password pass
agent-browser auth list

# Save/load browser state (cookies, localStorage, etc.)
agent-browser state save
agent-browser state load

# PDF output
agent-browser pdf output.pdf

# Downloads
agent-browser download selector /path/to/file

# Network inspection
agent-browser network requests
agent-browser network har start

# Console/errors
agent-browser console
agent-browser errors

# Accessibility audit
agent-browser a11y

# Connect to existing Chrome instance via CDP
agent-browser connect 127.0.0.1:9222

# Close browser
agent-browser close
```

## Operating Loop

### 1. Check browser state before acting

```bash
agent-browser doctor              # availability
agent-browser profiles            # profile state
agent-browser session             # current session
```

### 2. Open a URL

```bash
agent-browser open https://example.com
```

### 3. Snapshot to find elements

```bash
agent-browser snapshot -i         # see page elements with refs like @e1, @e2
```

- **Store refs** — they change on every page load. Fresh snapshots required before each interaction.
- Key insight: agent-browser dynamically generates DOM refs on every page load; fresh snapshots must be taken before each interaction

### 4. Act with refs from latest snapshot

```bash
agent-browser click @e3
agent-browser fill @e20 "value"
agent-browser type @e20 "text"
```

- Use the same tab/session for follow-up actions
- After navigation or form submission, snapshot again before next action

## Form Filling (see browser-form-filling skill)

### Standard workflow

1. **Take snapshot**: `agent-browser snapshot -i`
   - Returns element refs (e.g., `@e3`) needed for form fields
   - **Store refs in a variable** — they change on every page load

2. **Fill the form**: `agent-browser fill @e20 "value"`

3. **Verify the fill**: Take a new snapshot to confirm fields were populated

### Time input spinbuttons

`<input type="time">` spinbuttons (roles `spinbutton`) reject `fill` with "malformed_value: expected HH:MM or HH:MM:SS". Each spinbutton (Hours, Minutes, AM/PM) is a separate element. For these fields, use `agent-browser click` on the spinbutton arrows to increment/decrement, or type via keyboard simulation (`agent-desktop press`) since focus is unreliable. **Do NOT attempt `fill` on spinbutton time fields.**

### Angular Material pages (Google Cloud Console, Gmail settings)

Pages using Angular Material framework (`console.cloud.google.com`, `mail.google.com`) reject programmatic form value setting. Instruct the user to manually fill the form fields on their screen, then click "Create" or "Save."

**Fallback: JavaScript evaluate**

```bash
agent-browser eval "element.value = 'text'; element.dispatchEvent(new Event('input', {bubbles: true}));"
```

## Stale Ref Recovery

If an action fails with a missing or stale ref:

1. Snapshot again (`agent-browser snapshot -i`)
2. Find the current visible control
3. Retry once with the new ref
4. If the UI moved to a blocker state, report the blocker instead of looping

## Debugging

- Network failures: `agent-browser network requests`
- Console errors: `agent-browser errors`

## Known Issues from 2026-12-02 Attempt

- Chrome connection to `--remote-debugging-port=9222` failed repeatedly — processes killed/timed out before port bound
- Tried `nohup` + extended `sleep` waits — Chrome never exposed the debugging API
- **Key insight**: The agent-browser dynamically generates DOM refs on every page load; fresh snapshots must be taken before each interaction
- **Connection strategy for next session**: Start with `ps aux | grep "Google Chrome" | grep -v grep` to clear stale processes, then launch Chrome with `--remote-debugging-port=9222` and `--user-data-dir` pointing to the real profile (not a temp directory)

## Relevant Skills

- `browser-automation` — operating loop, tab management, stale ref recovery
- `browser-form-filling` — form filling procedure, time spinbutton handling, Angular Material workaround
- `agent-desktop` — desktop automation fallback (snapshot → ref → click/type)
- `browser-angular-material-bypass` — JS injection for Angular Material Shadow DOM validation issues
- `chrome-role-mismatch` — when Chrome accessibility tree exposes inputs as `role=link` or `role=button` instead of editable

## Path References

- agent-browser CLI: `/opt/homebrew/bin/agent-browser` (v0.45.0)
- Chrome executable: `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`
- User's Chrome profile: `/Users/alexlam/Library/Application Support/Google/Chrome`
- Debug port: `9222`
