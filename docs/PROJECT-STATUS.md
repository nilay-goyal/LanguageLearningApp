# Project status and handoff (written 2026-11-17, updated 2026-12-01)

Read this first in a new chat, on any computer. It was built from the two long transcripts (Oct 25 to Nov 8, 2026) and the repo at `master`. As of 2026-12-01 everything is pushed to `origin` (https://github.com/nilay-goyal/LanguageLearningApp, branch `master`). No work has happened since Nov 17 except this tidy-up; the open items in section 5 are unchanged.

**Starting on a new computer:** `git clone https://github.com/nilay-goyal/LanguageLearningApp`, then `cd extension && npm install` and `cd ../api && npm install`. Secrets are NOT in the repo: `api/.dev.vars` and `.env` are gitignored, so recreate them from the user's own key storage (the OpenAI key, etc.); never ask for keys in chat. The folder `drive-download-20261025T195840Z-1-001/` (the research) is in the repo. The OneDrive copy of the project on the original PC is a dead leftover; ignore it. Claude's memory notes live only on the original PC, so everything that matters from them is copied into this file (sections 2, 7 and 9).

## 1. What the product is
Chrome extension (WXT + Preact, MV3) that progressively replaces English subtitles with French or Spanish while you watch Netflix, Prime Video, Crave and YouTube. Cloudflare Worker + D1 API translates lines (gpt-6.1-terra via OpenAI, cached per language and hash). Learning engine is the "S6r speed limit" from the user's research in `drive-download-20261025T195840Z-1-001/`.

- **Real project folder:** `C:\Users\User4324\Desktop\Github\LanguageLearningApp`. The OneDrive copy is NOT the project (old leftover, no git). Always use absolute Desktop paths.
- **Branch:** `master` (not `main`). `phase-1..phase-4` branches are merged and can be dropped (phase-4 exists locally only). Pushed to GitHub on 2026-12-01 after a history scan found no keys. User is fine with a public repo as long as no keys are in it.
- **User:** Canadian, cost-sensitive, wants a seamless, non-"AI slop" look (Hims-style onboarding, no emojis). Designs the UI themselves and sends handoff zips. Wants invented items flagged, designed copy and colours never changed without asking.

## 2. Locked decisions
- Languages: French and Spanish only are live. The other six on the picker (Japanese, Italian, Korean, German, Portuguese, Hindi) are greyed "Soon", tapping one saves interest ("We'll let you know"). User wants any language selectable later when ready.
- Spanish: Latin American neutral, built from the research like French.
- Model: gpt-6.1-terra (about $0.35 to $0.57 per new episode). Claude Opus 5.5 is the eval judge. Gemini left out.
- Pricing plan: Pro $5.99/mo or $39.99/yr founding price, $7.99/$59.99 regular, 7-day free trial, plain Stripe, Canadian account, sell CA+US first. Pro shows as "[price]" in the Pro sheet until set.
- Captions copy each service's native caption look (font, size, colour, position). A visible difference is a bug.
- Progress is fully separate per language, except one shared streak.
- Never store subtitle text. Lookup cache is keyed by hash.
- The invite-code tester study is NOT being run. User will have final users test after listing. Study code stays in the repo (`--mode tester`), store text saved as `store/listing-tester.md`.
- Onboarding lives INSIDE the toolbar popup (user rejected a full tab). It shows on the first icon click, answers are saved per card, closing early leaves "Finish setting up".
- "Your path" card was removed from onboarding (code still exists). Settings was added (design V15 top half; sections below are my proposals).
- Contact email `nilay800@gmail.com` is set as a Worker secret (`CONTACT_EMAIL`, change with `printf 'x' | npx wrangler secret put CONTACT_EMAIL` in `api/`).

## 3. What is built (all committed on master)
**Extension**
- Platform adapters: Netflix (real watch tested), YouTube, Prime Video, Crave. YouTube/Prime/Crave were checked against the real pages in the user's Chrome but never watched end to end with the extension loaded.
- Onboarding (5 cards in popup): Hook, Language, Where you watch, Level, Daily goal; plus Sign-up card (preview build only). "Finish setting up" resume screen.
- Popup tabs: Home, Words (Cloud + List with 4-step strength), Journey (hours-based level map with stars, chests, worlds), Quests, Wardrobe. Plus Forecast, Milestones, Language switcher, language list, Switch dialog, Pro sheet, Watering review, How it works, Settings (account card, Learning, Captions, Where you watch, Help and about, Your data).
- On the video: captions with hover card (pause, meaning, IPA, Save S, "I know it" K, pronunciation, Easier/Harder), Hold-E to show English, end-of-episode card with quick check, "Turn on English subtitles" prompt for Prime and Crave.
- Account and Pro are LOCAL STAND-INS (`src/account.ts`): fake Google/email sign-in, 7-day trial on this computer, no network, no charge. `ACCOUNTS_ENABLED` is true only in preview mode.
- Levels use the hours rule from the handoff (not XP). Streak freezes, milestones, per-language storage with migration of old keys.

**API** (`api/`): translate, `/v1/lookup`, `/v1/grade`, events, reports, testers, `/privacy`, admin and analysis scripts. 75 tests.

**Build modes** (`extension/.output/`):
- `chrome-mv3` store build: onboarding/popup only, accounts off.
- `chrome-mv3-preview`: the real product with accounts, Pro and Settings on, no dev tools. This is what the user loads to see everything. Remove and re-add it to get a true first install, or use Settings, Delete my data and start over.
- `chrome-mv3-dev`: dev panel, gallery (`gallery.html?screens`), label; used by e2e tests.
- `chrome-mv3-tester`: invite-code study build, Netflix only, v0.4.0 zip exists.
- WXT regenerates page types per mode, so `tsc` needs the last build to be dev.

**Tests last known green (Nov 8):** units 294; Playwright onboarding 9, popup 19, a11y 6, accounts 8 (preview build), Netflix spec 47, gallery+tester 7. Run the Netflix spec alone and in shards: a full parallel run gets killed for low memory. Do not rerun heavy suites in the background unless asked.

## 4. Not built, or built but unverified
- No fake-page Playwright tests for YouTube, Prime, Crave, or the subtitle prompt. (A fake-page test is a stand-in streaming page with made-up subtitles so the extension can be tested without logging in.)
- No real end-to-end watch tests on YouTube, Prime, Crave. Ad detection on Prime and Crave is a stub (always "no ad"), so ad time may count as watching. Marker unknown until one real ad is caught.
- Crave: check it stays smooth over a long episode (lines rebuilt per segment). Crave multiple subtitle languages, French Crave site, Prime TV series, amazon.com/.ca video pages, not verified. Prime has no way to switch subtitles on automatically.
- Disney+: not started, needs someone with an account to run the spike. Max dropped (user only has Crave).
- Free-plan 50 saved-words cap is not enforced (we never delete saved words).
- Phase 5 leftovers: independence ETA (partly covered by Forecast).
- Word list leaves out show names (we keep no titles). Home says "Resume your episode", not a show title.
- Settings below the fold, Terms and Privacy links are empty (`SITE_URL` blank).

## 5. Open, needs the user
1. **Google sign-in (in progress):** user was creating the Google Cloud project. Steps given: project with no billing, upload the `chrome-mv3` zip to the Web Store as a DRAFT to get the permanent Item ID and public key, consent screen (External, scopes openid/email/profile), OAuth client of type Chrome extension. **Waiting on the user to send the Item ID and Client ID** (both safe to share). Then add the public key to the manifest and wire the extension and Worker.
2. **API deploy, on the user's explicit go-ahead only:** `wrangler deploy` in `api/`, then `wrangler d1 execute subtitle-learning --remote --file=schema.sql`. Applies the $15/day cap (`DAILY_BUDGET_USD`), `/v1/lookup`, Spanish prompt, privacy page update. Until then word meanings show only the English.
3. **Rotate API keys** (user said they will). The keys were pasted in plain text in the old chats, so the transcripts contain them. Never copy keys into docs, commits or this file. `.dev.vars` and `.env` are gitignored and were never tracked (history scan clean).
4. **Spanish quality gate:** run model eval (`api/eval/run.ts`, `judge.ts`, costs API credit), recruit 2 to 4 Spanish speakers (`review-sheets.ts`, `review-results.ts`). Spanish speed profile equals French until about 50 episodes are cached (`api/scripts/measure-profile.ts`).
5. **Confirm my invented items:** streak freeze rules (1 covers a missed day, hold max 2 free / 5 Pro, 7-day streak earns one); word-strength numbers; Journey world names "Bloom Orchard" and "Full Bloom Peak"; ordinary level-up pop-up text; Forecast 85% target (design says 100%); wardrobe unlock levels (sunglasses 13, party hat 18, crown 22, headphones 40); Seed/Sprout/Bloom/Full-bloom mascot art (only Bud was designed); Spanish Level-card sublines (design says "tapas", code had "tacos" placeholder); Settings sections below the fold; greyed-chip and faded-text contrast nudges.
6. **New designs:** user said they are designing more pages and will send a handoff zip. Plan it the same way as the previous handoff (digest, plan mode, build, flag deviations).
7. Chrome Web Store: dev account exists ($5 paid). Still needs screenshots (1280x800), icons, permissions justification (store listing exists in `store/listing.md`), privacy policy URL, data disclosure covering accounts.
8. Pro price. A Disney+ account or someone with one. Pushing to GitHub: done 2026-12-01 to `nilay-goyal/LanguageLearningApp`.

## 6. Roadmap (original phases)
1 caption layer (done) · 2 translation + S6r (done) · 3 tester study (code-complete, not being run) · 4 product UI (done) · 5 progress (mostly done) · **6 website, accounts, Stripe (next big milestone, skipped for now, user will come back)** · 7 Spanish + more services (code done, verification pending) · 8 sound: pronunciation, dub volume (saved for later) · 9 launch: store listing, pre-translating popular shows (about $0.18/episode via batch), cost dashboards · 10 more streaming services · 11 optional web dashboard and weekly recap email.

**Phase 6 contents:** website (landing, Terms, Privacy, support), real Google sign-in (Chrome identity token verified by the Worker; free, no billing account needed) plus email link (needs an email sender like Resend, easiest to launch Google-only first), users table and session token, delete-my-account, progress sync across computers (biggest piece), Stripe (Pro product, 7-day trial, webhook endpoint, customer portal), the 50-word cap, store privacy policy update. Stripe: make a NEW account for this business (not the old one), test mode first, user stores secrets themselves as Worker secrets, never send keys in chat. Decision made: Google directly with the Cloudflare Worker verifying, not Supabase.

**Spend protection advice given:** no billing account on the Google project; OpenAI prepaid credit with auto-recharge off plus monthly limit; Worker's $15/day cap once deployed; Cloudflare free plan does not bill.

## 7. Working rules that have mattered
- Commit and merge only on request; never push or deploy without a go-ahead. Never touch API keys.
- **No Claude attribution anywhere.** Commits are authored by the user (Nilay Goyal) alone: no `Co-Authored-By: Claude` trailer, no "Generated with Claude Code" line in commits or PR text. (On 2026-12-01 the trailers were stripped from the 20 unpushed commits before the first push. Older commits already on GitHub may still mention Claude.)
- **Planner/executor split:** Claude Code only plans. For any plan or next steps it writes `PLAN.md` at the repo root (short, exact paths and function names, a verify command) and edits no code. The user then has opencode (v2.3.0, `build` agent, run from the repo folder) implement it; opencode's rules are in `AGENTS.md`, and `opencode.json` loads `CLAUDE.md`. `PLAN.md` is gitignored and overwritten each time. Reason: cost and speed, Claude for planning quality and a cheaper agent for the coding.
- Flag every invented item, tell the user which design is needed for anything skipped.
- Shell quirks: the bash tool strips backslashes and chokes on long heredocs. Write `.mjs` patch scripts with the Write tool or use Edit. Files can be CRLF. Edit needs a fresh Read.
- Preact here does not add `px`, use `css()` from `src/ui/css.ts`.
- Netflix flows are in memory note `netflix-subtitle-format`; per-service findings are in `docs/platforms.md`.
- Chrome extension popup corners cannot be rounded (user said keep as is).
- Updating after publish: Chrome auto-updates users; new site permissions make Chrome disable the extension until approved, so choose the full site list before launch.

## 8. Where to look
`docs/platforms.md` (per-service findings), `docs/tester-kit.md`, `docs/reviewer-instructions.md`, `store/listing.md`, `design/handoff/` (screens, HANDOFF.md, screenshots). Original-PC only (not in the repo): `~/.claude/plans/crispy-greeting-pizza.md` (V8 to V10 build plan) and the memory notes; their useful content is copied into this file.

## 9. Why things are the way they are (thinking and design)
- **Why subtitles, not audio:** the product overlays text on the service's own player and reads the subtitle file the user's own session already loads; it does not copy video or audio. (The copyright question was discussed in the first chat on Oct 25; no legal conclusion is recorded here, so treat it as unresolved before launch.) Audio features (pronunciation, dub volume) are Phase 8.
- **Why scripts are read up front:** on Netflix the whole episode's subtitles come as one TTML file (IMSC1, `nttm` namespace, `ttp:tickRate=10000000`, media time base, one file per episode, about 564 cues, offset 0), downloaded from `*.oca.nflxvideo.net` as signed XHRs. So every line is known before playback, which allows translating and caching ahead instead of live. Native caption DOM is `.player-timedtext` > `.player-timedtext-text-container` > spans (inline styles, 34px). The player API is `netflix.appContext.state.playerApp.getAPI().videoPlayer`, with `getVideoPlayerBySessionId(id).getTimedTextTrackList()/setTimedTextTrack()`. Other services use json3 (YouTube) and mp4/VTT.
- **Why captions copy each service's look:** the user checked Netflix on 2026-11-06 and liked that ours looked identical; staying seamless is the point. Copy font, size, colour and position from the service's own caption element on every new platform, and treat a visible difference as a bug.
- **Why the S6r speed limit:** the learning engine (how fast English is swapped for French/Spanish, code-switching rubric) comes from the user's own research in `drive-download-20261025T195840Z-1-001/` (`05 Documentation V2/Speed Limit Algo.md`). The original `sim6r.py` is not available, so S6r was rebuilt from that document.
- **Why gpt-6.1-terra:** chosen by an eval (98% good phrases on 200 real lines, about $0.35 per new episode), Opus 5.5 as judge, Gemini excluded at the user's request. Cost-sensitive: cache per language and hash, a $15/day cap in the Worker, prepaid OpenAI credit with auto-recharge off.
- **Why no subtitle text is stored:** privacy and copyright; the lookup cache is keyed by hash only.
- **Why Google sign-in direct, not Supabase or Cloudflare auth:** free, no billing account needed on the Google project (spend protection), the Worker verifies the Chrome identity token itself. Email-link sign-in later, needs a sender like Resend.
- **Why onboarding is in the popup:** the user rejected a full tab. Chrome popups cannot have rounded corners (user said keep it).
- **Why a fake-page test:** a stand-in streaming page with made-up subtitles lets Playwright test the extension without logging into a real service.
- **Design style:** Hims-style onboarding, no emojis, not "AI slop". The user designs the pages themselves and sends handoff zips (`design/handoff/`). Flag any invented item, never change designed copy or colours without asking, and say which design is needed for anything skipped.
- **Tester study:** was built (invite codes, Netflix only, `--mode tester`) to validate the learning rules before launch, then dropped; real users will test after the store listing. The code and `store/listing-tester.md` stay.

## 10. Chat history on the original PC (for reference only)
Chat transcripts are local to the original PC under `~/.claude/projects/C--Users-User4324-OneDrive-Desktop-Github-LanguageLearningApp/`: 12 MB (Oct 25 to Nov 6, feasibility and early build), 34 MB (Nov 6 to Nov 8, phase 3 to UI and Google Cloud setup), then short Nov 17 chats that made this file. They are too big to resume and contain pasted API keys. Do not reopen them; this file replaces them.
