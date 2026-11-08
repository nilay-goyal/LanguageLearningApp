// The onboarding flow on a page of its own. People never see this: onboarding runs inside the toolbar popup (see
// src/popup/ProductPopup.tsx). This page is only in the development and study builds, where the automated tests
// open it directly, and where #step=N starts it on a given card.
import { render } from 'preact';
import { LAST_CARD, OnboardingFlow } from '../../src/onboarding/Flow';
import { COLOR, PAGE_FONT_CSS } from '../../src/ui';

const css = `${PAGE_FONT_CSS}
html, body { margin: 0; min-height: 100%; background: ${COLOR.cream}; }
body { display: flex; align-items: center; justify-content: center; min-height: 100vh; }
button { font: inherit; }
button:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }
`;

/** The card asked for in the address (#step=3), or the first. */
function cardFromAddress(): number {
  const n = Number(/step=(\d)/.exec(location.hash)?.[1]);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, LAST_CARD) : 1;
}

render(
  <>
    <style>{css}</style>
    <OnboardingFlow
      startAt={cardFromAddress()}
      onFinished={() => {
        // Chrome may refuse to open the popup from a page, which is fine: the toolbar icon still opens it.
        void (async () => {
          try {
            await browser.action.openPopup();
          } catch {
            // The toolbar icon still opens it.
          }
          window.close();
        })();
      }}
    />
  </>,
  document.getElementById('app')!,
);
