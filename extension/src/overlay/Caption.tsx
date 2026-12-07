// The caption layer drawn over the video in place of Netflix's own captions.
// It copies Netflix's type and placement so it can't be told apart from them.
import type { RunUnit } from '../subtitles/ttml';
import type { Block } from './display';
import { FEEDBACK_CSS, FeedbackCard, type FeedbackStage } from './FeedbackCard';
import { SubtitlePrompt, type SubtitlePromptProps } from './SubtitlePrompt';
import { EndCard, type EndCardProps } from './EndCard';
import { HoverLayer, type HoverProps } from './HoverCard';

/** A French word's identity, to tell which one the hover card is for. */
export const unitKey = (unit: RunUnit) => `${unit.french}|${unit.english}`;

export interface CaptionStyle {
  /** Font size as a fraction of the picture height. */
  fontRatio: number;
  color: string;
  fontFamily: string;
  fontWeight: string;
  textShadow: string;
}

export const DEFAULT_CAPTION_STYLE: CaptionStyle = {
  fontRatio: 0.045,
  color: '#fff',
  fontFamily: "'Netflix Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif",
  fontWeight: '500',
  textShadow: 'rgba(0, 0, 0, 0.9) 0 0 7px, rgba(0, 0, 0, 0.9) 0 1px 2px',
};

export interface CaptionProps {
  /** The product build: yellow French, and French words that can be hovered. The study build keeps its plain tint. */
  product?: boolean;
  /** The hover card, the paused note and the mini bar, while a French word is being looked at. */
  hover?: HoverProps | null;
  /** The end-of-episode card, over the credits. */
  endCard?: EndCardProps | null;
  onWord?: (unit: RunUnit, rect: DOMRect) => void;
  onWordLeave?: () => void;
  blocks: Block[];
  /** Video box in viewport pixels. */
  box: { left: number; top: number; width: number; height: number };
  style: CaptionStyle;
  debug?: string;
  /** A short confirmation, such as after pressing R. */
  toast?: string;
  /** The question after an episode, when one is showing. */
  feedback?: { stage: FeedbackStage; onEnjoy(value: 1 | 2 | 3 | 4 | 5): void; onFollow(value: 'yes' | 'mostly' | 'no'): void } | null;
  /** "Turn on English subtitles", on services where the viewer has to. */
  subtitlePrompt?: SubtitlePromptProps | null;
  /** Show the translated words in a warm tint (the default). Off, they look like the rest of the caption. */
  tint?: boolean;
  /** A first-time tip, drawn next to the caption: once ever for each. It never pauses the video. */
  tip?: 'hover' | 'reveal' | null;
}

export const CAPTION_CSS = `
:host { all: initial; }
.layer {
  position: fixed;
  pointer-events: none;
  z-index: 2147483000;
}
.block {
  position: absolute;
  max-width: 88%;
  transform: translateX(-50%);
  line-height: 1.22;
  text-align: center;
}
.line { white-space: pre-wrap; text-wrap: balance; }
.l2 { color: #f2e3be; }
.product .l2 { color: #ffe04a; }
.product.plain .l2 { color: inherit; }
.word { pointer-events: auto; cursor: pointer; }
.product .word.active { color: #dccbff; border-bottom: 3px solid #b66bec; padding: 0 2px; }
.reveal { display: block; font-size: 0.72em; opacity: 0.8; margin-top: 0.15em; }
.debug {
  position: absolute;
  top: 12px;
  left: 12px;
  font: 11px/1.4 ui-monospace, Menlo, Consolas, monospace;
  color: rgba(255, 255, 255, 0.55);
}
.toast {
  position: absolute;
  top: 7%;
  right: 3%;
  padding: 6px 12px;
  border-radius: 6px;
  background: rgba(25, 25, 25, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #fff;
  font: 13px/1.3 -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif;
}
${FEEDBACK_CSS}
.tip {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  padding: 7px 14px;
  border-radius: 999px;
  background: #f6f3ec;
  color: #121212;
  border: 2px solid #121212;
  font: 600 14px/1.2 -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif;
  text-shadow: none;
  pointer-events: none;
}
.tip.above { bottom: calc(100% + 10px); }
.tip.below { top: calc(100% + 10px); }
.tip kbd {
  display: inline-block;
  margin: 0 2px;
  padding: 0 6px;
  border: 1.5px solid #121212;
  border-radius: 5px;
  font: 700 12px/17px -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif;
}
`;

export function Caption({ blocks, box, style, debug, toast, feedback, subtitlePrompt, tint, product, hover, endCard, tip, onWord, onWordLeave }: CaptionProps) {
  // The tip sits beside the first caption that has a changed word in it.
  const tipBlock = tip ? blocks.findIndex((b) => b.lines.some((l) => l.some((r) => r.unit))) : -1;
  const fontSize = `${Math.min(72, Math.max(14, box.height * style.fontRatio))}px`;
  const active = hover ? unitKey(hover.state.unit) : null;
  return (
    <div class={`${product ? 'layer product' : 'layer'}${tint === false ? ' plain' : ''}`} style={{ left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` }}>
      {blocks.map((block, b) => (
        <div
          class="block"
          key={b}
          data-testid="caption-block"
          style={{
            left: `${block.x * 100}%`,
            [block.y]: `${block.offset * 100}%`,
            fontSize,
            color: style.color,
            fontFamily: style.fontFamily,
            fontWeight: style.fontWeight,
            textShadow: style.textShadow,
          }}
        >
          {b === tipBlock && tip && (
            <div class={`tip ${block.y === 'top' ? 'below' : 'above'}`} data-testid="tip" role="status">
              {tip === 'hover' ? 'Hover this word' : <>Hold <kbd>E</kbd> for the full English line</>}
            </div>
          )}
          {block.lines.map((line, l) => (
            <div class="line" key={l}>
              {line.map((run, r) => {
                if (product && run.unit && onWord) {
                  const unit = run.unit;
                  return (
                    <span
                      key={r}
                      class={`l2 word${active === unitKey(unit) ? ' active' : ''}`}
                      data-testid="french-word"
                      onMouseEnter={(e) => onWord(unit, (e.currentTarget as HTMLElement).getBoundingClientRect())}
                      onMouseLeave={onWordLeave}
                    >
                      {run.text}
                    </span>
                  );
                }
                const cls = run.l2 ? 'l2' : run.reveal ? 'reveal' : undefined;
                return run.italic ? <i key={r} class={cls}>{run.text}</i> : <span key={r} class={cls}>{run.text}</span>;
              })}
            </div>
          ))}
        </div>
      ))}
      {hover && <HoverLayer {...hover} />}
      {endCard && <EndCard {...endCard} />}
      {subtitlePrompt && <SubtitlePrompt {...subtitlePrompt} />}
      {toast && <div class="toast" data-testid="toast">{toast}</div>}
      {feedback && <FeedbackCard stage={feedback.stage} onEnjoy={feedback.onEnjoy} onFollow={feedback.onFollow} />}
      {debug && <div class="debug" data-testid="debug-label">{debug}</div>}
    </div>
  );
}
