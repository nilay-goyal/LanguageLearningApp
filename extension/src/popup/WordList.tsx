// The Words tab as a list (V9WordList.dc.html): every word met in the shows, weakest first, each with how many
// times it has been seen and a four-step strength bar. The Cloud / List switch at the top moves between this and
// the word cloud. The design's "last in {show}" is left out: no show names are kept.
import { useState } from 'preact/hooks';
import { type Progress, STRENGTH_LABELS, type Strength, wordCounts, wordRows } from '../progress';
import { COLOR, css, FONT } from '../ui';
import { Card } from './common';

export type WordsView = 'cloud' | 'list';

/** The Cloud / List switch. */
export function ViewSwitch({ view, onChange, compact }: { view: WordsView; onChange: (view: WordsView) => void; compact?: boolean }) {
  const item = (id: WordsView, label: string) => {
    const on = view === id;
    return (
      <button
        key={id}
        type="button"
        className="b"
        data-testid={`view-${id}`}
        aria-pressed={on ? 'true' : 'false'}
        onClick={() => onChange(id)}
        style={css({ height: compact ? 32 : 36, display: 'flex', alignItems: 'center', padding: compact ? '0 12px' : '0 14px', borderRadius: 999, border: 'none', fontFamily: FONT.body, fontSize: 13, fontWeight: 600, cursor: 'pointer', ...(on ? { background: COLOR.ink, color: COLOR.white } : { background: 'transparent', color: COLOR.ink }) })}
      >
        {label}
      </button>
    );
  };
  return (
    <div role="group" aria-label="View" style={css({ display: 'flex', background: 'rgba(255,255,255,0.55)', borderRadius: 999, padding: 3 })}>
      {item('cloud', 'Cloud')}
      {item('list', 'List')}
    </div>
  );
}

const barColour = (s: Strength) => (s === 1 ? COLOR.tangerine : s === 4 ? COLOR.ink : COLOR.cobalt);

/** Four pills, filled up to the word's strength. */
export function StrengthBar({ strength }: { strength: Strength }) {
  const fill = barColour(strength);
  return (
    <svg width="56" height="12" viewBox="0 0 56 12" role="img" aria-label={STRENGTH_LABELS[strength]} data-strength={strength}>
      <g stroke={COLOR.ink} stroke-width="1.5">
        {[1, 15, 29, 43].map((x, i) => (
          <rect key={x} x={x} y="1" width="12" height="10" rx="5" fill={i + 1 <= strength ? fill : 'transparent'} />
        ))}
      </g>
    </svg>
  );
}

export function WordList({ progress: p, now, language, view, onView }: { progress: Progress; now: number; language: string; view: WordsView; onView: (view: WordsView) => void }) {
  const [tab, setTab] = useState<'seen' | 'saved'>('seen');
  const counts = wordCounts(p);
  const rows = wordRows(p, tab, now);
  const tabs: ['seen' | 'saved', string][] = [
    ['seen', `All seen · ${counts.seen.toLocaleString('en')}`],
    ['saved', `Saved · ${counts.saved.toLocaleString('en')}`],
  ];
  const hint = tab === 'saved' ? `${counts.saved.toLocaleString('en')} words you starred while watching. Fading ones first.` : `${counts.seen.toLocaleString('en')} words you have met in shows. Fading ones first.`;
  return (
    <Card background={COLOR.pink} testId="tab-words-card">
      <div style={css({ padding: '16px 18px 0', display: 'flex', alignItems: 'center', gap: 8 })}>
        <span style={css({ flex: 1, fontFamily: FONT.display, fontSize: 26, fontWeight: 700, letterSpacing: '-0.8px' })}>Words</span>
        <ViewSwitch view={view} onChange={onView} />
      </div>
      <div role="group" aria-label="Which words" style={css({ display: 'flex', gap: 6, padding: '12px 18px 4px' })}>
        {tabs.map(([id, label]) => {
          const on = tab === id;
          return (
            <button key={id} type="button" className="b" data-testid={`list-tab-${id}`} aria-pressed={on ? 'true' : 'false'} onClick={() => setTab(id)} style={css({ height: 34, padding: '0 12px', borderRadius: 999, fontFamily: FONT.body, fontSize: 12, fontWeight: 600, cursor: 'pointer', ...(on ? { background: COLOR.ink, color: COLOR.white, border: 'none' } : { background: 'transparent', color: COLOR.ink, border: '1.5px solid rgba(18,18,18,0.3)' }) })}>
              {label}
            </button>
          );
        })}
      </div>
      <p data-testid="list-hint" style={css({ margin: '4px 18px 6px', fontSize: 12, opacity: 0.8 })}>{rows.length === 0 ? 'Nothing here yet. Words appear as you watch.' : hint}</p>
      <ul data-testid="word-list" tabIndex={0} aria-label="Your words, scroll to see more" style={css({ listStyle: 'none', margin: 0, padding: '0 18px', maxHeight: 372, overflowY: 'auto' })}>
        {rows.map((r) => (
          <li key={`${r.french}|${r.english}`} data-testid="list-row" data-strength={r.strength} style={css({ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderBottom: '1.5px solid rgba(18,18,18,0.12)' })}>
            <span style={css({ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' })}>
              <span style={css({ display: 'flex', alignItems: 'center', gap: 6 })}>
                <span lang={language} style={css({ fontFamily: FONT.display, fontSize: 18, fontWeight: 600, letterSpacing: '-0.3px' })}>{r.french}</span>
                {r.saved && (
                  <svg width="13" height="13" viewBox="0 0 14 14" role="img" aria-label="Saved">
                    <path d="M7 1l1.8 3.8 4.2.5-3.1 2.9.8 4.1L7 10.3 3.3 12.3l.8-4.1L1 5.3l4.2-.5z" fill={COLOR.ink} />
                  </svg>
                )}
              </span>
              <span style={css({ fontSize: 12, opacity: 0.75 })}>{r.english} · seen {r.seen}×</span>
            </span>
            <span style={css({ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 })}>
              <StrengthBar strength={r.strength} />
              <span style={css({ fontSize: 11, fontWeight: 600 })}>{STRENGTH_LABELS[r.strength]}</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
