# Obsidian Plugins Research

## 1. Obsidian Git
**Author:** SilentVoid114  
**Type:** Community Plugin  
**GitHub:** https://github.com/SilentVoid114/ObsidianGit

### Purpose
Version control system for Obsidian vaults using Git.

### Key Features
- **Automatic Backup:** Automatically commits changes to Git on configurable intervals
- **Force Push:** Push to remote repositories (GitHub, GitLab, etc.)
- **Custom Branches:** Create and manage custom branches for experimentaion
- **Sync with Remote:** Pull and push remote repository changes
- **Backup Strategies:** Automatic backups before sync
- **Vault State:** Maintains vault state between syncs
- **Manual Git Commands:** Execute custom Git commands

### Use Case for Knowledge Vault
**CRITICAL** for your setup. Since your vault is on an external drive (`/Volumes/external/knowledge-vault/knowledge-vault/`), Git backing ensures:
- Data protection against drive failure
- Version history of all wiki articles and raw notes
- Ability to revert accidental changes
- Backup to remote (GitHub/GitLab) for offsite storage

### Installation Status
Needs to be installed from Community Plugins within Obsidian.

---

## 2. Defuddle
**Author:** cmcacade  
**Type:** Community Plugin  
**GitHub:** https://github.com/cmcacade/obsidian-defuddle

### Purpose
Deduplication and fuzzy-matching tool for finding and managing duplicate notes.

### Key Features
- **Find Duplicates:** Scan vault for duplicate notes (exact and fuzzy matches)
- **Fuzzy Matching:** Detect similar notes that aren't exact duplicates but cover similar content
- **Merge Suggestions:** Suggest which notes to merge based on content analysis
- **Export Reports:** Generate reports of potential duplicates
- **Bulk Actions:** Delete or merge selected duplicates

### Use Case for Knowledge Vault
**HIGHLY RECOMMENDED** for your vault because:
- As `raw/` notes and wiki articles accumulate, duplicates will naturally occur
- When documents are dropped into `raw/`, similar content may end up in `wiki/` as well
- Prevents "knowledge confusion" where multiple notes cover the same topic
- Helps maintain clean, non-redundant wiki structure

### Installation Status
Needs to be installed from Community Plugins within Obsidian.

---

## 3. Obsidian Clipper (Web Clipper)
**Note:** There's no official "Obsidian Clipper" — this likely refers to one of:
- **Open in Obsidian** (browser extension)
- **MarkDownload** (formerly SingleFile) with Obsidian support
- **Cliver** or similar web-clipping tools

### Most Likely Candidate: "Open in Obsidian" Extension

**Purpose:** Browser extension that lets you clip web pages directly into your Obsidian vault.

### Key Features
- **Web Page Clipping:** Save entire web pages (articles, docs, references) to your vault
- **Full Content:** Preserves text, images, and formatting
- **Auto-Organize:** Can assign notes to specific folders (e.g., `raw/articles/`)
- **Template Support:** Use templates for consistent clipping format
- **One-Click Save:** Bookmarklet or browser extension for instant clipping

### Alternative: "MarkDownload" (SingleFile)
- SingleFile browser extension saves complete web pages as single HTML files
- Can be configured to open in Obsidian or save to vault folder
- Preserves images and assets inline

### Use Case for Knowledge Vault
**ESSENTIAL** for your workflow. This directly enables:
- Dropping web content into `raw/` without manual copy-paste
- Automatic organization into `raw/articles/` or `raw/papers/`
- Your knowledge-bot can then process these clipped articles into wiki entries

### Installation Status
Browser extension needs to be installed in your web browser (Chrome/Firefox).

---

## 4. Obsidian Help
**Note:** This is likely a community plugin or a misnamed plugin.

### Most Likely Candidate: "Obsidian Help" Community Plugin

**Purpose:** Documentation and help system within Obsidian.

### Key Features
- **Help Documentation:** Searchable help about Obsidian features
- **Keyboard Shortcuts:** Reference keyboard shortcuts
- **Plugin Documentation:** Help for each installed plugin
- **Quick Reference:** Cheat sheet for common operations

### Use Case for Knowledge Vault
**OPTIONAL** — useful for onboarding new users or workers who might interact with the vault.

### Installation Status
May already be built-in or available as community plugin.

---

## 5. Obsidian Importer
**Type:** Community Plugin  

### Purpose
Import tools and converters for migrating content from other note-taking apps.

### Key Features
- **Multi-Format Import:** Import from various sources:
  - Evernote notebooks
  - Notion databases (partial)
  - Roam Research exports
  - Joplin notebooks
  - Zettelkasten exports
  - Markdown files
- **Note Structure Preservation:** Maintain folder hierarchy and linking
- **Bulk Import:** Import entire libraries of notes at once
- **Custom Mapping:** Map source formats to Obsidian formats

### Use Case for Knowledge Vault
**USEFUL** if you want to:
- Migrate existing notes from other tools (Notion, Evernote)
- Batch-import reference materials into `raw/`
- Migrate from other Markdown-based systems

### Installation Status
Community plugin — needs to be installed from Community Plugins.

---

## Plugin Priority Ranking for Knowledge Vault

| Priority | Plugin | Reason |
|----------|--------|--------|
| **CRITICAL** | Obsidian Git | Data protection and version control |
| **HIGH** | Obsidian Clipper (Web Clipper) | Enables automated content capture |
| **HIGH** | Defuddle | Prevents duplicate notes as vault grows |
| **MEDIUM** | Obsidian Importer | Useful for migrating existing notes |
| **LOW** | Obsidian Help | Optional, built-in docs exist |

## Recommended Installation Order

1. **Obsidian Git** (install in Obsidian → Settings → Community Plugins → Browse → "Obsidian Git")
2. **Open in Obsidian** (browser extension) or **MarkDownload** (for web clipping)
3. **Defuddle** (install after vault has 10+ notes to see value)
4. **Obsidian Importer** (only if you need to migrate from other tools)
5. **Obsidian Help** (optional, check built-in help first)

## CLI Plugin Management
The Obsidian CLI (v1.12.4+) can manage plugins:
- `obsidian plugins` — list all installed/community plugins
- `obsidian plugin:enable <name>` — enable a plugin
- `obsidian plugin:disable <name>` — disable a plugin

---
*Generated: 2026-11-09*
*For: /Volumes/external/knowledge-vault/*
