// The services the extension knows, and the choice of one from a page's host.
import { netflixAdapter } from './netflix';
import type { PlatformAdapter } from './types';

export type { PlatformAdapter, ServiceId } from './types';

export const ADAPTERS: PlatformAdapter[] = [netflixAdapter];

/** Every match pattern the content script needs, for the manifest. */
export const ALL_MATCHES: string[] = ADAPTERS.flatMap((a) => a.matches);

/** A host like "www.netflix.com" is matched against each adapter's patterns. */
export function adapterForHost(hostname: string): PlatformAdapter | null {
  return (
    ADAPTERS.find((a) =>
      a.matches.some((pattern) => {
        const host = pattern.replace(/^[^:]+:\/\//, '').split('/')[0]!;
        return host.startsWith('*.') ? hostname === host.slice(2) || hostname.endsWith(host.slice(1)) : hostname === host;
      }),
    ) ?? null
  );
}
