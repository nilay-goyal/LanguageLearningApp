// What the popup needs to say and open for each streaming service, apart from how its player works (see the
// adapters). Kept separate so the popup and onboarding do not pull in the player code.
import type { ServiceId } from './types';

export interface ServiceInfo {
  name: string;
  /** Where "Open {name}" goes when there is nothing to resume. */
  home: string;
  /** Matches the service's own pages, to find a tab that is already open on it. */
  pattern: string;
}

export const SERVICE_INFO: Record<ServiceId, ServiceInfo> = {
  netflix: { name: 'Netflix', home: 'https://www.netflix.com/browse', pattern: 'https://www.netflix.com/*' },
  prime: { name: 'Prime Video', home: 'https://www.primevideo.com/', pattern: 'https://www.primevideo.com/*' },
  crave: { name: 'Crave', home: 'https://www.crave.ca/', pattern: 'https://www.crave.ca/*' },
  youtube: { name: 'YouTube', home: 'https://www.youtube.com/', pattern: 'https://www.youtube.com/*' },
};

/** Which service an address saved for "Resume" belongs to. Netflix keeps only a path, like "/watch/123". */
export function serviceOfAddress(address: string | null | undefined): ServiceId | null {
  if (!address) return null;
  if (address.startsWith('/watch/')) return 'netflix';
  try {
    const host = new URL(address).hostname;
    if (host === 'www.youtube.com') return 'youtube';
    if (host === 'www.primevideo.com') return 'prime';
    if (host === 'www.crave.ca') return 'crave';
    if (host === 'www.netflix.com') return 'netflix';
  } catch {
    // Not an address.
  }
  return null;
}

/** The full address to open for a saved resume place. */
export const resumeUrl = (address: string): string => (address.startsWith('/') ? `https://www.netflix.com${address}` : address);

/**
 * The service the "Open" button names: the one they were last watching on, else the first they picked, else
 * Netflix (an older record has none picked).
 */
export function mainService(lastWatch: string | null | undefined, picked: ServiceId[] | undefined): ServiceId {
  return serviceOfAddress(lastWatch) ?? picked?.[0] ?? 'netflix';
}

/** "Netflix", "Netflix or Prime Video", "Netflix, Prime Video or Crave". */
export function joinNames(ids: ServiceId[]): string {
  const names = ids.map((id) => SERVICE_INFO[id].name);
  if (names.length <= 1) return names[0] ?? SERVICE_INFO.netflix.name;
  return `${names.slice(0, -1).join(', ')} or ${names.at(-1)}`;
}
