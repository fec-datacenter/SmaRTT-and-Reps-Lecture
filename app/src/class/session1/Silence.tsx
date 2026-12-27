import { useEffect, useMemo, useState } from 'react';
import { deadSpine } from '../../data/quoted';
import { silence, SPINE_DIES_AT } from '../../data/scenarios';
import type { RunResult } from '../../engine/types';
import { Predict, QuickCheck, UeSimulator, us, YourRun } from '../../kit/parts';
import { prepare, useRun } from '../../kit/run';
import { RunView } from '../../kit/RunView';
import { useSaved } from '../../kit/saved';

type Mode = 'guessing' | 'freezing';
const BOX = 8, JUST_NOW = 25;

export function Silence() {
  const [guess, setGuess] = useSaved<string | null>('silence.guess', null);
  const [frozen, setFrozen] = useSaved('silence.frozen', false);
  const [mode, setMode] = useState<Mode>(frozen ? 'freezing' : 'guessing');
  useEffect(() => prepare(silence.guessing, silence.freezing), []);
  const settings = guess ? silence[mode] : null;
  return (
    <>
      <h1>At {SPINE_DIES_AT} µs, one spine dies</h1>
      <div className="panes">
        <div className="stack">
        <section className="panel">
          <div className="row" role="group" aria-label="When a card never returns">
            <button className="toggle" aria-pressed={mode === 'guessing'} onClick={() => setMode('guessing')}>Keep guessing</button>
            <button className="toggle" aria-pressed={mode === 'freezing'} disabled={!guess} onClick={() => { setMode('freezing'); setFrozen(true); }}>Stop guessing</button>
          </div>
          <RunView settings={settings} host={{ id: 8, name: 'you' }} label={`Network running REPS. Spine 1 dies at ${SPINE_DIES_AT} microseconds and drops everything sent to it.`}>
            {(run, time) => <CardBox result={run.result} time={time} />}
          </RunView>
        </section>
        {frozen && <QuickCheck question="Why does REPS without freezing keep hitting a dead link?" answer="Too few reports come back. The card box is empty, so it guesses." fix="Play “Keep guessing” in slow motion from 100 µs and watch the card box." />}
        </div>
        <section className="panel stack">
          <p>We run REPS. From now on, reports come back <strong>in groups of four</strong> (ACK bundling). So REPS often runs out of clean cards, and has to draw.</p>
          <Predict question="Packets to the dead spine vanish: no mark, no report. What will REPS do?" value={guess} onChoose={setGuess}
            options={[['avoid', 'Leave the dead road at once'], ['hit', 'Keep hitting it by chance'], ['stop', 'Stop sending']]} />
          {guess && <p className="answer" role="status">It keeps hitting it. No report means nothing to reuse, so it draws, and one draw in eight is dead.</p>}
          {guess && !frozen && <p><strong>Now switch to “Stop guessing”.</strong></p>}
          {frozen && <p className="answer">After a timeout, REPS stops drawing and goes round the last cards it knows are good. This is called <strong>freezing</strong>.</p>}
          {guess && (
            <table className="divide">
              <thead><tr><th>Slowest flow</th><th><UeSimulator /></th><th><YourRun /></th></tr></thead>
              <tbody>
                <Result mode="guessing" name="Keep guessing" quoted={deadSpine.withoutFreezing} />
                {frozen && <Result mode="freezing" name="Stop guessing" quoted={deadSpine.withFreezing} />}
              </tbody>
            </table>
          )}
          {frozen && <p className="small quiet">Freezing is in the REPS paper. The Ultra Ethernet (UE) standard does not mention it.</p>}
        </section>
      </div>
    </>
  );
}

function Result({ mode, name, quoted }: { mode: Mode; name: string; quoted: number }) {
  const { run } = useRun(silence[mode]);
  return <tr><td>{name}</td><td>{us(quoted)}</td><td>{run ? us(run.result.slowestFlow) : '…'}</td></tr>;
}

/** Your own box of good cards, and how much guessing goes on everywhere. */
function CardBox({ result, time }: { result: RunResult; time: number }) {
  const { choices } = result.recording!;
  const { waiting, guessed } = useMemo(() => {
    let waiting = 0, all = 0, random = 0;
    for (let i = 0; i < choices.time.length && choices.time[i] <= time; i++) {
      if (choices.flow[i] === 0) waiting = choices.waiting[i];
      if (choices.time[i] > time - JUST_NOW) { all++; random += choices.guessed[i]; }
    }
    return { waiting, guessed: all ? random / all : 0 };
  }, [choices, time]);
  return (
    <div className="row spread small">
      <span className="row">Your good cards: <span className="slots" role="img" aria-label={`${waiting} of ${BOX}`}>{Array.from({ length: BOX }, (_, i) => <i key={i} className={i < waiting ? 'full' : ''} />)}</span></span>
      <span>Drawn at random just now, all senders: <strong>{Math.round(guessed * 100)}%</strong></span>
    </div>
  );
}
