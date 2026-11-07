import { describe, expect, it } from 'vitest';
import { buildQuiz, rememberUnit, type SeenUnit } from './quiz';
import { mulberry } from '../study/testing';

const units: SeenUnit[] = [
  { french: 'raté', english: 'missed' },
  { french: 'la gare', english: 'the station' },
  { french: 'un truc', english: 'a thing' },
  { french: 'génial', english: 'brilliant' },
];

describe('buildQuiz', () => {
  it('asks about a word seen, with its own meaning and two others from the episode', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const quiz = buildQuiz(units, mulberry(seed))!;
      const asked = units.find((u) => u.french === quiz.french)!;
      expect(quiz.correct).toBe(asked.english);
      expect(quiz.answers).toHaveLength(3);
      expect(new Set(quiz.answers).size).toBe(3);
      expect(quiz.answers).toContain(quiz.correct);
      for (const a of quiz.answers) expect(units.map((u) => u.english)).toContain(a);
    }
  });

  it('puts the right answer in different places', () => {
    const places = new Set<number>();
    for (let seed = 1; seed <= 60; seed++) {
      const quiz = buildQuiz(units, mulberry(seed))!;
      places.add(quiz.answers.indexOf(quiz.correct));
    }
    expect(places).toEqual(new Set([0, 1, 2]));
  });

  it('needs three different meanings, and counts the same meaning once', () => {
    expect(buildQuiz(units.slice(0, 2))).toBeNull();
    expect(buildQuiz([...units.slice(0, 2), { french: 'rater', english: 'MISSED' }])).toBeNull();
    expect(buildQuiz([])).toBeNull();
  });

  it('ignores words with nothing to show', () => {
    expect(buildQuiz([...units.slice(0, 2), { french: '', english: 'x' }, { french: 'a', english: '  ' }])).toBeNull();
  });
});

describe('rememberUnit', () => {
  it('keeps one of each meaning, newest last, and a limited number', () => {
    let list: SeenUnit[] = [];
    list = rememberUnit(list, { french: 'raté', english: 'missed' });
    list = rememberUnit(list, { french: 'manqué', english: 'Missed' });
    expect(list).toEqual([{ french: 'manqué', english: 'Missed' }]);
    for (let i = 0; i < 100; i++) list = rememberUnit(list, { french: `m${i}`, english: `w${i}` }, 60);
    expect(list).toHaveLength(60);
    expect(list.at(-1)!.french).toBe('m99');
  });
});
