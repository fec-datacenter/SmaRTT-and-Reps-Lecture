import { useState } from 'react';
import type { StepProps } from './steps';

const FITS = 8, MAX = 20;

export function HowMany({ done, finish }: StepProps) {
  const [out, setOut] = useState(2);
  const moving = Math.min(out, FITS), waiting = out - moving;
  return (
    <>
      <h1>How many couriers should be out at once?</h1>
      <div className="panes">
        <section className="panel stack">
          <svg className="chart" viewBox="0 0 700 150" role="img" aria-label={`${moving} of ${FITS} places on the road are used. ${waiting} packets wait in the queue.`}>
            <text x={0} y={18} className="svg-note strong">Waiting in the queue: {waiting}</text>
            {Array.from({ length: waiting }, (_, i) => <rect key={i} x={236 - i * 20} y={50} width={14} height={36} rx={3} fill="#7d879a" />)}
            <text x={280} y={18} className="svg-note strong">On the road, there and back</text>
            <rect x={262} y={42} width={432} height={52} rx={26} fill="#f3f0e2" stroke="#1c2b2a" strokeWidth={2.5} />
            {Array.from({ length: FITS }, (_, i) => <rect key={i} x={284 + i * 50} y={52} width={36} height={32} rx={4} fill={i < moving ? '#1c2b2a' : 'none'} stroke="#8b8878" strokeDasharray={i < moving ? undefined : '4 4'} />)}
            <text x={262} y={124} className="svg-note">Speed: {Math.round((moving / FITS) * 100)}% of the link</text>
            <text x={694} y={124} textAnchor="end" className="svg-note">Extra delay: {waiting ? `${waiting} packets` : 'none'}</text>
          </svg>
          <div className="player">
            <label htmlFor="out">Window</label>
            <input id="out" type="range" min={1} max={MAX} value={out} aria-valuetext={`${out} packets. Speed ${Math.round((moving / FITS) * 100)} percent, ${waiting} waiting.`} onChange={(e) => { const n = Number(e.target.value); setOut(n); if (n === FITS) finish(); }} />
            <output className="clock">{out}</output>
          </div>
        </section>
        <section className="panel stack">
          <p>You may send a new courier only when an old one returns. The number out at once is your <strong>congestion window</strong>.</p>
          <p><strong>Find the smallest window that fills the link.</strong></p>
          {done && <p className="answer" role="status">{FITS} is enough. Fewer leaves the link partly empty. More is not faster: the extra packets only wait in the queue.</p>}
          {done && <p className="small quiet">Here the road always holds {FITS}. In a real network this changes all the time.</p>}
        </section>
      </div>
    </>
  );
}
