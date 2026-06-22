---
name: Metro watcher crashes on pnpm _tmp_ dirs
description: Metro file watcher crashes when pnpm creates _tmp_ dirs during installs
---

## Problem
After running `pnpm add` in the workspace, Metro's FallbackWatcher crashes with `ENOENT: no such file or directory, watch '.../_tmp_XXXX'`. pnpm creates and deletes these temp dirs during install, but Metro registers a watch on them in the brief window they exist.

## Fix
Simply restart the mobile workflow after any pnpm install. The `_tmp_*` dirs are gone by the time Metro starts fresh, so it never tries to watch them.

**Why:** This is a race condition between pnpm's install phase and Metro's initial file crawl.
**How to apply:** Always `restart_workflow("artifacts/mobile: expo")` after any `pnpm add` in the workspace.
