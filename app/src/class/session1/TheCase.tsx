import { useEffect, useState } from 'react';
import { theCase as quoted, type CaseChoice } from '../../data/quoted';
import { theCase } from '../../data/scenarios';
import type { RunResult } from '../../engine/types';
import { UeSimulator, us, YourRun } from '../../kit/parts';
import { prepare, useRun } from '../../kit/run';
import { RunView } from '../../kit/RunView';
import { useSaved } from '../../kit/saved';
import { Key, markOf, Wall, type Mark } from '../../kit/Symbols';
import type { BlockProps } from '../blocks';

type Act = Exclude<CaseChoice, 'nothing'>;
const NAMES: Record<Act, string> = { move: 'Move', slowDown: 'Slow down' };
const PER_ROW = 20, ROWS = 3;
/** Long enough for the queues to fill, so the couriers tell the real story. */
const LISTEN_FROM = 20;

function heard({ recording }: RunResult) {
  const { reports } = recording!;
  const marks: Mark[] = [];
  for (let i = 0; i < reports.time.length && marks.length < PER_ROW * ROWS; i++)
    if (reports.flow[i] === 0 && reports.time[i] >= LISTEN_FROM) marks.push(markOf(reports.kind[i]));
  return Array.from({ length: ROWS }, (_, r) => marks.slice(r * PER_ROW, (r + 1) * PER_ROW));
}

export function TheCase({ seat }: BlockProps) {
  const version = seat ?? 'A';
  const [tried, setTried] = useSaved<Act[]>('case', []);
  const [reveal, setReveal] = useState(false);
  const before = useRun(theCase[version].nothing);
  const last = tried.at(-1);
  const after = useRun(last ? theCase[version][last] : null);
  useEffect(() => prepare(theCase[version].nothing, theCase[version].move, theCase[version].slowDown), [version]);

  const q = quoted[version];
  if (reveal) return <Reveal back={() => setReveal(false)} />;
  return (
    <>
      <h1>Your couriers are coming back with bad news</h1>
      <div className="panes even">
        <section className="panel stack">
          <h3>What you hear, card 41</h3>
          {before.run ? <Wall rows={heard(before.run.result)} columns={PER_ROW} names={false} step={25} rowHeight={33} label="60 returning couriers in order. About seven in ten came back empty. All the others are marked. None is clean." />
            : before.error ? <p className="problem" role="alert">The network model stopped: {before.error} Look at your neighbour's screen. <button className="link" onClick={before.retry}>Try again</button></p>
            : <p className="busy" role="status">Your couriers are on their way…</p>}
          <p>Everything that returns full is marked. Seven in ten come back empty.</p>
          <Key />
        </section>
        <section className="panel stack">
          <h3>You can do one thing. Vote by hand, then tap.</h3>
          <div className="two-choices">
            <button className="choice" aria-pressed={last === 'move'} onClick={() => setTried((t) => [...t.filter((x) => x !== 'move'), 'move'])}><strong>Move</strong>take another road</button>
            <button className="choice" aria-pressed={last === 'slowDown'} onClick={() => setTried((t) => [...t.filter((x) => x !== 'slowDown'), 'slowDown'])}><strong>Slow down</strong>send fewer couriers</button>
          </div>
          <p className="small quiet">Two others in your rack are sending too. Your choice applies to all three of you.</p>
          <div className="divide" role="status">
            <table>
              <thead><tr><th><UeSimulator /></th><th>Before</th><th>{last ? NAMES[last] : 'After'}</th></tr></thead>
              <tbody>
                <tr><td>Slowest flow</td><td>{us(q.nothing.us)}</td><td><strong>{last ? us(q[last].us) : '?'}</strong></td></tr>
                <tr><td>Resent per packet</td><td>{q.nothing.resends.toFixed(1)}</td><td><strong>{last ? q[last].resends.toFixed(1) : '?'}</strong></td></tr>
              </tbody>
            </table>
            {last && after.run && <p className="small quiet"><YourRun /> {us(after.run.result.slowestFlow)}, {after.run.result.resendsPerPacket.toFixed(1)} resent per packet</p>}
          </div>
          {last && <p><strong>Now turn your laptop to the person next to you.</strong></p>}
          {last && <div><button className="plain" onClick={() => setReveal(true)}>We compared. Show both networks</button></div>}
        </section>
      </div>
    </>
  );
}

const CASES = {
  A: { title: 'Seat A: one unlucky road', cause: 'Three receivers. All three flows share one spine; seven others sit idle.' },
  B: { title: 'Seat B: one busy door', cause: 'One receiver. The roads are free, but all three flows end at one door.' },
};

function Reveal({ back }: { back: () => void }) {
  return (
    <>
      <h1>Same news, opposite answers</h1>
      <div className="panes even">
        {(['A', 'B'] as const).map((v) => (
          <section className="panel stack" key={v}>
            <h2>{CASES[v].title}</h2>
            <RunView settings={theCase[v].nothing} stillAt={100} label={`${CASES[v].title}. ${CASES[v].cause}`} />
            <p>{CASES[v].cause}</p>
            <table>
              <thead><tr><th><UeSimulator /></th><th>Slowest flow</th><th>Resent per packet</th></tr></thead>
              <tbody>
                {(['nothing', 'move', 'slowDown'] as const).map((c) => {
                  const best = (v === 'A') === (c === 'move') && c !== 'nothing';
                  return <tr key={c} className={best ? 'strong' : ''}><td>{c === 'nothing' ? 'Do nothing' : NAMES[c]}</td><td>{us(quoted[v][c].us)}</td><td>{quoted[v][c].resends.toFixed(2)}</td></tr>;
                })}
              </tbody>
            </table>
          </section>
        ))}
      </div>
      <p className="answer"><strong>One courier's road can't tell you what is wrong.</strong> <button className="link" onClick={back}>Back to your case</button></p>
    </>
  );
}
