// "I'd use this": an anonymous count of which languages and streaming services people ask for.
// No identifier, no address and no timestamp finer than a day is kept: just a counter per kind, id and day.

import { z } from 'zod';

/** Languages and services shown as "Soon" in the extension. Anything else is refused, so the table stays small. */
export const INTEREST_IDS = {
  language: ['ja', 'it', 'ko', 'de', 'pt', 'hi'],
  service: ['youtube', 'disney', 'max', 'appletv', 'hulu', 'paramount', 'peacock'],
} as const;

export const InterestSchema = z
  .object({ kind: z.enum(['language', 'service']), id: z.string().max(20) })
  .strict()
  .refine((v) => (INTEREST_IDS[v.kind] as readonly string[]).includes(v.id));

export async function storeInterest(db: D1Database, input: unknown, day: string): Promise<boolean> {
  const parsed = InterestSchema.safeParse(input);
  if (!parsed.success) return false;
  await db
    .prepare('INSERT INTO interest (kind, id, day, n) VALUES (?, ?, ?, 1) ON CONFLICT (kind, id, day) DO UPDATE SET n = n + 1')
    .bind(parsed.data.kind, parsed.data.id, day)
    .run();
  return true;
}
