# Chrome Web Store listing (the product, version 1.0.0)

Paste these into the developer dashboard. The invite-only study listing is kept in `listing-tester.md`.

Before submitting:
1. Deploy the API (`api/`): `npm run deploy`, then apply `api/schema.sql` to the remote D1 database. The new public mode, `/terms`, `/privacy` and `/v1/interest` only exist once it is live.
2. Set `CONTACT_EMAIL` on the Worker so the Terms and Privacy pages name a contact.
3. In the dashboard: verify the contact email, make the trader declaration, and fill the fields below.
4. Have the Terms and Privacy pages read by a lawyer (Ontario). They are plain-language drafts.
5. Re-check every claim below against the build.

## Name
Subtitle Learning

## Summary (132 characters max)
Learn a language while you watch. Your English subtitles slowly switch to French or Spanish, one word at a time.

## Description
Subtitle Learning turns a few words of your English subtitles into French or Spanish, and adds a little more as you go. There are no lessons and no homework. You work out the new words from the scene and the English around it.

Works on Netflix, Prime Video and Crave, and on YouTube as a beta (some videos only). More languages and services are coming.

How it works
- Watch whatever you normally watch, with English subtitles on.
- Some words and phrases appear in the language you are learning, tinted slightly.
- Hover a word for its meaning and how to say it, and save it if you like it.
- Hold E to see the full English line. Press R, or choose Report, if a word on screen is wrong.
- Your streak, your level by hours watched, this week against last week, a forecast for when you won't need subtitles, and a quick check at the end of an episode.

Privacy
- Your progress, saved words and settings stay on your computer. There are no accounts.
- To change your captions, the subtitle lines you watch are sent to our server and to OpenAI to be translated. The English text is not stored. A short identifier for the video (the code in its web address, not its title) is stored with the saved translation so the same episode is translated once for everyone. It is not linked to you.
- A line you report with R or Report is stored so it can be reviewed.
- If you tap a language or service marked "Soon", one is added to an anonymous counter.
- "Delete my data and start over" in Settings erases what is stored on your computer.
- Privacy Policy and Terms: see the links below.

Not made by or connected to Netflix, Amazon, Bell Media or Google. You use your own accounts, and their terms still apply. You must be 13 or older.

## Category
Education

## Language
English

## Single purpose statement
Replace some words in the English subtitles shown on streaming sites with French or Spanish, so the viewer learns the language while watching.

## Privacy policy URL
https://subtitle-learning-api.subtitle-learning-api.workers.dev/privacy

## Terms of service URL (if the dashboard asks)
https://subtitle-learning-api.subtitle-learning-api.workers.dev/terms

## Support
Use the contact email shown on the Privacy page (`CONTACT_EMAIL`). Add it to the dashboard's support field and verify it.

## Permission justifications

| Permission | Why it is needed |
|---|---|
| `storage` | Saves the learner's progress, saved words, settings and the language they are learning, on their own device. |
| Host: `https://www.netflix.com/*` | The extension reads the English subtitle file that Netflix's player downloads and draws the changed captions over the video. It also lets the popup's "Back to Netflix" button find a Netflix tab that is already open. It runs nowhere else on Netflix. |
| Host: `https://www.youtube.com/*` | Reads the English caption file YouTube's player requests, and draws the changed captions over the video (beta). |
| Host: `https://www.primevideo.com/*` | Reads the English subtitle file Prime Video's player downloads, and draws the changed captions over the video. |
| Host: `https://www.crave.ca/*` | Reads the English subtitle pieces Crave's player downloads, and draws the changed captions over the video. |
| Host: `https://subtitle-learning-api.subtitle-learning-api.workers.dev/*` | The only server the extension talks to. It sends subtitle lines to be translated, the words to be looked up, reports, and anonymous interest counts. |

The extension reads nothing on these sites except the subtitle files and the caption area of the video player. No other permissions are requested: there is no `tabs`, `activeTab`, `cookies`, `webRequest`, alarms, notifications, identity or remote-code permission, and no `localhost` access in this build.

## Data disclosure (Privacy practices tab)

Collected:
- **Website content**: the subtitle lines of the video being watched, with the lines before and after for context, sent for translation. The English text is not stored. A line the learner reports is stored until reviewed.
- **Other**: a short code for the video (from its web address, not its title) stored with the saved translation, not linked to the user. Anonymous counts of "Soon" taps.

Not collected: personally identifiable information, health, financial or authentication information, location, web history, user activity or analytics, or personal communications. (When sign-in is added, this list changes: update it first.)

Certify that: data is not sold, not used for anything unrelated to the extension's single purpose, and not used for creditworthiness or lending.

The extension also tells people about the data it sends on the last onboarding card, in How it works's wording and under Settings, "What we send".

## Remote code
No. All code is in the package.

## Graphics (in `store/assets/`)
- Store icon 128x128: `icon-128.png` (the extension icons 16/32/48/128 are in `extension/public/icon/`).
- Screenshots 1280x800, in this order (all made from made-up scenes and the extension's own screens, no real show footage):
  1. `screenshot-1-captions.png`: a caption with changed words and the hover card.
  2. `screenshot-2-home.png`: Home.
  3. `screenshot-3-words.png`: Words.
  4. `screenshot-4-progress.png`: Progress.
  5. `screenshot-5-services.png`: Where do you watch.
- Small promo tile 440x280: `promo-small-440x280.png`.

## Package
`cd extension && npm run zip` writes the upload file to `extension/build/subtitle-learning-extension-1.0.0-chrome.zip`.
