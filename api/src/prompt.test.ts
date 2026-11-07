import { describe, expect, it } from 'vitest';
import { LANGUAGE_NAMES, LANGUAGES } from '../../shared/protocol';
import { PROMPT_VERSION, PROMPT_VERSIONS, promptVersion, systemPrompt, userPrompt } from './prompt';

describe('prompts per language', () => {
  it('has a prompt and a version for every language that can be learned', () => {
    for (const lang of LANGUAGES) {
      expect(systemPrompt(lang).length).toBeGreaterThan(2000);
      expect(promptVersion(lang)).toBeGreaterThan(0);
      expect(LANGUAGE_NAMES[lang]).toMatch(/^[A-Z][a-z]+$/);
    }
  });

  it('keeps French exactly as it was, so cached French translations stay valid', () => {
    expect(PROMPT_VERSIONS.fr).toBe(2);
    expect(PROMPT_VERSION).toBe(2);
    expect(systemPrompt('fr')).toContain('in France French');
    expect(systemPrompt('fr')).toContain('is venant');
  });

  it('writes the Spanish prompt from the research rules, in Latin American Spanish', () => {
    const p = systemPrompt('es');
    // Boundary rules shared with French, and the Spanish rules.
    for (const rule of ['the la casa', 'until hasta que', 'cuando se trata to', 'going to ser libres', 'I have comido', 'she está', 'the roja house', 'la Ciudad de New York', 'I lo saw him']) {
      expect(p, rule).toContain(rule);
    }
    expect(p).toContain('neutral Latin American Spanish');
    expect(p).toContain('Use usted');
    expect(p).toContain('Never use vosotros');
    expect(p).toContain('accent marks');
    expect(p).toContain('el periódico rather than el papel');
    expect(p).toContain('["el", "casa", "azul"]');
  });

  it('mentions no French in the Spanish prompt and no Spanish rules in the French one', () => {
    expect(systemPrompt('es')).not.toMatch(/French|français|\bne\.\.\.pas\b|venant/);
    expect(systemPrompt('fr')).not.toMatch(/vosotros|Latin American/);
  });

  it('builds the user prompt the same way for any language', () => {
    const text = userPrompt([{ hash: 'abcdefgh', words: ['Where', 'are'], text: 'Where are', next: 'Here.' }], { keys: 'las llaves' });
    expect(text).toContain('keys = las llaves');
    expect(text).toContain('Line 0: Where are');
    expect(text).toContain('Words: 0:Where 1:are');
    expect(text).toContain('After: Here.');
  });
});
