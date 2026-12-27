import { useState } from 'react';
import { vote } from '../../data/quoted';
import { Predict, QuickCheck, UeSimulator, us } from '../../kit/parts';
import { useSaved } from '../../kit/saved';
import { Symbol } from '../../kit/Symbols';
import type { Combination } from './queue';

const ACTIONS = { grow: 'Grow', gently: 'Grow gently', leave: 'Leave it alone', cut: 'Cut' } as const;
type Action = keyof typeof ACTIONS;
const SMARTT: Record<Combination, { action: Action; why: string }> = {
  clear: { action: 'grow', why: 'The road is clear.' },
  draining: { action: 'gently', why: 'The queue has just drained.' },
  starting: { action: 'leave', why: 'A queue is starting. REPS moves first.' },
  full: { action: 'cut', why: 'Really congested. Cut, if the average delay is high too.' },
};

export function Cases() {
  const [step, setStep] = useSaved<'grid' | 'loops' | 'vote'>('cases.step', 'grid');
  const [picks, setPicks] = useSaved<Partial<Record<Combination, Action>>>('cases.picks', {});
  const [compared, setCompared] = useSaved('cases.compared', false);
  if (step === 'loops') return <Loops next={() => setStep('vote')} back={() => setStep('grid')} />;
  if (step === 'vote') return <Vote back={() => setStep('loops')} />;

  const full = Object.keys(picks).length === 4;
  const cell = (c: Combination, name: string) => {
    const right = SMARTT[c];
    return (
      <td>
        <select aria-label={name} value={picks[c] ?? ''} disabled={compared} onChange={(e) => setPicks((p) => ({ ...p, [c]: e.target.value as Action }))}>
          <option value="" disabled>Choose…</option>
          {(Object.keys(ACTIONS) as Action[]).map((a) => <option key={a} value={a}>{ACTIONS[a]}</option>)}
        </select>
        {compared && <p className="answer"><strong>{ACTIONS[right.action]}.</strong> {right.why}</p>}
      </td>
    );
  };
  return (
    <>
      <h1>What should happen to the window?</h1>
      <section className="panel stack">
        <p>The <strong>congestion window</strong> is how much may be in flight. Fill the four boxes with your neighbour. Use each action once.</p>
        <table className="grid">
          <thead><tr><td /><th scope="col">Delay low</th><th scope="col">Delay high</th></tr></thead>
          <tbody>
            <tr><th scope="row"><Symbol mark="clean" /> No ECN mark</th>{cell('clear', 'No mark, delay low')}{cell('draining', 'No mark, delay high')}</tr>
            <tr><th scope="row"><Symbol mark="marked" /> ECN mark</th>{cell('starting', 'Mark, delay low')}{cell('full', 'Mark, delay high')}</tr>
          </tbody>
        </table>
        <div className="row">
          {!compared ? <button className="primary" disabled={!full} onClick={() => setCompared(true)}>Compare with SMaRTT</button>
            : <button className="primary" onClick={() => setStep('loops')}>Why leave it alone?</button>}
        </div>
      </section>
    </>
  );
}

function Loops({ next, back }: { next: () => void; back: () => void }) {
  return (
    <>
      <h1>Two loops read the same mark</h1>
      <div className="panes">
        <div className="stack">
          <section className="panel">
            <svg className="chart" viewBox="0 0 700 250" role="img" aria-label="Two separate loops. The ECN bit on a returning report goes to both. REPS uses it to pick the next card. SMaRTT combines it with delay and trims to set the window. There is no connection between REPS and SMaRTT.">
              <defs><marker id="tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#1c2b2a" /></marker></defs>
              <g className="box"><rect x={10} y={92} width={150} height={66} rx={10} /><text x={85} y={120}>A report returns</text><text x={85} y={142} className="light">card, mark, delay</text></g>
              <g className="box"><rect x={290} y={14} width={170} height={66} rx={10} /><text x={375} y={42}>REPS</text><text x={375} y={64} className="light">reads the mark</text></g>
              <g className="box"><rect x={290} y={170} width={170} height={66} rx={10} /><text x={375} y={198}>SMaRTT</text><text x={375} y={220} className="light">mark, delay, trims</text></g>
              <g className="box end"><rect x={560} y={14} width={130} height={66} rx={10} /><text x={625} y={42}>Which card</text><text x={625} y={64}>next?</text></g>
              <g className="box end"><rect x={560} y={170} width={130} height={66} rx={10} /><text x={625} y={198}>How many</text><text x={625} y={220}>in flight?</text></g>
              <g stroke="#1c2b2a" strokeWidth={2.5} fill="none" markerEnd="url(#tip)">
                <path d="M160 112C225 105 230 50 286 47" /><path d="M160 138C225 145 230 200 286 203" /><path d="M460 47H556" /><path d="M460 203H556" />
              </g>
              <path d="M375 88V162" stroke="#a9a59b" strokeWidth={2} strokeDasharray="5 5" /><text x={387} y={130} className="svg-note">never talk to each other</text>
            </svg>
          </section>
          <QuickCheck question="ECN mark, delay low. Who acts?" answer="REPS drops the card. The window stays." fix="Follow the two arrows separately: one mark, two readers." />
        </div>
        <section className="panel stack">
          <p>A mark with low delay means a queue is only starting. REPS drops that card at once, so the next packets take other roads.</p>
          <p className="answer">If the window shrank too, the sender would slow down for a problem that moving already solves.</p>
          <p>But SMaRTT has <strong>one window for all roads</strong>. It cuts only when the <strong>average</strong> delay is high. That works like a vote.</p>
          <div className="row"><button className="primary" onClick={next}>Try the vote</button><button className="link" onClick={back}>Back to the four cases</button></div>
        </section>
      </div>
    </>
  );
}

const share = (n: number) => `${Math.round(n * 100)}%`;

function Vote({ back }: { back: () => void }) {
  const [guess, setGuess] = useSaved<string | null>('cases.guess', null);
  const [bad, setBad] = useState(0);
  const [seen, setSeen] = useSaved('cases.seen', [0]);
  const x = (i: number) => 60 + i * 68;
  return (
    <>
      <h1>How many bad roads until the vote cuts?</h1>
      <div className="panes">
        <div className="stack">
          <section className="panel">
            <h3>Flows whose window the vote has cut <UeSimulator /></h3>
            <svg className="chart" viewBox="0 0 680 210" role="img" aria-label={guess ? `With ${bad} of 8 roads at half speed, the vote cut the window of ${share(vote.flowsCut[bad])} of flows.` : 'Empty chart. Guess first.'}>
              <line x1={30} x2={650} y1={178} y2={178} stroke="#8b8878" strokeWidth={1.5} />
              {vote.flowsCut.map((cut, i) => {
                const h = cut * 190, shown = guess && seen.includes(i);
                return (
                  <g key={i}>
                    {shown && <rect x={x(i) - 22} y={178 - Math.max(h, 2)} width={44} height={Math.max(h, 2)} rx={3} fill={i === bad ? '#1c2b2a' : '#aab0bd'} />}
                    {shown && <text x={x(i)} y={170 - h} textAnchor="middle" className="svg-note strong">{share(cut)}</text>}
                    <text x={x(i)} y={200} textAnchor="middle" className={`svg-note ${i === bad ? 'strong' : ''}`}>{i}</text>
                  </g>
                );
              })}
            </svg>
            <div className="player">
              <label htmlFor="bad">Roads at half speed</label>
              <input id="bad" type="range" min={0} max={8} value={bad} disabled={!guess} aria-valuetext={`${bad} of 8`} onChange={(e) => { const n = Number(e.target.value); setBad(n); setSeen((s) => (s.includes(n) ? s : [...s, n])); }} />
              <output className="clock">{bad} of 8</output>
            </div>
          </section>
          {seen.length > 2 && <QuickCheck question="1 of 8 paths is badly delayed and nothing is trimmed. Does the window get cut?" answer="Usually not. The average stays low." fix="Move the slider together, from 0 to 3." />}
        </div>
        <section className="panel stack">
          <p>We spray, so every road is used. Some roads run at half speed.</p>
          <Predict question="From how many bad roads of 8 does the vote start to cut windows?" value={guess} onChoose={setGuess} options={[['1', '1'], ['3', '3'], ['6', '6 or more']]} />
          {guess && (
            <table className="divide">
              <thead><tr><th>Slowest flow <UeSimulator /></th><th>All healthy</th><th>{bad} bad</th></tr></thead>
              <tbody>
                <tr><td>Rate control on</td><td>{us(vote.withRateControl[0])}</td><td><strong>{us(vote.withRateControl[bad])}</strong></td></tr>
                <tr><td>Rate control off</td><td>{us(vote.withoutRateControl[0])}</td><td><strong>{us(vote.withoutRateControl[bad])}</strong></td></tr>
              </tbody>
            </table>
          )}
          {guess && !seen.includes(1) && <p><strong>Move the slider. Start with 1 bad road.</strong></p>}
          {seen.includes(1) && <p className="answer" role="status">With 1 bad road, the vote cuts nobody. Yet rate control makes the job slower: 973 instead of 737 µs. <strong>So who shrank the window?</strong></p>}
          <div><button className="link" onClick={back}>Back to the two loops</button></div>
        </section>
      </div>
    </>
  );
}
