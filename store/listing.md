# Chrome Web Store listing (the product)

Paste these into the developer dashboard. The invite-only study listing is kept in `listing-tester.md`.

Before the first public release: fill in the privacy policy and terms (they need the website, which doesn't exist yet),
set `CONTACT_EMAIL` on the Worker so the policy names a contact, and re-check every claim below against the build.

## Name
Subtitle Learning

## Summary (132 characters max)
Learn a language while you watch. Your English subtitles slowly switch to French or Spanish, one word at a time.

## Description
Subtitle Learning turns a few words of your English subtitles into French or Spanish, and adds a little more as you go. There are no lessons and no flashcards. You work out the new words from the scene and the English around it.

Works on Netflix, Prime Video, Crave and YouTube. More languages are coming.

How it works
- Watch whatever you normally watch, with English subtitles on.
- Some words and phrases appear in the language you are learning, tinted slightly.
- Hover a word for its meaning and how to say it, and save it if you like it.
- Hold E to see the full English line. Press R if a word on screen is wrong.
- A level for every stretch of watching, a streak, a flower that grows, and quick checks at the end of an episode.

Privacy
- Your progress, words and settings stay on your computer.
- Subtitle lines are sent to our translation service to be turned into the new language. They are not stored, except a line you report with R.
- No show titles or video IDs are recorded.
- "Delete my data and start over" in Settings erases what is stored on your computer.

Not made by or connected to Netflix, Amazon, Bell Media or Google. You use your own accounts, and their terms still apply.

## Category
Education

## Language
English

## Single purpose statement
Replace some words in the English subtitles shown on streaming sites with French or Spanish, so the viewer learns the language while watching.

## Privacy policy URL
To be set when the website exists.

## Permission justifications

| Permission | Why it is needed |
|---|---|
| `storage` | Saves the learner's progress, saved words, settings and the language they are learning, on their own device. |
| Host: `https://www.netflix.com/*` | The extension reads the English subtitle file that Netflix's player downloads and draws the changed captions over the video. It runs nowhere else on Netflix. |
| Host: `https://www.youtube.com/*` | Reads the English caption file YouTube's player requests, and draws the changed captions over the video. |
| Host: `https://www.primevideo.com/*` | Reads the English subtitle file Prime Video's player downloads, and draws the changed captions over the video. |
| Host: `https://www.crave.ca/*` | Reads the English subtitle pieces Crave's player downloads, and draws the changed captions over the video. |
| Host: `https://subtitle-learning-api.subtitle-learning-api.workers.dev/*` | The only server the extension talks to. It sends subtitle lines to be translated and the words to be looked up. |

The extension reads nothing on these sites except the subtitle files and the caption area of the video player. No other permissions are requested: there is no `tabs`, `activeTab`, `cookies`, `webRequest` or remote-code permission, and no `localhost` access in this build.

## Data disclosure (Privacy practices tab)

Collected:
- **Website content**: the subtitle lines of the video being watched, sent for translation (not stored; a line the learner reports is stored).

Not collected: personally identifiable information, health, financial or authentication information, location, web history, or personal communications. (When sign-in is added, this list changes: update it first.)

Certify that: data is not sold, not used for anything unrelated to the extension's single purpose, and not used for creditworthiness or lending.

## Remote code
No. All code is in the package.

## Screenshots needed (1280x800)
Take these yourself with a title you own the rights to show, or with the blurred-video approach (original footage only; no show clips):
1. A caption with a tinted new-language phrase and the hover card.
2. The Home screen.
3. The Journey level map.
4. The word list.
5. Onboarding: "Where do you watch?".
