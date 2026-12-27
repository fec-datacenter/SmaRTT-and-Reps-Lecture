import { useEffect, useState } from 'react';
import { useSaved } from '../kit/saved';
import { MARK_NAMES, MARKS, Symbol, Wall, type Mark } from '../kit/Symbols';
import { MARKED } from '../kit/colors';
import { EMPTY, MARK_ABOVE, ROOM, tick } from './comesBack.model';
import type { StepProps } from './steps';

const MEANING: Record<Mark, string> = {
  clean: 'No queue on the way.',
  marked: 'ECN mark: a queue was building as I left. Fresh, but only yes or no.',
  trimmed: 'Trimmed: the queue was full. The switch cut the payload and sent the header on.',
  lost: 'Lost. You notice only after a timeout.',
};

export function ComesBack({ done, finish }: StepProps) {
  const [state, setState] = useState(EMPTY);
  const [senders, setSenders] = useState(1);
  const [cut, setCut] = useState(false);
  const [running, setRunning] = useState(false);
  const [seen, setSeen] = useSaved<Mark[]>('comesBack.seen', []);
  const step = () => setState((s) => tick(s, senders, cut));

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setState((s) => tick(s, senders, cut)), 550);
    return () => clearInterval(timer);
  }, [running, senders, cut]);
  useEffect(() => {
    const fresh = MARKS.filter((m) => !seen.includes(m) && state.reports.some((r) => r.mark === m));
    if (fresh.length) setSeen((s) => [...s, ...fresh]);
    if (seen.length === MARKS.length) finish();
  }, [state, seen, setSeen, finish]);

  const last = state.reports.findLast((r) => r.mark === 'clean' || r.mark === 'marked');
  return (
    <>
      <h1>Your couriers tell you about the road</h1>
      <div className="panes">
        <section className="panel stack">
          <svg className="chart" viewBox="0 0 700 128" role="img" aria-label={`${senders} senders share one queue. ${state.queue.length} of ${ROOM} places taken. ${cut ? 'The link behind it is cut.' : ''}`}>
            {Array.from({ length: 4 }, (_, i) => <g key={i} opacity={i < senders ? 1 : 0.18}><rect x={6} y={6 + i * 30} width={22} height={22} fill="#1c2b2a" /><path d={`M32 ${17 + i * 30}L150 62`} stroke="#1c2b2a" strokeWidth={2} /></g>)}
            <rect x={156} y={38} width={ROOM * 40 + 8} height={48} rx={5} fill="none" stroke="#1c2b2a" strokeWidth={2.5} />
            {state.queue.map((_, i) => <rect key={i} x={160 + (ROOM - 1 - i) * 40 + 4} y={44} width={32} height={36} rx={4} fill="#aab0bd" />)}
            <line x1={160 + (ROOM - MARK_ABOVE) * 40} x2={160 + (ROOM - MARK_ABOVE) * 40} y1={28} y2={96} stroke={MARKED} strokeWidth={2.5} strokeDasharray="5 4" />
            <text x={160 + (ROOM - MARK_ABOVE) * 40} y={114} textAnchor="middle" className="svg-note">marks if the queue reaches past here</text>
            <path d="M488 62H650" stroke={cut ? '#a9a59b' : '#1c2b2a'} strokeWidth={5} strokeDasharray={cut ? '4 12' : undefined} />
            <text x={569} y={48} textAnchor="middle" className="svg-note strong">{cut ? 'cut' : 'link'}</text>
            <rect x={655} y={46} width={32} height={32} fill="#8fa1a8" /><text x={671} y={96} textAnchor="middle" className="svg-note">receiver</text>
          </svg>
          <h3>Reports back at your desk{last && `. Last trip waited in the queue for ${last.waited} others`}</h3>
          <Wall rows={[state.reports.map((r) => r.mark)]} columns={24} names={false} step={27} rowHeight={32} label={state.reports.length ? `Last reports: ${state.reports.map((r) => MARK_NAMES[r.mark]).join(', ')}` : 'No reports yet'} empty />
          <div className="row">
            <button className="primary" onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Send packets'}</button>
            <button className="plain" onClick={step} disabled={running}>One step</button>
            <span className="row" role="group" aria-label="Senders">{[1, 2, 3, 4].map((n) => <button key={n} className="toggle number" aria-pressed={n === senders} aria-label={`${n} ${n === 1 ? 'sender' : 'senders'}`} onClick={() => setSenders(n)}>{n}</button>)} senders</span>
            <button className="toggle" aria-pressed={cut} onClick={() => setCut(!cut)}>Cut the link</button>
          </div>
        </section>
        <section className="panel stack">
          <p>You are a dispatcher in an office without windows. You learn about the roads only from couriers who return.</p>
          <p><strong>Make all four reports appear.</strong> Add senders, then cut the link.</p>
          <ul className="reports">
            {MARKS.map((m) => <li key={m} className={seen.includes(m) ? '' : 'quiet'}><Symbol mark={m} size={20} /><span><strong>{MARK_NAMES[m]}</strong>{seen.includes(m) && <><br /><span className="small">{MEANING[m]}</span></>}</span></li>)}
          </ul>
          {seen.includes('marked') && <p className="small"><strong>Delay</strong> says how long the queue was, but it is older news.</p>}
          {senders === 4 && <p className="small">Many senders, one receiver: this is called an <strong>incast</strong>.</p>}
          {done && <p className="answer" role="status">You have seen all four.</p>}
        </section>
      </div>
    </>
  );
}
