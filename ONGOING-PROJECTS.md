# Ongoing Projects

Active projects I'm working on. Files under this directory can be modified without confirmation for each individual execution.

## Projects

### 1. Knowledge Vault (MCP Server)
**Status:** Planning
**Location:** `/Users/alexlam/.openclaw/workspace/ongoing-projects/knowledge-vault-mcp/`

Building an MCP server for multi-agent knowledge vault access.

**Goals:**
- Expose `list_raw()`, `list_wiki()`, `read_article(name)`, `query_index()` tools
- Register with OpenClaw: `openclaw mcp add knowledge-vault`
- Enable automatic discovery across all agents on the gateway

**Steps:**
1. Design the server architecture (Node.js or Python)
2. Implement the 4 tools
3. Test with `openclaw mcp doctor`
4. Register and verify across agents

**Vault location:** `/Volumes/external/knowledge-vault/` (read-only source, MCP server exposes it)

---

## How to Use

When starting a new project:
1. Create a folder here: `ongoing-projects/<project-name>/`
2. Add a `README.md` with goals and steps
3. Update this file with a project entry

When the project completes or is archived:
- Move the folder to `archived-projects/`
- Update this file with status "completed" or "archived"
