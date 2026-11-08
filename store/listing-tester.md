# Chrome Web Store listing (unlisted, tester build)

Paste these into the developer dashboard. The listing is **Unlisted**, so only people with the link can install it.

## Name
Subtitle Learning (test)

## Summary (132 characters max)
Learn French while you watch Netflix. Your subtitles change a little at a time. Invite-only test.

## Description
Subtitle Learning turns a few words of your English Netflix subtitles into French, and adds a little more as you go. There are no lessons. You work out the French from the scene and the English around it.

This is an invite-only test for adults. You need an invite code from the person who sent you the link.

How it works
- Watch whatever you normally watch, in English.
- Some words and phrases appear in French, tinted slightly.
- Hold E to see the full English line. Press R if the French on screen is wrong.
- Every few days, a two-minute check asks what a few words mean.

Privacy
- No name, email or account. No show titles or video IDs are recorded.
- Subtitle text is saved only for a line you report with R.
- "Delete my data" in the extension's panel erases everything stored about you.
- Full policy: https://subtitle-learning-api.subtitle-learning-api.workers.dev/privacy

Not made by or connected to Netflix. You use your own Netflix account, and Netflix's terms still apply.

## Category
Education

## Language
English

## Single purpose statement
Replace some words in the English subtitles shown on Netflix with French, so the viewer learns French while watching.

## Privacy policy URL
https://subtitle-learning-api.subtitle-learning-api.workers.dev/privacy

(Set `CONTACT_EMAIL` on the Worker before the first outside tester, so the page names a contact.)

## Permission justifications

| Permission | Why it is needed |
|---|---|
| `storage` | Saves the learner's progress, the French they have been shown, their invite code and queued usage data on their own device. |
| Host: `https://www.netflix.com/*` | The extension reads the English subtitle file that Netflix's player downloads and draws the hybrid captions over the video. It runs nowhere else. |
| Host: `https://subtitle-learning-api.subtitle-learning-api.workers.dev/*` | The only server the extension talks to. It sends subtitle lines to be translated and sends usage data, reports and recall answers for the study. |

No other permissions are requested. There is no `tabs`, `activeTab`, `cookies`, `webRequest` or remote-code permission, and no `localhost` access in this build.

## Data disclosure (Privacy practices tab)

Collected:
- **Website content**: subtitle lines of the page being watched, sent for translation (not stored as English). Reported lines are stored.
- **User activity**: usage time, use of the Hold E and report keys, answers to recall checks and ratings.

Not collected: personally identifiable information, health, financial or authentication information, location, web history, or personal communications.

Certify that: data is not sold, not used for anything unrelated to the extension's single purpose, and not used for creditworthiness or lending.

## Remote code
No. All code is in the package.

## Screenshots needed (1280x800)
Take these yourself with a title you own the rights to show, or with the blurred-video approach from the marketing plan (original footage only; no show clips):
1. A caption with a tinted French phrase.
2. Hold E showing the English under the French.
3. The welcome and consent page.
4. The recall check.
5. The toolbar panel.
