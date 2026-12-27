import { useState } from 'react';
import type { StepProps } from './steps';

const NORMAL = [560, 600, 540, 580];
const MAX = 2000, SLOW = 1200;

export function Slowest({ done, finish }: StepProps) {
  const [time, setTime] = useState(done ? 1600 : NORMAL[2]);
  const flows = NORMAL.map((t, i) => (i === 2 ? time : t));
  const end = Math.max(...flows), x = (t: number) => 70 + (t / MAX) * 560;
  return (
    <>
      <h1>When does the job move on?</h1>
      <div className="panes">
        <section className="panel stack">
          <svg className="chart" viewBox="0 0 700 220" role="img" aria-label={`Four flows. They finish after ${flows.join(', ')} microseconds. The training step ends after ${end}.`}>
            {flows.map((t, i) => {
              const y = 14 + i * 42;
              return (
                <g key={i}>
                  <text x={0} y={y + 20} className="svg-note strong">Flow {i + 1}</text>
                  <rect x={x(t)} y={y} width={x(end) - x(t)} height={28} className="waiting" />
                  <rect x={70} y={y} width={x(t) - 70} height={28} rx={4} fill={i === 2 ? '#1c2b2a' : '#aab0bd'} />
                  {end - t > 150 && <text x={(x(t) + x(end)) / 2} y={y + 19} textAnchor="middle" className="svg-note">waiting</text>}
                </g>
              );
            })}
            <line x1={x(end)} x2={x(end)} y1={4} y2={188} stroke="#1c2b2a" strokeWidth={2.5} />
            <text x={x(end)} y={208} textAnchor="middle" className="svg-note strong">step ends: {end} µs</text>
          </svg>
          <div className="player">
            <label htmlFor="slow">Flow 3 takes</label>
            <input id="slow" type="range" min={NORMAL[2]} max={MAX} step={20} value={time} aria-valuetext={`${time} microseconds`} onChange={(e) => { const t = Number(e.target.value); setTime(t); if (t >= SLOW) finish(); }} />
            <output className="clock">{time} µs</output>
          </div>
        </section>
        <section className="panel stack">
          <p>Many computers train one AI model together. After each step, they exchange results. Each exchange is a <strong>flow</strong>.</p>
          <p>The next step starts only when <strong>every</strong> flow has arrived.</p>
          <p><strong>Slow down flow 3 until the step takes twice as long.</strong></p>
          {done && <p className="answer" role="status">Three flows were fast, and it didn't help. So we measure one number: the time of the <strong>slowest flow</strong>.</p>}
        </section>
      </div>
    </>
  );
}
