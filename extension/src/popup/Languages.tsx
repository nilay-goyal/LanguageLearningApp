// The language switcher and the "Switch to Spanish?" dialog (V9LangSwitcher.dc.html, V9SwitchLanguage.dc.html).
// Both open over Home. "Add a language" and "Keep both with Pro" belong to the paid plan (Phase 6), so they only
// appear when ACCOUNTS_ENABLED is on.
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Language } from '../languages';
import { CircleButton, COLOR, css, FONT } from '../ui';

export interface LanguageRow {
  code: Language;
  short: string;
  name: string;
  /** "Lvl 11 · Sprout · 342 words". */
  meta: string;
  color: string;
  active: boolean;
}

/** Takes focus when it opens, and Escape closes it. */
function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return ref;
}

const scrim = (opacity: number) => css({ position: 'absolute', inset: 0, background: `rgba(18,18,18,${opacity})` });

export function ProTag({ small }: { small?: boolean }) {
  return (
    <span style={css({ fontSize: 12, fontWeight: 700, background: COLOR.sun, border: `2px solid ${COLOR.ink}`, borderRadius: 999, padding: small ? '1px 9px' : '3px 10px' })}>Pro</span>
  );
}

export interface LanguageSwitcherProps {
  rows: LanguageRow[];
  /** Accounts and the paid plan exist: show the note, the "Add a language" row and its Pro tag. */
  accounts: boolean;
  /** On the free plan: several languages at once is Pro. */
  free: boolean;
  /** There is another language to switch to. */
  canSwitch: boolean;
  onPick: (code: Language) => void;
  onDone: () => void;
  onAdd: () => void;
  onSwitch: () => void;
}

export function LanguageSwitcher({ rows, accounts, free, canSwitch, onPick, onDone, onAdd, onSwitch }: LanguageSwitcherProps) {
  const ref = useDialog(onDone);
  const note = free ? 'The free plan learns one language at a time. Pro learns several at once.' : 'One streak for all of them. Each has its own flower.';
  return (
    <div style={css({ position: 'absolute', inset: 0 })}>
      <div aria-hidden="true" style={scrim(0.5)} onClick={onDone} />
      <div
        ref={ref}
        role="dialog"
        aria-label="Your languages"
        data-testid="language-switcher"
        tabIndex={-1}
        style={css({ position: 'absolute', left: 0, right: 0, bottom: 0, background: COLOR.cream, borderRadius: '28px 28px 24px 24px', padding: '10px 18px 20px', boxSizing: 'border-box', color: COLOR.ink, fontFamily: FONT.body, outline: 'none' })}
      >
        <div aria-hidden="true" style={css({ width: 40, height: 5, borderRadius: 3, background: 'rgba(18,18,18,0.2)', margin: '0 auto 14px' })} />
        <div style={css({ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' })}>
          <h2 style={css({ margin: 0, fontFamily: FONT.display, fontSize: 26, fontWeight: 700, letterSpacing: '-0.8px' })}>Your languages</h2>
          <button type="button" className="b" data-testid="switcher-done" onClick={onDone} style={css({ minHeight: 44, display: 'flex', alignItems: 'center', fontSize: 14, fontWeight: 600, background: 'transparent', border: 'none', color: COLOR.ink, cursor: 'pointer', fontFamily: FONT.body })}>
            Done
          </button>
        </div>
        {accounts ? <p style={css({ margin: '2px 0 12px', fontSize: 13, opacity: 0.75 })}>{note}</p> : <div style={css({ height: 12 })} />}
        <div style={css({ display: 'flex', flexDirection: 'column', gap: 8 })}>
          {rows.map((l) => (
            <button
              key={l.code}
              type="button"
              className="b"
              data-testid={`switcher-${l.code}`}
              aria-pressed={l.active ? 'true' : 'false'}
              onClick={() => onPick(l.code)}
              style={css({ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 70, boxSizing: 'border-box', padding: '10px 14px', borderRadius: 24, fontFamily: FONT.body, color: COLOR.ink, cursor: 'pointer', ...(l.active ? { background: COLOR.white, border: `2.5px solid ${COLOR.ink}` } : { background: 'transparent', border: '2.5px solid rgba(18,18,18,0.12)' }) })}
            >
              <span aria-hidden="true" style={css({ width: 46, height: 46, flex: 'none', borderRadius: '50%', background: l.color, border: `2px solid ${COLOR.ink}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.display, fontSize: 15, fontWeight: 700 })}>{l.short}</span>
              <span style={css({ flex: 1, display: 'flex', flexDirection: 'column', textAlign: 'left' })}>
                <span style={css({ fontFamily: FONT.display, fontSize: 19, fontWeight: 700, letterSpacing: '-0.3px' })}>{l.name}</span>
                <span style={css({ fontSize: 12, opacity: 0.75 })}>{l.meta}</span>
              </span>
              {l.active && <span style={css({ fontSize: 12, fontWeight: 700, background: COLOR.ink, color: COLOR.white, borderRadius: 999, padding: '5px 10px' })}>Learning now</span>}
            </button>
          ))}
          {accounts && (
            <button type="button" className="b" data-testid="switcher-add" onClick={onAdd} style={css({ display: 'flex', alignItems: 'center', gap: 12, minHeight: 66, boxSizing: 'border-box', padding: '10px 14px', borderRadius: 24, border: '2px dashed rgba(18,18,18,0.35)', background: 'transparent', color: COLOR.ink, cursor: 'pointer', fontFamily: FONT.body, textAlign: 'left' })}>
              <span aria-hidden="true" style={css({ width: 46, height: 46, flex: 'none', borderRadius: '50%', background: COLOR.white, border: `2px solid ${COLOR.ink}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 500 })}>+</span>
              <span style={css({ flex: 1, fontFamily: FONT.display, fontSize: 18, fontWeight: 700 })}>Add a language</span>
              {free && <ProTag />}
            </button>
          )}
          {free && canSwitch && (
            <button type="button" className="b" data-testid="switcher-switch" onClick={onSwitch} style={css({ minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 600, color: COLOR.ink, background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: FONT.body })}>
              Switch to a different language
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export interface SwitchDialogProps {
  from: { name: string; short: string; color: string; words: number };
  to: { name: string; short: string; color: string };
  accounts: boolean;
  onSwitch: () => void;
  onPro: () => void;
  onCancel: () => void;
}

export function SwitchDialog({ from, to, accounts, onSwitch, onPro, onCancel }: SwitchDialogProps) {
  const ref = useDialog(onCancel);
  const saved = `Your ${from.name} level, ${from.words} words and flower are saved, so you can switch back whenever you like.`;
  const circle = (c: { short: string; color: string }) => (
    <span aria-hidden="true" style={css({ width: 54, height: 54, borderRadius: '50%', background: c.color, border: `2px solid ${COLOR.ink}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.display, fontSize: 17, fontWeight: 700 })}>{c.short}</span>
  );
  return (
    <div style={css({ position: 'absolute', inset: 0 })}>
      <div aria-hidden="true" style={scrim(0.55)} onClick={onCancel} />
      <div
        ref={ref}
        role="dialog"
        aria-labelledby="switch-title"
        data-testid="switch-dialog"
        tabIndex={-1}
        style={css({ position: 'absolute', left: 16, right: 16, top: 92, background: COLOR.cream, border: `2px solid ${COLOR.ink}`, borderRadius: 30, padding: '22px 20px 16px', boxSizing: 'border-box', color: COLOR.ink, fontFamily: FONT.body, outline: 'none' })}
      >
        <div style={css({ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 })}>
          {circle(from)}
          <svg width="34" height="16" viewBox="0 0 34 16" aria-hidden="true"><path d="M2 8h28M24 2l6 6-6 6" stroke={COLOR.ink} stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>
          {circle(to)}
        </div>
        <h2 id="switch-title" style={css({ margin: '14px 0 0', textAlign: 'center', fontFamily: FONT.display, fontSize: 26, fontWeight: 700, letterSpacing: '-0.8px' })}>Switch to {to.name}?</h2>
        <p style={css({ margin: '8px 0 0', textAlign: 'center', fontSize: 14, lineHeight: 1.45 })}>{accounts ? `The free plan learns one language at a time. ${saved}` : saved}</p>
        <div style={css({ marginTop: 18 })}>
          <CircleButton label={`Switch to ${to.name}`} onClick={onSwitch} circle={COLOR.sun} testId="switch-confirm" />
        </div>
        {accounts && (
          <button type="button" className="b" data-testid="switch-pro" onClick={onPro} style={css({ marginTop: 6, minHeight: 44, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 14, fontWeight: 700, color: COLOR.ink, background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: FONT.body })}>
            Keep both with <ProTag small />
          </button>
        )}
        <button type="button" className="b" data-testid="switch-cancel" onClick={onCancel} style={css({ minHeight: 40, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 600, color: COLOR.ink, background: 'transparent', border: 'none', opacity: 0.8, cursor: 'pointer', fontFamily: FONT.body })}>
          Cancel
        </button>
      </div>
    </div>
  );
}
