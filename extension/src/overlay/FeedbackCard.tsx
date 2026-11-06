// The short question after an episode. It sits bottom-left for fifteen seconds and then
// fades, never over a scene. Plain on purpose: the real end-of-episode card is designed later.

export type FeedbackStage = 'enjoy' | 'follow' | 'thanks';

export interface FeedbackCardProps {
  stage: FeedbackStage;
  onEnjoy(value: 1 | 2 | 3 | 4 | 5): void;
  onFollow(value: 'yes' | 'mostly' | 'no'): void;
}

export const FEEDBACK_CSS = `
.card {
  position: absolute;
  left: 3%;
  bottom: 12%;
  width: 260px;
  padding: 12px 14px;
  border-radius: 8px;
  background: rgba(25, 25, 25, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #fff;
  font: 14px/1.4 -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif;
  pointer-events: auto;
  animation: rise 200ms ease-out;
}
@keyframes rise { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
.card .q { font-weight: 600; margin-bottom: 8px; }
.card .row { display: flex; gap: 6px; }
.card button {
  flex: 1;
  padding: 6px 0;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.06);
  color: inherit;
  border-radius: 6px;
  font: inherit;
  cursor: pointer;
}
.card button:hover { background: rgba(47, 111, 237, 0.55); border-color: rgba(47, 111, 237, 0.9); }
.card .scale { display: flex; justify-content: space-between; margin-top: 4px; font-size: 11px; color: rgba(255, 255, 255, 0.55); }
`;

export function FeedbackCard({ stage, onEnjoy, onFollow }: FeedbackCardProps) {
  if (stage === 'thanks') {
    return <div class="card" data-testid="feedback">Thanks.</div>;
  }
  if (stage === 'enjoy') {
    return (
      <div class="card" data-testid="feedback">
        <div class="q">Did you enjoy that?</div>
        <div class="row">
          {([1, 2, 3, 4, 5] as const).map((n) => (
            <button key={n} data-testid={`enjoy-${n}`} onClick={() => onEnjoy(n)}>{n}</button>
          ))}
        </div>
        <div class="scale"><span>Not at all</span><span>A lot</span></div>
      </div>
    );
  }
  return (
    <div class="card" data-testid="feedback">
      <div class="q">Could you follow the story?</div>
      <div class="row">
        <button data-testid="follow-yes" onClick={() => onFollow('yes')}>Yes</button>
        <button data-testid="follow-mostly" onClick={() => onFollow('mostly')}>Mostly</button>
        <button data-testid="follow-no" onClick={() => onFollow('no')}>No</button>
      </div>
    </div>
  );
}
