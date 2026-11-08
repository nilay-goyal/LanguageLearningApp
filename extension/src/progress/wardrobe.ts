// The accessory catalogue and the rules for owning, buying and wearing them.
// Copy and rules follow the Wardrobe screen (design/handoff/screens/V3Closet.dc.html).
import type { AccessoryId, Progress, Slot } from './types';

export interface CatalogItem {
  id: AccessoryId;
  name: string;
  slot: Slot;
  /** Gems to buy it. Items without a price are won instead. */
  price?: number;
  startsOwned?: boolean;
  /** Unlocks by itself at this level. */
  level?: number;
}

/** In the order shown on the Wardrobe screen. */
export const CATALOG: CatalogItem[] = [
  { id: 'beret', name: 'Beret', slot: 'hat', startsOwned: true },
  // Sunglasses, the party hat and the crown are in treasure chests on the Journey map (levels 13, 18 and 22).
  // The two with a price can also be bought sooner with gems.
  { id: 'sunglasses', name: 'Sunglasses', slot: 'eyes', level: 13 },
  { id: 'partyHat', name: 'Party hat', slot: 'hat', price: 150, level: 18 },
  { id: 'scarf', name: 'Scarf', slot: 'neck' },
  { id: 'crown', name: 'Crown', slot: 'hat', price: 500, level: 22 },
  { id: 'headphones', name: 'Headphones', slot: 'hat', level: 40 },
];

export const itemById = (id: AccessoryId): CatalogItem => CATALOG.find((i) => i.id === id)!;
export const startingOwned = (): AccessoryId[] => CATALOG.filter((i) => i.startsOwned).map((i) => i.id);

export type TapResult = { progress: Progress; message: string };

/** Tapping an item: wear or take off what you own, buy what you can afford, or explain how to get it. */
export function tapAccessory(p: Progress, id: AccessoryId, lockedHint: string): TapResult {
  const item = itemById(id);
  const owns = p.owned.includes(id);
  const name = item.name.toLowerCase();

  if (owns) {
    const wearingIt = p.wearing[item.slot] === id;
    return {
      progress: { ...p, wearing: { ...p.wearing, [item.slot]: wearingIt ? null : id } },
      message: wearingIt ? `Took off the ${name}` : 'Looking good!',
    };
  }
  if (item.price !== undefined) {
    if (p.gems >= item.price) {
      return {
        progress: { ...p, gems: p.gems - item.price, owned: [...p.owned, id], wearing: { ...p.wearing, [item.slot]: id } },
        message: `New ${name}! −${item.price} gems`,
      };
    }
    return { progress: p, message: `${item.price - p.gems} more gems. Finish a quest!` };
  }
  return { progress: p, message: lockedHint };
}

/** Gives anything that unlocks by level, once the learner has reached it. */
export function syncUnlocks(p: Progress, level: number): Progress {
  const earned = CATALOG.filter((i) => i.level !== undefined && level >= i.level && !p.owned.includes(i.id)).map((i) => i.id);
  return earned.length === 0 ? p : { ...p, owned: [...p.owned, ...earned] };
}
