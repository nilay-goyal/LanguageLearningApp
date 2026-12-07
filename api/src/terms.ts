// The terms of service, served at /terms. Plain language. A lawyer should read it before a public launch.

import { page, reachLine, UPDATED } from './pages';

export function termsHtml(contact?: string): string {
  const reach = reachLine(contact);
  return page(
    'Terms of Service: Subtitle Learning',
    `<h1>Terms of Service</h1>
<p class="meta">Subtitle Learning · Last updated ${UPDATED}</p>

<p>These terms are an agreement between you and Nilay Goyal, an individual in Ontario, Canada ("we", "us"), for the Subtitle Learning browser extension and the translation service behind it. By installing or using it, you agree to them. If you do not agree, remove the extension.</p>

<h2>Who can use it</h2>
<p>You must be at least 13. If you are under the age of majority where you live, get a parent or guardian's permission first.</p>

<h2>What it does</h2>
<p>The extension changes some of the English subtitles on supported streaming sites into French or Spanish, using automated translation, to help you learn while you watch. It is a study aid, not a course, a certified translation or professional instruction.</p>

<h2>Your licence</h2>
<p>We give you a personal, non-exclusive, non-transferable, revocable licence to use the extension for your own learning. The extension's code, design and name belong to us. Do not copy, sell, rent or redistribute it, or remove notices from it, except where the law lets you.</p>

<h2>Your streaming accounts</h2>
<p>Subtitle Learning is not made, endorsed or sponsored by Netflix, Amazon (Prime Video), Bell Media (Crave), Google (YouTube) or any other streaming service. You need your own accounts, and those services' terms still apply to you. We do not provide, copy, download or store video or audio. A streaming service can change how its site works or object to tools like this, which could stop the extension working. You use it at your own risk in that respect.</p>

<h2>Translations can be wrong</h2>
<p>Translations and word meanings are produced automatically and may be wrong, awkward or out of date. Do not rely on them for anything important, such as legal, medical or safety matters. You can report a mistake with the R key or the Report link on a word's card.</p>

<h2>Fair use of the service</h2>
<p>Do not use the service to break the law, to overload it, to get around its limits, to extract or resell its translations, or to attack or probe it. We may limit or block use that harms the service or other people.</p>

<h2>Your reports</h2>
<p>If you send a report, you let us store the lines in it and use them to review the problem and improve translations. See the <a href="/privacy">Privacy Policy</a> for what is kept and for how long.</p>

<h2>Free, and may change</h2>
<p>The extension is free. We may change it, limit it, add paid features later, or stop offering it. The translation service has a daily capacity, so it may sometimes be unavailable. If that happens, subtitles simply stay in English.</p>

<h2>No warranty</h2>
<p>The extension and service are provided "as is" and "as available", without promises that they will be accurate, uninterrupted or error free, to the fullest extent the law allows.</p>

<h2>Limit of liability</h2>
<p>To the fullest extent the law allows, we are not liable for indirect, incidental or consequential losses, or for lost data, profits or accounts. Our total liability to you for anything related to the extension is limited to CAD $50. Some places do not allow these limits, and then they apply only as far as the law permits. Nothing here limits rights you have under consumer protection law that cannot be waived.</p>

<h2>Ending these terms</h2>
<p>You can stop at any time by removing the extension. We may suspend or end your access if you break these terms. Sections that by their nature should continue (such as the disclaimer and limit of liability) will continue.</p>

<h2>Governing law</h2>
<p>These terms are governed by the laws of Ontario and the federal laws of Canada that apply there. Disputes go to the courts of Ontario, unless a consumer protection law where you live gives you the right to use your local courts.</p>

<h2>Changes to these terms</h2>
<p>We may update these terms. The date at the top shows the latest version. If you keep using the extension after a change, you accept it.</p>

<h2>Contact</h2>
<p>Questions: ${reach}. How we handle data is in the <a href="/privacy">Privacy Policy</a>.</p>`,
  );
}
