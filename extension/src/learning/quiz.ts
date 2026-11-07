// The quick check on the end card: "what does raté mean?" with three answers, one right.
// The words come from French the learner actually saw in this episode, and the wrong answers are the English
// of other words from the same episode, so every choice is plausible. This is a light moment at the end of an
// episode. It is separate from the study's recall checks, which are typed and never show the answer.

export interface SeenUnit {
  french: string;
  /** The English words the French replaced. */
  english: string;
}

export interface Quiz {
  french: string;
  correct: string;
  /** Three choices, in the order to show them. */
  answers: string[];
}

const norm = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** One unit per English meaning, so two words never share an answer. */
function distinct(units: SeenUnit[]): SeenUnit[] {
  const seen = new Set<string>();
  return units.filter((u) => {
    const key = norm(u.english);
    if (!key || !u.french.trim() || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function shuffle<T>(values: T[], rand: () => number): T[] {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * Picks a word and two other meanings from the same episode. Returns null if the episode didn't show enough
 * different words to make a fair question.
 */
export function buildQuiz(seen: SeenUnit[], rand: () => number = Math.random): Quiz | null {
  const units = distinct(seen);
  if (units.length < 3) return null;
  const [target, ...others] = shuffle(units, rand);
  const wrong = others.slice(0, 2).map((u) => u.english);
  return { french: target!.french, correct: target!.english, answers: shuffle([target!.english, ...wrong], rand) };
}

/** Keeps the most recent words, one of each, so the list can't grow without limit over a long episode. */
export function rememberUnit(list: SeenUnit[], unit: SeenUnit, max = 60): SeenUnit[] {
  const key = norm(unit.english);
  const next = list.filter((u) => norm(u.english) !== key);
  next.push(unit);
  return next.slice(-max);
}
