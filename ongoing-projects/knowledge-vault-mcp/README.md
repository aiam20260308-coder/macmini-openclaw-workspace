# Knowledge Vault MCP Server

## Goal

Build an MCP (Model Context Protocol) server that exposes the knowledge vault (`/Volumes/external/knowledge-vault/`) as a set of tools available to any agent connected to this gateway.

## Why

Without an MCP server, every agent needs the vault path hardcoded in its AGENTS.md file. With an MCP server, any agent that connects to the vault server gets it automatically — discovery happens at runtime, no manual config needed per agent.

## What It Will Do

The server will expose 4 tools:

- **list_raw()** — list files in the vault's `raw/` directory
- **list_wiki()** — list wiki articles in the `wiki/` directory
- **read_article(name)** — read a wiki article by name
- **query_index()** — read the `_index.md` master index

## Plan

1. Write the MCP server (Node.js or Python, stdio transport)
2. Test it with `openclaw mcp doctor knowledge-vault --probe`
3. Register it with OpenClaw: `openclaw mcp add knowledge-vault`
4. Verify access works from multiple agents

## Vault Location

`/Volumes/external/knowledge-vault/`

Structure:
```
knowledge-vault/
├── raw/           ← source documents (immutable)
├── wiki/          ← processed articles
│   ├── concepts/
│   ├── topics/
│   └── people/
└── _index.md     ← auto-maintained index
```
