// Connects the shared caption layer to whichever streaming service this page belongs to, and to the on/off switch.
import { CaptionController } from '../src/player/controller';
import { ADAPTERS, adapterForHost, ALL_MATCHES } from '../src/platforms';
import { ENABLED_KEY, isEnabledValue } from '../src/settings';

export default defineContentScript({
  matches: ALL_MATCHES,
  runAt: 'document_start',
  async main() {
    const adapter = adapterForHost(location.hostname) ?? ADAPTERS[0]!;
    const controller = new CaptionController(adapter);
    const apply = (value: unknown) => (isEnabledValue(value) ? controller.start() : controller.stop());

    browser.storage.onChanged.addListener((changes, area) => {
      const change = changes[ENABLED_KEY];
      if (area === 'local' && change) apply(change.newValue);
    });
    const stored = await browser.storage.local.get(ENABLED_KEY);
    apply(stored[ENABLED_KEY]);
  },
});
