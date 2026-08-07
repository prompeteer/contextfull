---
name: Git sync quirks for this repo
description: How the GitHub remote and gitPush behave here; what broke during a rebase and how it was fixed
---

- Direct pushes to `main` on github.com/prompeteer/contextfull fail via gitPush ("BRANCH_ALREADY_EXISTS", even with force). All syncing goes through the `replit-sync` branch + PR (#1 opened Aug 2026).
- gitPush refuses to publish a branch if the current local branch tracks a different upstream ("current branch already tracks origin/main"). Fix: `git branch --set-upstream-to=origin/replit-sync main` first.
- The GitHub repo keeps the site at repo-root `contextfull/`; the workspace moved it to `artifacts/contextfull/`. Plain merge/rebase of origin/main therefore conflicts badly — a user-initiated rebase left the repo on detached HEAD, wiping the artifact registration and workflow until `git rebase --abort` restored it. Apply upstream copy changes manually to the moved paths instead of merging.
- Re-registering a removed artifact: copy its `.replit-artifact/artifact.toml` to a temp file and call `verifyAndReplaceArtifactToml({ tempFilePath, artifactTomlPath: <absolute path> })` — this restores the artifact and its managed workflow.
