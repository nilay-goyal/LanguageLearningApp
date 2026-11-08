// "Turn on English subtitles" (V8SubtitlePrompt.dc.html): a card over the video on services where the extension
// can't switch the subtitle track itself (Prime Video, Crave). It points at the player's subtitle menu with a
// drawing of it, and stops coming back once English subtitles have been seen. It lives inside the caption
// layer's shadow root, so the service's styles can't reach it.
import { COLOR, css, FONT } from '../ui';

export interface SubtitlePromptProps {
  /** The service's name, like "Prime Video". */
  service: string;
  /** "They're on": look again for the subtitles. */
  onOn(): void;
  /** "Not now": leave it for this episode. */
  onLater(): void;
}

const button = { height: 46, borderRadius: 999, fontFamily: FONT.body, fontSize: 14, fontWeight: 600, cursor: 'pointer' } as const;

export function SubtitlePrompt({ service, onOn, onLater }: SubtitlePromptProps) {
  return (
    <>
      <div aria-hidden="true" style={css({ position: 'absolute', right: 70, bottom: 74, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', pointerEvents: 'none' })}>
        <div style={css({ width: 170, background: '#1A1D22', borderRadius: 12, padding: 8, boxSizing: 'border-box', color: COLOR.white, fontSize: 13, fontFamily: FONT.body, lineHeight: 'normal' })}>
          <div style={css({ padding: '6px 10px', opacity: 0.6, fontSize: 11, fontWeight: 600, letterSpacing: '0.6px', textTransform: 'uppercase' })}>Subtitles</div>
          <div style={css({ padding: '7px 10px', opacity: 0.7 })}>Off</div>
          <div style={css({ padding: '7px 10px', borderRadius: 8, background: COLOR.sun, color: COLOR.ink, fontWeight: 700, display: 'flex', justifyContent: 'space-between' })}>English <span>✓</span></div>
          <div style={css({ padding: '7px 10px', opacity: 0.7 })}>Français</div>
        </div>
        <svg width="40" height="34" viewBox="0 0 40 34" style={css({ marginRight: 4 })}>
          <path d="M30 2 C30 18 22 24 8 28" stroke={COLOR.sun} stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="1 7" />
          <path d="M14 22 L6 29 L16 32" stroke={COLOR.sun} stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>

      <div role="dialog" aria-label="Turn on English subtitles" data-testid="subtitle-prompt" style={css({ position: 'absolute', left: 28, top: 28, width: 340, background: COLOR.cream, color: COLOR.ink, borderRadius: 28, padding: '20px 20px 18px', boxSizing: 'border-box', fontFamily: FONT.body, textAlign: 'left', lineHeight: 'normal', pointerEvents: 'auto' })}>
        <div style={css({ display: 'flex', gap: 12, alignItems: 'flex-start' })}>
          <svg width="58" height="58" viewBox="0 0 120 120" aria-hidden="true" style={css({ flex: 'none' })}>
            <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width="5"><circle cx="60" cy="32" r="26" /><circle cx="88" cy="60" r="26" /><circle cx="60" cy="88" r="26" /><circle cx="32" cy="60" r="26" /></g>
            <g fill={COLOR.tangerine}><circle cx="60" cy="32" r="26" /><circle cx="88" cy="60" r="26" /><circle cx="60" cy="88" r="26" /><circle cx="32" cy="60" r="26" /><circle cx="60" cy="60" r="31" /></g>
            <circle cx="49" cy="56" r="7.5" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="50.5" cy="57" r="3.6" fill={COLOR.ink} />
            <circle cx="71" cy="56" r="7.5" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="72.5" cy="57" r="3.6" fill={COLOR.ink} />
            <path d="M51 70 Q60 78 69 70" stroke={COLOR.ink} stroke-width="2.6" fill="none" stroke-linecap="round" />
            <circle cx="41" cy="69" r="4" fill={COLOR.pink} /><circle cx="79" cy="69" r="4" fill={COLOR.pink} />
            <g transform="rotate(-12 64 20)"><ellipse cx="64" cy="20" rx="30" ry="11" fill={COLOR.ink} /><circle cx="67" cy="8" r="4" fill={COLOR.ink} /></g>
          </svg>
          <div>
            <div style={css({ fontFamily: FONT.display, fontSize: 22, fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.5px' })}>Turn on English subtitles</div>
            <div style={css({ fontSize: 13, lineHeight: 1.4, marginTop: 6 })}>{service} keeps them off by default. Open the speech-bubble menu and pick <b>English</b>. We take it from there.</div>
          </div>
        </div>
        <div style={css({ display: 'flex', gap: 8, marginTop: 16 })}>
          <button type="button" data-testid="prompt-on" onClick={onOn} style={css({ ...button, flex: 1, border: 'none', background: COLOR.ink, color: COLOR.white })}>They're on</button>
          <button type="button" data-testid="prompt-later" onClick={onLater} style={css({ ...button, padding: '0 18px', border: `2px solid ${COLOR.ink}`, background: 'transparent', color: COLOR.ink })}>Not now</button>
        </div>
        <div style={css({ fontSize: 11, marginTop: 10, opacity: 0.7 })}>We'll stop asking once we see English subtitles.</div>
      </div>
    </>
  );
}
