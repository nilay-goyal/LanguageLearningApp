# AGENTS.md

Project context (commands, architecture, conventions) is in `CLAUDE.md`, which is loaded alongside this file via `opencode.json`. This file only covers how you work as the executor.

## Your role: execute PLAN.md

Claude Code writes plans; you implement them. The plan is `PLAN.md` at the repo root (`C:\Users\User4324\Desktop\Github\LanguageLearningApp\PLAN.md`).

1. Read `PLAN.md` fully before editing anything. Do the steps in order, using the file paths and function names it gives.
2. Stay inside the plan. If a step is wrong, impossible, or needs something not listed (a new dependency, a design decision, an invented UI item), stop and say so instead of improvising.
3. Run the plan's test command when done, and report the real output. If tests fail, say so; do not mark the work done.
4. Do not commit, push, deploy (`wrangler deploy`), or touch `.dev.vars`/`.env`/API keys. Leave changes uncommitted for the user to review.
5. Do not edit `PLAN.md` or `CLAUDE.md`. Finish with a short summary: files changed, test result, anything skipped.

Use the `build` agent for this (the config defaults to `plan`, which cannot edit).
