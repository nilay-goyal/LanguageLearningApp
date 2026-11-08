// The services the extension knows, and the choice of one from a page's host.
import { IS_TESTER } from '../config';
import { craveAdapter } from './crave';
import { netflixAdapter } from './netflix';
import { primeAdapter } from './prime';
import type { PlatformAdapter } from './types';
import { youtubeAdapter } from './youtube';

export type { PlatformAdapter, ServiceId } from './types';

/** The study build is Netflix only, as the study was approved. */
export const ADAPTERS: PlatformAdapter[] = IS_TESTER ? [netflixAdapter] : [netflixAdapter, youtubeAdapter, primeAdapter, craveAdapter];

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
