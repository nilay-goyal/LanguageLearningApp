# UI handoff: caption-learning Chrome extension

This folder is the approved UI. Recreate it exactly in the extension's own stack (React/TSX, matching the existing code such as `FeedbackCard.tsx`). The files in `screens/` are design prototypes: read them for layout, sizes, colours, copy, SVG artwork and interaction logic. Don't ship them as they are, because they rely on a design-tool runtime (`support.js`, `<x-dc>`, `{{holes}}`, `<sc-for>`, `<sc-if>`, `renderVals()`).

How to read a screen file:
- Markup inside `<x-dc>` = the component's JSX. Inline `style="…"` values are exact: copy them.
- `{{name}}` = a value computed in `renderVals()` in the `<script>` at the bottom. `<sc-for list>` = `.map()`, `<sc-if value>` = conditional render.
- `onClick="{{fn}}"` = an event handler defined in `renderVals()`. `this.state` / `setState` = React state.
- `<a href="Other.dc.html">` = navigation to another screen (in the extension, switch tab or view).
- `<dc-import name="V3Home">` = render that screen underneath (used for the pop-up overlay).
- In `V5Goal` and `V5PathClassic`, one group is wrapped in `transform: scale(0.8)` / `scale(0.82)` so a larger layout fits the 360×600 card. Build that group at its final, scaled size (multiply its px values by the factor) instead of shipping the transform.

## Which screen is final, and where it lives

| Screen file | Becomes | Surface | Size |
| --- | --- | --- | --- |
| `V5Main.dc.html` | Onboarding 1 · Hook (cycling language pill) | Full tab, opened on install (`chrome.runtime.onInstalled`) | Card 360×600, centred on a #F6F3EC page |
| `V5Language.dc.html` | Onboarding 2 · Pick a language | Same tab | 360×600 |
| `V5Level.dc.html` | Onboarding 3 · How much do you know | Same tab | 360×600 |
| `V5Goal.dc.html` | Onboarding 4 · Daily goal | Same tab | 360×600 |
| `V5PathClassic.dc.html` | Onboarding 5 · Your path (projection chart + milestone stickers) | Same tab; its button closes onboarding and opens the popup | 360×600 |
| `V4GetStarted.dc.html` | "How it works" pop-up | Over Popup Home on first open after onboarding; again from Settings › Help | 360×600 |
| `V3Home.dc.html` | Popup · Home | `action.default_popup` | 360×600 |
| `V3Words.dc.html` | Popup · Words | Popup tab | 360×600 |
| `V3Journey.dc.html` | Popup · Journey | Popup tab (flow will be redesigned later) | 360×600 |
| `V3Quests.dc.html` | Popup · Quests | Popup tab | 360×600 |
| `V3Closet.dc.html` | Popup · Wardrobe (accessories) | Popup tab, also opened by tapping the flower on Home | 360×600 |
| `HoverCard.dc.html` | Word hover card + in-player mini bar | Content script on netflix.com, inside a Shadow DOM root so Netflix CSS can't leak in | Over the video |
| `EndCard.dc.html` | End-of-episode card | Content script, over the credits | 372 px wide card, right side |

The popup tabs are one popup page with client-side tab state, not separate HTML pages.

## Design rules (keep these exact)

**Colours**
| Token | Hex | Used for |
| --- | --- | --- |
| ink | #121212 | Text, outlines, primary buttons |
| cream | #F6F3EC | Page ground, nav strip, pop-up card |
| sun | #FFE04A | Home, onboarding 1, highlights |
| lilac | #DCCBFF | Onboarding 3, wardrobe, secondary |
| tangerine | #FF6A3D | Onboarding 5, quests, mascot, play buttons |
| cobalt | #2D4BFF | Onboarding 2, journey, gems |
| pink | #FFB4D2 | Goal, words, blush on the mascot |
| coral | #FF5C5C | Badges, party hat |
| purple | #B66BEB | Small accents |
| leaf | #7BC67E | Leaves and stems |
| periwinkle | #7D8FFF | Gem icon on dark backgrounds |

**Type:** Bricolage Grotesque (headings, numbers, nav labels; weights 600–700, tight negative letter-spacing) + Inter (body, 400–600). Both from Google Fonts. Bundle them locally in the extension, because Chrome Web Store builds shouldn't depend on remote font CSS.

**Shape language**
- Big rounded corners: 40 px onboarding cards, 24 px popup, 999 px for every button and chip.
- Primary button = black pill, 56–60 px tall, label on the left, double-chevron or circle icon on the right.
- Inline pills inside headlines ("Learn [French →]", "I'll watch [20 min] a day", "You're on a [12 day] streak").
- Decorations: flower shapes built from overlapping circles, sparkle stars, hearts, wavy edges. All are inline SVG in the screen files: lift them out into reusable components (`<Flower petals={4|6|8} />`, `<Sparkle />`, `<Mascot stage accessories />`).
- Outlined shapes use a 3-layer SVG trick: the same shapes in ink with a thick stroke, then the fill colour on top. Copy it as is.

**Don'ts (the owner was explicit about these)**
- No drop shadows of any kind (no `box-shadow`, no offset "sticker" shadows). Show the selected state with a plain black outline or fill.
- No gradients, no emoji, no generic boxed cards and divider-heavy lists.
- Don't change copy, colours, sizes or spacing without asking.

**Mascot:** a flower whose petal count shows the stage (Seed → Sprout → Bud (4 petals) → Bloom (6) → Full bloom (8)). Accessories (beret, sunglasses, party hat, scarf, crown, headphones) are SVG overlays in `V3Closet.dc.html`. Use the same coordinates so they fit the mascot everywhere it appears.

**Bottom nav (popup):** text-only tabs in Bricolage on a cream strip with a hand-drawn wavy top line. The active tab is full opacity with a small orange flower above it; inactive tabs are at 50% opacity. Quests shows a red count. Copy the SVG path exactly.

**Motion:** onboarding 1 cycles the language pill by sliding a column of words (`translateY`, 520 ms) and animating the pill's width (420 ms), with the cubic-beziers in the file; it cycles every 1.9 s. Selected goal flowers scale 0.94 → 1.06 with a springy curve. Respect `prefers-reduced-motion`: stop cycling and show the first item.

**Accessibility (already in the designs, keep it):** real `<button>`/`<a>`, `aria-pressed` on toggles, `aria-label` on icon-only buttons, touch targets ≥ 44 px, `aria-live` on cycling text and the wardrobe message.

## Placeholder data in the designs

Streak 12, level 14 (Bud), 340/500 XP, 320 gems, 342 words, 14/20 min, "Lupin S1 E3", the November challenge, quest values and the projection ("40% by mid-February") are all placeholders. Wire them to real state. Keep the projection copy labelled as an estimate.

## Suggested build order

1. Tokens + fonts + shared SVG components (Flower, Mascot with accessory slots, Sparkle, Heart, black pill button, wavy nav).
2. Onboarding tab (5 cards), saving answers to `chrome.storage`.
3. Popup shell with tab state + Home, then the How it works pop-up (show once, remember with a flag).
4. Words, Quests, Wardrobe, Journey.
5. Content-script hover card and end-of-episode card in Shadow DOM.

After each screen, screenshot it at the exact size and compare it side by side with the matching screen file opened in a browser.
