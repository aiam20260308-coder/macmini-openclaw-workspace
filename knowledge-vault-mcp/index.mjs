#!/usr/bin/env -S bun run
/**
 * Knowledge Vault MCP Server — trimmed footprint.
 * 5 tools, ~1.7 KB schemas.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import fs from "fs";
import path from "path";

const VAULT_ROOT = "/Volumes/external/knowledge-vault";
const MAX_FILE_SIZE = 100 * 1024;
const MAX_SEARCH_RESULTS = 50;
const MAX_TREE_ENTRIES = 1000;
const MAX_TREE_DEPTH = 10;

function isExcludedPath(name) {
  if (name.startsWith(".")) {
    if (/^\.vault-passphrase$|^\.DS_Store$|^\.Spotlight-V100$|^\.Trash$/.test(name)) return true;
    if (/^\.obsidian$|^\.git$/.test(name)) return true;
  }
  return false;
}

function resolvePath(basePath, relativePath) {
  if (relativePath === "/" || relativePath === "" || relativePath === undefined) return VAULT_ROOT;
  const resolved = (basePath || VAULT_ROOT).replace(/\/$/, "") + "/" + relativePath.replace(/^\//, "");
  if (resolved.includes("..")) throw new Error("Path traversal not allowed");
  if (!resolved.startsWith(VAULT_ROOT)) throw new Error("Path outside vault: " + resolved);
  return resolved;
}

function listDir(dirPath) {
  return fs.readdirSync(dirPath, { withFileTypes: true })
    .filter(function(e) { return !isExcludedPath(e.name); })
    .map(function(e) { return { name: e.name, type: e.isDirectory() ? "directory" : "file" }; });
}

function globMatch(text, pattern) {
  const regex = pattern.replace(/\.\./g, "\\./\\./").replace(/\*\*/g, "___SS___").replace(/\*/g, "[^/]*").replace(/___SS___/g, ".*");
  return new RegExp("^" + regex + "$").test(text);
}

const server = new McpServer({ name: "knowledge-vault-mcp", version: "1.0.0" });

server.registerTool(
  "list_directory",
  { description: "List directory contents, excluding dotfiles and .obsidian/", inputSchema: z.object({ path: z.string().describe("Vault path (default: '/').").optional().default("/") }) },
  async function(args) {
    var resolved = resolvePath(null, args.path || "/");
    try { await Bun.stat(resolved); } catch { return { content: [{ type: "text", text: "Directory not found: " + resolved }], isError: true }; }
    var entries = listDir(resolved);
    return { content: [{ type: "text", text: entries.map(function(e) { return e.type === "directory" ? "[DIR] " + e.name + "/" : "[FILE] " + e.name; }).join("\n") || "(empty)" }] };
  }
);

server.registerTool(
  "read_file",
  { description: "Read file content. Supports head/tail line limits.", inputSchema: z.object({ path: z.string().describe("Vault file path"), head: z.number().describe("First N lines").optional().nullable(), tail: z.number().describe("Last N lines").optional().nullable() }) },
  async function(args) {
    var resolved = resolvePath(null, args.path);
    try { await Bun.stat(resolved); } catch { return { content: [{ type: "text", text: "File not found: " + resolved }], isError: true }; }
    try { var content = fs.readFileSync(resolved, "utf8"); var lines = content.split("\n"); if (args.head !== null && args.head !== undefined && args.head >= 0) return { content: [{ type: "text", text: lines.slice(0, args.head).join("\n") }] }; if (args.tail !== null && args.tail !== undefined && args.tail >= 0) return { content: [{ type: "text", text: lines.slice(-args.tail).join("\n") }] }; return { content: [{ type: "text", text: content }] }; } catch (err) { return { content: [{ type: "text", text: err.message }], isError: true }; }
  }
);

server.registerTool(
  "search_files",
  { description: "Search file paths by glob pattern.", inputSchema: z.object({ path: z.string().describe("Start directory (default: '/').").optional().default("/"), pattern: z.string().describe("Glob pattern (e.g., '*.md')."), excludePatterns: z.array(z.string()).describe("Exclude patterns.").optional().default([]) }) },
  async function(args) {
    var resolved = resolvePath(null, args.path || "/");
    var results = [];
    function walk(dirPath) {
      var entries = fs.readdirSync(dirPath, { withFileTypes: true });
      for (var i = 0; i < entries.length; i++) {
        var entry = entries[i];
        if (isExcludedPath(entry.name)) continue;
        var fullPath = dirPath + "/" + entry.name;
        if (args.excludePatterns && args.excludePatterns.some(function(rx) { return new RegExp(rx).test(fullPath); })) continue;
        if (entry.isDirectory()) { walk(fullPath); } else { var relativePath = fullPath.replace(VAULT_ROOT + "/", ""); if (globMatch(entry.name, args.pattern) || globMatch(relativePath, args.pattern)) { results.push(fullPath); if (results.length >= 50) return; } }
      }
    }
    walk(resolved);
    return { content: [{ type: "text", text: results.join("\n") || "(no matches)" }] };
  }
);

server.registerTool(
  "search_content",
  { description: "Search file content across markdown files.", inputSchema: z.object({ pattern: z.string().describe("Search pattern (regex).") }) },
  async function(args) {
    var results = [];
    var regex = new RegExp(args.pattern, "i");
    function searchDir(dirPath) {
      var entries = fs.readdirSync(dirPath, { withFileTypes: true });
      for (var i = 0; i < entries.length; i++) {
        var entry = entries[i];
        if (isExcludedPath(entry.name)) continue;
        var fullPath = dirPath + "/" + entry.name;
        if (entry.isDirectory()) { searchDir(fullPath); } else if (entry.name.endsWith(".md")) { try { var content = fs.readFileSync(fullPath, "utf8"); var lines = content.split("\n"); for (var j = 0; j < lines.length; j++) { if (regex.test(lines[j])) { results.push({ path: fullPath, line: j + 1, context: lines.slice(Math.max(0, j - 2), Math.min(lines.length, j + 3)).join("\n") }); if (results.length >= 50) return; } } } catch { } }
      }
    }
    searchDir(VAULT_ROOT);
    var output = results.length === 0 ? "(no matches)" : JSON.stringify(results.map(function(r) { return { path: r.path, line: r.line, context: r.context.substring(0, 200) }; }), null, 2);
    return { content: [{ type: "text", text: output }] };
  }
);

server.registerTool(
  "read_multiple_files",
  { description: "Read multiple files. Failed reads don't abort.", inputSchema: z.object({ paths: z.array(z.string()).describe("File paths.") }) },
  async function(args) {
    var results = [];
    for (var i = 0; i < args.paths.length; i++) {
      var filePath = args.paths[i];
      try { var resolved = resolvePath(null, filePath); results.push({ path: filePath, success: true, content: fs.readFileSync(resolved, "utf8").substring(0, 5000) }); } catch (err) { results.push({ path: filePath, success: false, error: err.message }); }
    }
    return { content: [{ type: "text", text: JSON.stringify(results, null, 2) }] };
  }
);

async function main() {
  var transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Knowledge Vault MCP Server running");
}
main().catch(function(err) { console.error("Failed:", err); process.exit(1); });
