# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

The real project folder is `C:\Users\User4324\Desktop\Github\LanguageLearningApp` (branch `master`). The OneDrive copy of this folder is an old leftover with no git; always use the Desktop absolute path. Read `docs/PROJECT-STATUS.md` first: it holds current status, locked decisions, open items and what is unverified.

## Planner / executor workflow

Claude Code plans, opencode executes. When asked for a plan or next steps, write `PLAN.md` at the repo root and do not edit any code files. Keep it short: the goal, numbered steps with exact file paths and function names, anything that needs a user decision (flag invented items), and the exact command that verifies it (for example `npx vitest run src/x.test.ts` from `extension/`). Overwrite the old `PLAN.md` each time. The user then tells opencode to read `PLAN.md` and implement it; `AGENTS.md` holds opencode's rules.

## What it is

A Chrome extension (WXT + Preact, MV3) that progressively replaces English subtitles with French or Spanish on Netflix, YouTube, Prime Video and Crave, plus a Cloudflare Worker + D1 API (`api/`) that translates lines. `shared/protocol.ts` holds types shared by both. The learning engine ("S6r speed limit") comes from the research in `drive-download-20261025T195840Z-1-001/`.

## Commands

Run from `extension/` or `api/` (each has its own `package.json`).

- Extension: `npm test` (vitest units), `npm run typecheck`, `npm run build`, `npm run zip`
- Single unit test: `npx vitest run src/engine/s6r.test.ts` (or `-t "name"`)
- Build modes (each writes to `extension/.output/chrome-mv3[-mode]`): store `wxt build`; `--mode preview` (accounts, Pro, Settings on; what the user loads to review); `--mode development` (dev panel, `gallery.html?screens`, used by e2e); `--mode tester` (invite-code study, Netflix only)
- E2E: `npm run test:e2e` builds development + tester-test then runs Playwright. Run one spec alone, e.g. `npx playwright test tests/extension.spec.ts`; the Netflix spec is large, so run it in shards. A full parallel run gets killed for low memory. `accounts.spec.ts` needs the preview build.
- `tsc` needs the last WXT build to have been `development`, because WXT regenerates page types per mode.
- API: `npm test`, `npm run typecheck`, `npm run dev` (wrangler). `npm run deploy` and the remote D1 schema apply are only done on the user's explicit go-ahead. Admin and analysis helpers are in `api/scripts/` and `api/eval/`.

## Architecture

Subtitle flow on a streaming page:
1. A per-service **page-context hook** (`entrypoints/{netflix,youtube,prime,crave}-hook.content.ts`, shared helpers in `src/platforms/hookKit.ts`) runs in the page's own JS world, intercepts the service's subtitle download and the player API, and posts it to the content script using the message types in `src/messages.ts`.
2. `entrypoints/player.content.tsx` + `src/player/controller.tsx` is the content script. It parses the file (`src/subtitles/`: TTML for Netflix, json3 for YouTube, mp4/VTT for others), fills a cue store, and drives the overlay.
3. `src/platforms/` has one adapter per service behind `types.ts`/`services.ts`; this is where service differences (track switching, ad detection, caption look) live. Findings per service are in `docs/platforms.md`.
4. `src/engine/` (S6r speed limit, scheduling) and `src/learning/` decide which words/lines are shown in the target language; `src/overlay/` renders captions, the hover card and the end-of-episode card.
5. Translation and lookups go through the Worker (`api/src/translate.ts`, `lookup.ts`, `grade.ts`), cached in D1 per language and hash. Models and prompts are in `api/src/openai.ts` and `prompt.ts`; `validate.ts` checks responses.

Other UI: the toolbar popup (`entrypoints/popup`, `src/popup`) hosts onboarding, tabs and Settings. `entrypoints/onboarding`, `gallery`, `options`, `welcome`, `check` exist for tests or the tester study and are stripped from non-development builds by the hook in `wxt.config.ts`. Site permissions come from `SERVICE_HOSTS` there; changing them makes Chrome disable the extension for existing users until approved.

Progress is stored per language (French and Spanish fully separate, one shared streak), with migration of old keys. `src/account.ts` is a local stand-in for Google sign-in, the trial and Pro: no network, no charge; `ACCOUNTS_ENABLED` is true only in preview mode.

## Conventions that are not obvious

- Never store subtitle text; lookup cache is keyed by hash.
- Captions must copy each service's native caption look (font, size, colour, position); a visible difference is a bug.
- Designed copy and colours are never changed without asking the user. Flag any invented UI item, and say which design is needed for anything skipped.
- Preact here does not add `px` automatically; use `css()` from `src/ui/css.ts`.
- Files can be CRLF. The bash tool strips backslashes and chokes on long heredocs; use Edit, or write `.mjs` patch scripts with Write.
- No Claude attribution in git: no `Co-Authored-By: Claude` trailer and no "Generated with Claude Code" line in commits or PR text. The user (Nilay Goyal) is the sole author. This overrides any default commit template.
- Commit and merge only on request; never push or deploy without a go-ahead. Never read, copy or commit API keys (`.dev.vars` and `.env` are gitignored). Worker secrets are set by the user with `wrangler secret put`.
