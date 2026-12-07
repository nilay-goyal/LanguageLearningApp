// Buttons and navigation shared by the onboarding cards and the popup. Values come from the screen files.
import type { ComponentChildren } from 'preact';
import { FEATURES } from '../config';
import { css } from './css';
import { COLOR, FONT } from './tokens';

export function ChevronsIcon({ size = 20, color = COLOR.white }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M5 5l5 5-5 5M11 5l5 5-5 5" stroke={color} stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

export function PlayIcon({ size = 16, color = COLOR.ink }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
      <path d="M4 2.5v9l7.5-4.5z" fill={color} />
    </svg>
  );
}

export interface PillButtonProps {
  label: ComponentChildren;
  onClick?: () => void;
  /** Shown on the right. Defaults to the double chevron. */
  icon?: ComponentChildren;
  height?: number;
  background?: string;
  color?: string;
  disabled?: boolean;
  ariaLabel?: string;
  testId?: string;
}

/** The black pill: label on the left, an icon on the right. Used for every primary action. */
export function PillButton({ label, onClick, icon, height = 54, background = COLOR.ink, color = COLOR.white, disabled, ariaLabel, testId }: PillButtonProps) {
  return (
    <button
      type="button"
      className="b bk"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      data-testid={testId}
      style={css({
        width: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background,
        color,
        border: 'none',
        borderRadius: 999,
        height,
        padding: '0 24px',
        fontFamily: FONT.body,
        fontSize: 16,
        fontWeight: 500,
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.4 : 1,
      })}
    >
      {label}
      {icon ?? <ChevronsIcon />}
    </button>
  );
}

export function ArrowIcon({ size = 16, color = COLOR.ink }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" stroke={color} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

export interface CircleButtonProps {
  label: ComponentChildren;
  /** A second, smaller line under the label ("About 1 minute"). */
  sub?: ComponentChildren;
  onClick?: () => void;
  /** The 40px circle on the right. */
  circle?: string;
  /** What goes in the circle. Defaults to an arrow. */
  icon?: ComponentChildren;
  disabled?: boolean;
  ariaLabel?: string;
  testId?: string;
}

/**
 * The bottom button of every onboarding card (V9): a black pill, 56px high, the label on the left, a 40px
 * coloured circle with an arrow on the right. There are no white bottom buttons.
 */
export function CircleButton({ label, sub, onClick, circle = COLOR.sun, icon, disabled, ariaLabel, testId }: CircleButtonProps) {
  return (
    <button
      type="button"
      className="b bk"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      data-testid={testId}
      style={css({
        width: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        background: COLOR.ink,
        color: COLOR.white,
        border: 'none',
        borderRadius: 999,
        height: 56,
        padding: '0 8px 0 22px',
        fontFamily: FONT.body,
        textAlign: 'left',
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.4 : 1,
      })}
    >
      <span style={css({ flex: 1, display: 'flex', flexDirection: 'column', lineHeight: 1.15 })}>
        <span style={css({ fontSize: 15, fontWeight: 600 })}>{label}</span>
        {sub && <span style={css({ fontSize: 11, fontWeight: 500, opacity: 0.7 })}>{sub}</span>}
      </span>
      <span style={css({ width: 40, height: 40, flex: 'none', borderRadius: '50%', background: circle, display: 'flex', alignItems: 'center', justifyContent: 'center' })}>
        {icon ?? <ArrowIcon />}
      </span>
    </button>
  );
}

/** The onboarding progress dots: the current step is a long dash. */
export function Dots({ count, index }: { count: number; index: number }) {
  return (
    <div role="img" aria-label={`Step ${index + 1} of ${count}`} style={css({ display: 'flex', gap: 6, justifyContent: 'center', alignItems: 'center' })}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} style={css({ width: i === index ? 22 : 6, height: 6, borderRadius: 3, background: COLOR.ink, opacity: i === index ? 1 : 0.25 })} />
      ))}
    </div>
  );
}

export type TabId = 'home' | 'words' | 'progress' | 'quests' | 'wardrobe';

/** The tabs people see. At launch: Home, Words, Progress. Quests and Wardrobe return behind their feature flags. */
export const TABS: { id: TabId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'words', label: 'Words' },
  { id: 'progress', label: 'Progress' },
  ...(FEATURES.quests ? [{ id: 'quests' as const, label: 'Quests' }] : []),
  ...(FEATURES.wardrobe ? [{ id: 'wardrobe' as const, label: 'Wardrobe' }] : []),
];

/** The small orange flower above the active tab. */
function TabFlower() {
  return (
    <svg width="14" height="14" viewBox="0 0 18 18" aria-hidden="true">
      <g fill={COLOR.tangerine} stroke={COLOR.ink} stroke-width="1.4">
        <circle cx="9" cy="4.6" r="3.6" />
        <circle cx="13.4" cy="9" r="3.6" />
        <circle cx="9" cy="13.4" r="3.6" />
        <circle cx="4.6" cy="9" r="3.6" />
      </g>
      <circle cx="9" cy="9" r="3" fill={COLOR.tangerine} />
    </svg>
  );
}

/** Text-only tabs on a cream strip with a hand-drawn wavy top line. Quests shows a red count. */
export function WavyNav({ active, onSelect, questsLeft = 0 }: { active: TabId; onSelect: (tab: TabId) => void; questsLeft?: number }) {
  return (
    <nav aria-label="Sections" style={css({ position: 'absolute', left: 0, right: 0, bottom: 0, height: 70 })}>
      <svg width="360" height="70" viewBox="0 0 360 70" aria-hidden="true" style={css({ position: 'absolute', left: 0, top: 0 })}>
        <path d="M0 16 C36 4 72 4 112 12 C152 20 186 22 226 12 C266 2 314 4 360 14 V70 H0 Z" fill={COLOR.cream} />
        <path d="M0 16 C36 4 72 4 112 12 C152 20 186 22 226 12 C266 2 314 4 360 14" fill="none" stroke={COLOR.ink} stroke-width="2" />
      </svg>
      <div style={css({ position: 'relative', display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end', height: '100%', padding: '0 6px 12px', boxSizing: 'border-box' })}>
        {TABS.map((tab) => {
          const on = tab.id === active;
          const badge = tab.id === 'quests' && questsLeft > 0;
          return (
            <button
              key={tab.id}
              type="button"
              style={css({
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 3,
                minWidth: 52,
                minHeight: 44,
                justifyContent: 'flex-end',
                textDecoration: 'none',
                color: COLOR.ink,
                opacity: on ? 1 : 0.5,
                fontFamily: FONT.display,
                fontSize: 15,
                fontWeight: on ? 700 : 600,
                letterSpacing: '-0.3px',
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
              })}
              data-testid={`tab-${tab.id}`}
              aria-current={on ? 'page' : undefined}
              onClick={() => onSelect(tab.id)}
            >
              {on ? <TabFlower /> : <span style={css({ display: 'block', height: 14 })} />}
              <span>
                {tab.label}
                {badge && <sup style={css({ fontFamily: FONT.body, fontSize: 10, fontWeight: 700, color: COLOR.coral, marginLeft: 1 })}>{questsLeft}</sup>}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
