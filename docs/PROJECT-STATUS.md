# Project status and handoff (updated 2026-12-01, launch simplification)

Read this first in a new chat, on any computer. Repo: https://github.com/nilay-goyal/LanguageLearningApp (branch `master`). The 2026-12-01 launch work is committed and pushed. The new API is still not deployed.

**Starting on a new computer:** `git clone`, then `cd extension && npm install` and `cd ../api && npm install`. Secrets are NOT in the repo: `api/.dev.vars` and `.env` are gitignored; recreate them from the user's own key storage and never ask for keys in chat. The research folder `drive-download-20261025T195840Z-1-001/` is in the repo.

## 1. What the product is
Chrome extension (WXT + Preact, MV3) that progressively replaces English subtitles with French or Spanish on Netflix, Prime Video, Crave and (beta) YouTube. A Cloudflare Worker + D1 API translates lines (OpenAI, `gpt-6.1-terra`, cached per language, episode and line hash). The learning engine is the "S6r speed limit" from the user's research.

Launch scope (decided 2026-12-01): free only, no game layer, no characters, no accounts. The designs for this are in `design/handoff/` (V8 to V10, older) and the V18 set the user supplied (`~/Downloads/simplify-handoff`, not in the repo). Later features (monsters, eggs, coins, friends, wardrobe, quests, Pro, sign-up) exist as code or designs but are off behind `FEATURES` in `extension/src/config.ts`.

## 2. Locked decisions
- Languages: French and Spanish live. Japanese, Italian, Korean, German, Portuguese, Hindi are greyed "Soon"; tapping one records interest. Services: Netflix ready, Prime Video and Crave "need English subtitles", YouTube is a beta ("some videos"), Disney+, Max and Apple TV+ are greyed "Soon" chips that record interest.
- Interest is counted anonymously on the server (`POST /v1/interest`, table `interest`, one counter per kind, id and day, nothing identifying). It is also kept locally in `progress.waitlist` (`svc:<id>` for services).
- No per-user limit. The Worker keeps a daily overall cap (`DAILY_BUDGET_USD`, 15 for now; the user will raise it). Translations are cached per `(version, lang, video, hash)` with no user in the key, so the same episode is translated once for everyone. Over the cap, captions stay in English.
- The public (no invite code) version: `api/src/auth.ts` treats a request with no token as the "public" caller. Public callers can translate, look up and report; they cannot send usage events or grading (study only). Public requests are rate limited per address by a Cloudflare binding (`RATE_LIMITER` in `api/wrangler.toml`); nothing about the address is stored.
- Permissions: `storage` and the five hosts only. No alarms, notifications or identity (nothing at launch uses them). The reminder toggle on the goal card is saved but does nothing yet; when it is built, request notification permission at runtime as an optional permission.
- Tabs at launch: Home, Words, Progress. Progress shows hours watched, level, last 7 days against the 7 before, words met and fading, and the forecast. There is no percentile: nothing on the server knows how much other people watch, so any such number would be made up.
- The forecast target stays at 85%: the curve (`src/onboarding/projection.ts`) tops out at 90%, so the design's "100%" label is not reachable.
- Sign-up is not part of onboarding. It moves to the end card in Phase 6.
- Switching language keeps its confirm dialog (the user asked to keep it).
- Progress is stored per language, one shared streak. Never store subtitle text. Lookup cache keys are hashes.
- Captions copy each service's native caption look. Designed copy and colours are not changed without asking; flag every invented item.
- Operator: Nilay Goyal as an individual, Ontario, Canada. Minimum age 13. Terms and Privacy are plain-language drafts served by the Worker at `/terms` and `/privacy`; a lawyer should read them.
- The tester study (invite codes, `--mode tester`, `welcome.html`, `check.html`, `src/study/`) is left untouched and is not being run.
- Model, spend protection and the Pro price plan are unchanged from before (Pro $5.99/mo or $39.99/yr founding price, 7-day trial, plain Stripe) but Pro is off at launch.

## 3. What is built
**API (`api/`)**: translate, lookup, grade (study), events (study), report, interest, `/privacy`, `/terms`. 86 tests.
**Extension**: onboarding in the popup (5 cards, then How it works), Finish setting up, Home (streak flame, today, next level, fading words, Open or Back to the service), Words (cloud, list, review of fading words), Progress, Settings, language switcher with confirm dialog, milestones (100 words, 7-day streak, level up), subtitle prompt (Prime, Crave), captions with hover card (meaning, Save, I know it, Report), two first-time tips ("Hover this word", then "Hold E"), end card with quick check and close button. 288 unit tests.
**Build folder** is `extension/build/` (not hidden): `chrome-mv3` (store), `chrome-mv3-dev` (gallery and dev panel, used by e2e), `chrome-mv3-preview` (Pro and accounts on), `build-test/` for the tester test build.
**Store assets** are in `store/assets/` (icon, 5 screenshots at 1280x800, 440x280 tile), the extension icons in `extension/public/icon/`, and the listing text in `store/listing.md`.

## 4. Verified, and not
Verified: unit tests, typecheck, the accessibility spec (axe finds no violations on the new screens), the onboarding, popup and gallery e2e specs, the Netflix e2e spec (see section 6), and the API with the local test database.
Not verified:
- Real Netflix, Prime and Crave playback with the extension (the fake-page tests pass; Netflix was watched earlier; Prime and Crave were never watched end to end; ad detection on Prime and Crave is a stub that always says "no ad").
- YouTube: the extension loads and plays on the real site, but in an automated browser YouTube returned empty caption files, so no captions arrived. It is shipped as a beta. The user should try a few real videos in their own Chrome and report; if it fails, set YouTube back to "Soon" (`src/onboarding/cards.tsx` `SERVICES`, `src/popup/Settings.tsx`).
- The end card keeping clear of Netflix's own Next episode and Skip buttons (it sits top right, at a fixed height, and keeps the bottom 190px clear) has not been checked against Netflix's real layout.
- The "Back to Netflix" button (finds an open tab for the service) has not been tried in a real browser.
- A deployed API: none of the new API code is deployed.

## 5. Open, needs the user
1. **Deploy the API** (`cd api && npm run deploy`), then apply `api/schema.sql` to the remote D1 (`wrangler d1 execute subtitle-learning --remote --file=schema.sql`). Also confirm `CONTACT_EMAIL` is set. Only on the user's explicit go-ahead.
2. Chrome Web Store dashboard: privacy policy and terms URLs (in `store/listing.md`), contact email verification, trader declaration, data disclosure, permission reasons, upload of `extension/build/subtitle-learning-extension-1.0.0-chrome.zip` and the store assets.
3. A lawyer reading `/terms` and `/privacy`. The streaming-service terms and copyright risk of reading subtitle files and caching translated lines is unresolved.
4. Rotate the API keys that were pasted in old chats.
5. Confirm invented items: streak freeze rules, the "Start a streak today" line, the Level card's "We adjust as you go" line, the YouTube beta wording, "Back to Netflix", the end card's close button, the two first-time tips, the data notice on the goal card, the Soon chips list, the icon and promo tile.
6. Pro price, Disney+ account for a spike, Spanish quality gate (model eval plus 2 to 4 native speakers).

## 6. Test commands
Run from `extension/`: `npm test`, `npm run typecheck` (needs the last build to be `development`), `npx wxt build [--mode development|preview|tester]`, `npm run zip`. E2E: `npx playwright test tests/<spec>.spec.ts`. Run the big Netflix spec in shards (`--shard=1/4`), a full parallel run is killed for low memory. `accounts.spec.ts` needs the preview build. After the 2026-12-01 work, the quests, wardrobe and Journey tests in `popup.spec.ts` are skipped (those screens are behind flags). Playwright needs its own Chromium: `npx playwright install chromium`.
API, from `api/`: `npm test`, `npm run typecheck`, `npm run dev`.

## 7. Working rules that have mattered
- Commit and push only when the user asks; never deploy or touch API keys. No Claude attribution anywhere in git (no Co-Authored-By trailer, no "Generated with Claude Code").
- The user's repo `CLAUDE.md` says Claude plans and opencode builds. On 2026-12-01 the user told Claude to build directly in Claude Code for this work. Ask which they want next time.
- Never use claude.ai (the Artifact tool or any web feature). Keep everything in Claude Code and local files.
- Flag every invented item, never change designed copy or colours without asking.
- Preact does not add `px`: use `css()` from `src/ui/css.ts` (a plain `width: 34` is ignored).
- Files can be CRLF. The shell tool strips backslashes and chokes on long heredocs; use Edit or small scripts.
- Chrome extension popup corners cannot be rounded: every full-size screen is square-cornered.

## 8. Where to look
`docs/platforms.md` (per-service findings), `store/listing.md`, `design/handoff/` (older designs), `docs/screen-map.pdf` (the screen map from 2026-12-01, before the simplification), `docs/tester-kit.md`, `docs/reviewer-instructions.md`.
