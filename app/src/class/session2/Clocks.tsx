import { useState } from 'react';
import { MARKED } from '../../kit/colors';
import { useSaved } from '../../kit/saved';
import { Symbol } from '../../kit/Symbols';
import { combination, QUEUE, runQueue, type Combination } from './queue';

const TICKS = runQueue();
const COMBINATIONS: Record<Combination, { signs: string; means: string }> = {
  clear: { signs: 'No mark, on time', means: 'The road is clear.' },
  starting: { signs: 'Mark, but on time', means: 'A queue is starting. The mark sees it first.' },
  full: { signs: 'Mark and late', means: 'The queue is really long.' },
  draining: { signs: 'No mark, but late', means: 'The queue has just drained. The delay is old news.' },
};

export function Clocks() {
  const [t, setT] = useState(0);
  const [furthest, setFurthest] = useSaved('clocks.furthest', 0);
  const now = TICKS[t], here = combination(now);
  const found = new Set(TICKS.slice(0, furthest + 1).map(combination));
  const all = found.size === 4;
  function move(to: number) {
    setT(to);
    setFurthest((f) => Math.max(f, to));
  }
  return (
    <>
      <h1>When do ECN and delay disagree?</h1>
      <div className="panes">
        <section className="panel stack">
          <Queue t={t} />
          <Lines t={t} furthest={furthest} />
          <div className="player">
            <input type="range" min={0} max={TICKS.length - 1} value={t} aria-label="Time" onChange={(e) => move(Number(e.target.value))}
              aria-valuetext={`Tick ${t}. ${now.waiting} still waiting. ${COMBINATIONS[here].signs}.`} />
            <output className="clock">tick {t}</output>
          </div>
        </section>
        <section className="panel stack">
          <p><strong>SMaRTT</strong> decides how much a sender may have in flight. It reads two signals:</p>
          <p><strong>ECN</strong>: a mark, set by who still waits as the packet <em>leaves</em>.<br /><strong>Delay</strong>: how long the packet waited, decided when it <em>arrived</em>.</p>
          <p><strong>Drag time. Find all four combinations.</strong></p>
          <ul className="found" aria-label="Combinations found">
            {(Object.keys(COMBINATIONS) as Combination[]).map((c) => (
              <li key={c} className={c === here ? 'here' : ''}>
                {found.has(c) ? <><strong>{COMBINATIONS[c].signs}</strong>{all && <> · {COMBINATIONS[c].means}</>}</> : <span className="quiet">not found yet</span>}
              </li>
            ))}
          </ul>
          {all && <p className="answer" role="status">ECN is fresh but says only yes or no. Delay is detailed but old.</p>}
          {all && <p className="small quiet">NSCC is the version of SMaRTT that Ultra Ethernet standardised, also drawing on STrack.</p>}
        </section>
      </div>
    </>
  );
}

const W = 700;

function Queue({ t }: { t: number }) {
  const { waiting, found, marked } = TICKS[t], step = 15.5, exit = 590;
  return (
    <svg className="chart" viewBox={`0 0 ${W} 104`} role="img" aria-label={`${waiting} packets wait. The packet leaving now found ${found} before it, and leaves ${waiting} behind. ${marked ? 'It gets a mark.' : 'It gets no mark.'}`}>
      <text x={0} y={14} className="svg-note">Still waiting: {waiting}</text>
      <rect x={exit - 32 * step - 4} y={24} width={32 * step + 6} height={34} fill="none" stroke="#8b8878" strokeWidth={1.5} />
      {Array.from({ length: waiting }, (_, i) => <rect key={i} x={exit - (i + 1) * step} y={30} width={11} height={22} rx={2} fill={i >= QUEUE.markAbove ? '#7d879a' : '#b9bfca'} />)}
      <line x1={exit - QUEUE.markAbove * step - 2} x2={exit - QUEUE.markAbove * step - 2} y1={20} y2={66} stroke={MARKED} strokeWidth={2} strokeDasharray="4 3" />
      <text x={exit - QUEUE.markAbove * step - 2} y={80} textAnchor="middle" className="svg-note">mark if more than {QUEUE.markAbove} still wait</text>
      <rect x={exit + 26} y={26} width={26} height={30} rx={3} fill="#1d2433" />
      <g transform={`translate(${exit + 64} 33)`}>{marked ? <Symbol mark="marked" size={17} /> : <Symbol mark="clean" size={17} />}</g>
      <text x={exit + 40} y={14} textAnchor="middle" className="svg-note">leaving now</text>
      <text x={exit + 100} y={80} textAnchor="end" className="svg-note">waited {found}</text>
    </svg>
  );
}

function Lines({ t, furthest }: { t: number; furthest: number }) {
  const left = 62, x = (i: number) => left + (i / (TICKS.length - 1)) * (W - left - 6), base = 150, y = (n: number) => base - n * 2.7;
  const seen = TICKS.slice(0, furthest + 1);
  return (
    <svg className="chart" viewBox={`0 0 ${W} 156`} role="img" aria-label={`ECN and delay over time, drawn as far as you have dragged. Now: ${COMBINATIONS[combination(TICKS[t])].signs}.`}>
      <text x={0} y={25} className="svg-note strong">ECN</text>
      <line x1={left} x2={W - 6} y1={20} y2={20} stroke="#d9d6cd" strokeWidth={2} />
      {seen.map((k, i) => k.marked && <rect key={i} x={x(i) - 3.3} y={12} width={6.7} height={16} fill={MARKED} />)}
      <text x={0} y={110} className="svg-note strong">Delay</text>
      <line x1={left} x2={W - 6} y1={base} y2={base} stroke="#d9d6cd" strokeWidth={2} />
      <line x1={left} x2={W - 6} y1={y(QUEUE.lateFrom)} y2={y(QUEUE.lateFrom)} stroke="#8b8878" strokeDasharray="4 4" />
      <text x={W - 6} y={y(QUEUE.lateFrom) - 5} textAnchor="end" className="svg-note">late</text>
      <polyline points={seen.map((k, i) => `${x(i)},${y(k.found)}`).join(' ')} fill="none" stroke="#1d2433" strokeWidth={2.5} />
      <line x1={x(t)} x2={x(t)} y1={4} y2={base} stroke="#1f5fd0" strokeWidth={2} />
    </svg>
  );
}
