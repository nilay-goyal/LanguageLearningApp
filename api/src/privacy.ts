// The privacy policy, served at /privacy. It describes exactly what the store version sends and keeps.
// If the code starts collecting anything new, change this page first and tell users in the extension.

import { page, reachLine, UPDATED } from './pages';

export function privacyHtml(contact?: string): string {
  const reach = reachLine(contact);
  return page(
    'Privacy Policy: Subtitle Learning',
    `<h1>Privacy Policy</h1>
<p class="meta">Subtitle Learning · Last updated ${UPDATED}</p>

<p>Subtitle Learning is a browser extension that turns some of the English subtitles on a streaming site into French or Spanish, so you can learn a language while you watch. It is run by Nilay Goyal, an individual in Ontario, Canada ("we", "us"). This page says what the extension keeps on your computer, what it sends to us, and who else sees it.</p>

<div class="short">
  <p><b>The short version.</b></p>
  <ul>
    <li>We have no accounts. We never ask for your name, email, password or payment details.</li>
    <li>Your progress, saved words and settings stay on your computer.</li>
    <li>To change the subtitles, the lines you are watching are sent to our server and to OpenAI to be translated.</li>
    <li>No ads, no tracking, no analytics, no cookies. We do not sell or share data for advertising.</li>
  </ul>
</div>

<h2>What stays on your computer</h2>
<p>Your progress, streak, saved words, the words you have met, your settings, the language and streaming sites you chose, and the page you stopped on (so the Open button can take you back). This is stored by your browser through the extension. None of it is sent to us. "Delete my data and start over" in Settings, or removing the extension, erases it.</p>

<h2>What we receive while you watch</h2>
<ul>
  <li><b>Subtitle lines.</b> The English subtitle lines of the video you are watching, with the line before and after for context, are sent to our server and passed to OpenAI, which writes the translation. The extension reads the subtitle file your player has already downloaded. It does not copy, download or store the video or audio.</li>
  <li><b>An episode identifier.</b> The number or code from the streaming site's own address for the video (not its title). We use it so one episode is translated once and reused for everyone. It is stored with the saved translation and is not linked to you.</li>
  <li><b>Saved translations.</b> The translated phrases are kept against a fingerprint (a one-way hash) of each English line. The English text itself is not stored.</li>
  <li><b>Word lookups.</b> When you open a word's card, that word, the English it replaced and sometimes its line are sent to OpenAI for the meaning and pronunciation. The answer is kept against a fingerprint of the word pair. The line is not kept.</li>
  <li><b>Reports.</b> If you press R or choose Report on a word that looks wrong, we store the English line, the translated text, the language, the episode identifier and your level number, so the problem can be reviewed. This is the only time subtitle text is kept. We aim to delete reports within 90 days of review.</li>
  <li><b>Interest taps.</b> If you tap a language or streaming site marked "Soon", we add one to a daily counter for it. Nothing identifies you.</li>
  <li><b>Your internet address.</b> Every request to our server carries it. We use it only to stop one address from flooding the service, and we do not store it. Our hosting provider may keep ordinary server logs under its own policy.</li>
</ul>

<h2>What we do not collect</h2>
<ul>
  <li>Your name, email address, account, password or payment details.</li>
  <li>What you watch. We keep no viewing history and no show titles.</li>
  <li>Any usage tracking or analytics, and no advertising data.</li>
</ul>

<h2>Who else handles data</h2>
<ul>
  <li><b>OpenAI</b> receives subtitle lines and word lookups to produce translations and meanings. It handles that text under its own terms and privacy policy.</li>
  <li><b>Cloudflare</b> hosts our service and database, where saved translations, meanings, reports and interest counters are kept.</li>
</ul>
<p>These providers may process data in Canada, the United States or other countries. We do not sell data, and we do not use it for advertising, credit or lending decisions.</p>

<h2>How long we keep it</h2>
<p>Saved translations and word meanings are kept so repeat requests are fast and free. They are not tied to a person, and we may delete them at any time. Reports are deleted after review, aiming for within 90 days. Interest counters are anonymous totals.</p>

<h2>Your choices and rights</h2>
<p>You control the data on your computer from Settings. Because we do not keep anything that identifies you, there is usually nothing on our side to look up or delete. If you sent a report and want it removed, ${reach} and tell us the line. If you live where privacy law gives you rights over your information (for example Canada's PIPEDA, the EU and UK GDPR, or California's CCPA), you can ask us what we hold, to correct it, or to delete it, and we will answer.</p>

<h2>Children</h2>
<p>Subtitle Learning is not for children under 13, and we do not knowingly collect information from them. The extension collects nothing that identifies anyone.</p>

<h2>Changes to this page</h2>
<p>If we change what is collected or how it is used, we will update this page and its date, and we will tell you inside the extension before the new collection starts.</p>

<h2>Contact</h2>
<p>Questions or requests: ${reach}.</p>`,
  );
}
