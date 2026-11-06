// Small pure helpers for the welcome page, kept apart so they can be tested.

/** The levels offered, and the hour of the 600-hour course each one starts at. */
export const START_LEVELS: { label: string; hint: string; hour: number }[] = [
  { label: 'Nothing yet', hint: 'You are starting from zero.', hour: 0 },
  { label: 'A few words', hint: 'Hello, thanks, a handful of others.', hour: 30 },
  { label: 'Some from school', hint: 'You studied it once and remember parts.', hour: 80 },
];

/** Invite codes are upper-case letters and digits. People paste them with spaces and dashes, so those are dropped. */
export function normaliseInvite(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export const MIN_INVITE_LENGTH = 6;

export function inviteLooksValid(code: string): boolean {
  return code.length >= MIN_INVITE_LENGTH && code.length <= 40;
}
