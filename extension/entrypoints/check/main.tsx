// The recall check: French on its own, a typed meaning, one item at a time. No multiple
// choice, and no answers shown, because showing them would teach the never-shown words
// and spoil the comparison. The same page runs the 20-word baseline on day 0 and day 14.
import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Grade } from '../../../shared/protocol';
import { PAGE_CSS } from '../../src/pages/style';
import { EVENTS_MESSAGE, EXPOSURE_KEY, GRADE_MESSAGE, USAGE_KEY } from '../../src/settings';
import { type ExposureStore, shownItemCount } from '../../src/study/exposure';
import { type Answered, afterRound, buildRound, isPhase, type Phase, phaseForDue, type RoundItem, scoreLine, toEvent } from '../../src/study/round';
import { dueCheck, newUsage, type Usage } from '../../src/study/usage';

const GRADE_CHUNK = 20;

const INTRO: Record<Phase, { title: string; body: string }> = {
  baseline0: { title: 'A quick word check', body: 'Twenty common French words, so we know where you are starting. Type what each one means. If you have no idea, say so; that is useful too. It takes about five minutes.' },
  baseline14: { title: 'Two weeks in', body: 'First the same twenty words as on day one, then a short check on words from your shows. Type what each one means, or say you have no idea.' },
  check: { title: 'A two-minute check', body: 'A few French words and phrases, one at a time. Type what each means. Some you will have seen on screen and some you will not. Answers are not shown until the study ends.' },
  followup: { title: 'One last check', body: 'A week after you stopped. Type what each word or phrase means, or say you have no idea.' },
};

type Screen =
  | { kind: 'loading' }
  | { kind: 'nothing'; message: string }
  | { kind: 'intro'; phase: Phase; items: RoundItem[] }
  | { kind: 'ask'; phase: Phase; items: RoundItem[]; index: number; answered: Answered[] }
  | { kind: 'saving'; phase: Phase; answered: Answered[]; failed: boolean }
  | { kind: 'done'; line: string };

const send = <T,>(message: object): Promise<T | null> => browser.runtime.sendMessage(message).catch(() => null) as Promise<T | null>;

async function gradeAll(answered: Answered[]): Promise<Grade[] | null> {
  const grades: Grade[] = [];
  for (let i = 0; i < answered.length; i += GRADE_CHUNK) {
    const chunk = answered.slice(i, i + GRADE_CHUNK);
    const reply = await send<{ ok: boolean; grades: Grade[] | null }>({
      type: GRADE_MESSAGE,
      items: chunk.map((a) => ({ french: a.french, gold: a.gold, answer: a.answer })),
    });
    if (!reply?.ok || !reply.grades || reply.grades.length !== chunk.length) return null;
    grades.push(...reply.grades);
  }
  return grades;
}

function Check() {
  const [screen, setScreen] = useState<Screen>({ kind: 'loading' });

  useEffect(() => {
    void (async () => {
      const stored = await browser.storage.local.get([USAGE_KEY, EXPOSURE_KEY]);
      const now = Date.now();
      const usage = (stored[USAGE_KEY] as Usage | undefined) ?? newUsage(now);
      const exposure = stored[EXPOSURE_KEY] as ExposureStore | undefined;
      const asked = new URLSearchParams(location.search).get('phase');
      const phase = isPhase(asked) ? asked : phaseForDue(dueCheck(usage, exposure ? shownItemCount(exposure) : 0, now));
      if (!phase) return setScreen({ kind: 'nothing', message: 'No check is due right now. Keep watching, and the toolbar icon will show a dot when one is ready.' });
      const items = buildRound(phase, exposure, now);
      if (items.length === 0) return setScreen({ kind: 'nothing', message: "There aren't enough words to check yet. Keep watching and try again in a few days." });
      setScreen({ kind: 'intro', phase, items });
    })();
  }, []);

  const finish = async (phase: Phase, answered: Answered[]) => {
    setScreen({ kind: 'saving', phase, answered, failed: false });
    const needsGrading = answered.some((a) => a.answer.trim() !== '');
    const grades = needsGrading ? await gradeAll(answered) : answered.map((): Grade => 'noidea');
    if (!grades) return setScreen({ kind: 'saving', phase, answered, failed: true });
    const graded = answered.map((a, i): Answered => ({ ...a, grade: a.answer.trim() === '' ? 'noidea' : grades[i]! }));
    const now = Date.now();
    await send({ type: EVENTS_MESSAGE, events: graded.map((a, i) => ({ at: now, event: toEvent(a, i + 1) })) });
    const stored = await browser.storage.local.get(USAGE_KEY);
    const usage = (stored[USAGE_KEY] as Usage | undefined) ?? newUsage(now);
    await browser.storage.local.set({ [USAGE_KEY]: afterRound(usage, phase, graded, now) });
    setScreen({ kind: 'done', line: scoreLine(graded) });
  };

  return (
    <main>
      <style>{PAGE_CSS}</style>
      {screen.kind === 'loading' && <p class="muted">Loading...</p>}
      {screen.kind === 'nothing' && (
        <>
          <h1>Nothing to check</h1>
          <p data-testid="nothing">{screen.message}</p>
        </>
      )}
      {screen.kind === 'intro' && (
        <>
          <h1>{INTRO[screen.phase].title}</h1>
          <p>{INTRO[screen.phase].body}</p>
          <div class="actions">
            <button class="primary" data-testid="begin" onClick={() => setScreen({ kind: 'ask', phase: screen.phase, items: screen.items, index: 0, answered: [] })}>Begin</button>
          </div>
        </>
      )}
      {screen.kind === 'ask' && <Ask key={screen.index} screen={screen} onAnswer={(a) => {
        const answered = [...screen.answered, a];
        if (answered.length === screen.items.length) void finish(screen.phase, answered);
        else setScreen({ ...screen, index: screen.index + 1, answered });
      }} />}
      {screen.kind === 'saving' && (
        screen.failed ? (
          <>
            <h1>Couldn't save your answers</h1>
            <p>The service couldn't be reached. Your answers are still here.</p>
            <div class="actions"><button class="primary" data-testid="retry" onClick={() => void finish(screen.phase, screen.answered)}>Try again</button></div>
          </>
        ) : <p class="muted">Saving...</p>
      )}
      {screen.kind === 'done' && (
        <>
          <h1>Done</h1>
          <p data-testid="score">{screen.line}</p>
          <p class="muted">You can close this tab and go back to your show.</p>
        </>
      )}
    </main>
  );
}

function Ask({ screen, onAnswer }: { screen: Extract<Screen, { kind: 'ask' }>; onAnswer(a: Answered): void }) {
  const item = screen.items[screen.index]!;
  const [text, setText] = useState('');
  const shownAt = useRef(performance.now());
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const submit = (answer: string) => onAnswer({ ...item, answer, grade: 'wrong', ms: performance.now() - shownAt.current });
  const percent = (screen.index / screen.items.length) * 100;

  return (
    <>
      <div class="progress"><div style={{ width: `${percent}%` }} /></div>
      <small>{screen.index + 1} of {screen.items.length}</small>
      <div class="word" data-testid="word">{item.french}</div>
      <input
        ref={input} type="text" maxLength={200} autocomplete="off" spellcheck={false} placeholder="What does it mean?"
        data-testid="answer" value={text} onInput={(e) => setText(e.currentTarget.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) submit(text.trim()); }}
      />
      <div class="actions">
        <button class="primary" data-testid="next" disabled={!text.trim()} onClick={() => submit(text.trim())}>Next</button>
        <button class="quiet" data-testid="noidea" onClick={() => submit('')}>No idea</button>
      </div>
    </>
  );
}

render(<Check />, document.getElementById('app')!);
