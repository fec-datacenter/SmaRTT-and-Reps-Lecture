import { useEffect, useMemo, useState } from 'react';
import { finale, type Answer } from '../../data/quoted';
import { wallDays } from '../../data/scenarios';
import type { Settings } from '../../engine/types';
import { can3D } from '../../kit/Network3D';
import { UeSimulator, us } from '../../kit/parts';
import { prepare, useRun } from '../../kit/run';
import { RunView } from '../../kit/RunView';
import { useSaved } from '../../kit/saved';
import { Key, Wall } from '../../kit/Symbols';
import { read, wallsOf } from './wall';

type Day = 1 | 2 | 3;
const COLUMNS = 22;
const ANSWERS: Record<Answer, string> = { move: 'Move', slowDown: 'Slow down', stopGuessing: 'Stop guessing' };
const healthy = wallDays.healthy(2);
const DAYS: Record<Day, { settings: Settings; best: Answer; pattern: string; cause: string; typical: (w: { bad: number; silent: number }) => boolean; note?: string }> = {
  1: { settings: wallDays.slowSpine(2), best: 'move', pattern: 'Some roads complain', cause: 'One spine runs at a quarter of its speed. The queues grow only there.', typical: (w) => w.bad === 2 && w.silent === 0 },
  2: { settings: wallDays.deadSpine(2), best: 'stopGuessing', pattern: 'Some roads are silent', cause: 'One spine is dead. No queue, no mark: only silence.', typical: (w) => w.bad === 0 && w.silent === 2, note: 'Today, reports come in groups of four.' },
  3: { settings: wallDays.incast(2), best: 'slowDown', pattern: 'All roads complain', cause: 'Sixteen senders, one receiver. The queue is at the last door, and every road leads there.', typical: (w) => w.bad >= 15 },
};
const describe = (w: { bad: number; silent: number }) => `Wall of 16 cards. ${16 - w.bad - w.silent} rows mostly clean, ${w.bad} rows mostly marked or empty, ${w.silent} rows silent.`;

/** The walls of one day, and a sender whose wall is typical for it. */
function useWall(settings: Settings, typical: (w: { bad: number; silent: number }) => boolean) {
  const state = useRun(settings);
  const view = useMemo(() => {
    if (!state.run) return null;
    const walls = wallsOf(state.run.result, settings.flows.length);
    const sender = Math.max(0, walls.findIndex((w) => typical(read(w))));
    return { rows: walls[sender], host: settings.flows[sender].src, summary: read(walls[sender]) };
  }, [state.run, settings, typical]);
  return { ...state, view };
}
const allClean = (w: { bad: number; silent: number }) => w.bad + w.silent === 0;

export function Reopen() {
  const [votes, setVotes] = useSaved<Partial<Record<Day, Answer>>>('reopen.votes', {});
  const [threeD, setThreeD] = useSaved('reopen.3d', false);
  const [able] = useState(can3D);
  const [day, setDay] = useState<Day>(1);
  const { settings, best, pattern, cause, typical, note } = DAYS[day];
  const vote = votes[day] ?? null;
  const reference = useWall(healthy, allClean), today = useWall(settings, typical);
  const done = ([1, 2, 3] as const).every((d) => votes[d]);
  useEffect(() => prepare(healthy, ...Object.values(DAYS).map((d) => d.settings)), []);
  return (
    <>
      <div className="row spread">
        <h1>{vote ? pattern : `Day ${day}: what is wrong?`}</h1>
        <div className="row" role="group" aria-label="Day">
          {([1, 2, 3] as const).map((d) => <button key={d} className="toggle" aria-pressed={d === day} disabled={d > 1 && !votes[(d - 1) as Day]} onClick={() => setDay(d)}>Day {d}</button>)}
        </div>
      </div>
      <div className="panes walls">
        <section className="panel stack">
          <div className="two-walls">
            {!vote && (
              <div>
                <h3>A healthy day</h3>
                {reference.view ? <Wall rows={reference.view.rows} columns={COLUMNS} names={false} step={14} rowHeight={19.5} label={describe(reference.view.summary)} /> : <p className="busy">Listening…</p>}
              </div>
            )}
            <div>
              <h3>Day {day}</h3>
              {today.view ? <Wall rows={today.view.rows} columns={COLUMNS} step={14} rowHeight={19.5} label={describe(today.view.summary)} />
                : today.error ? <p className="problem" role="alert">The network model stopped: {today.error} <button className="link" onClick={today.retry}>Try again</button></p>
                : <p className="busy" role="status">Your couriers are on their way…</p>}
            </div>
            {vote && (
              <div className="reveal">
                <div className="row spread">
                  <h3>The network behind the wall</h3>
                  {able && <button className="toggle" aria-pressed={threeD} onClick={() => setThreeD(!threeD)}>3D</button>}
                </div>
                <RunView threeD={threeD && able} settings={settings} host={today.view ? { id: today.view.host, name: 'you' } : undefined} label={`Network on day ${day}. ${cause}`} />
              </div>
            )}
          </div>
          <Key />
        </section>
        <section className="panel stack">
          {!vote && <p>Each row is one card: what your couriers told you. You are spraying. {note && <strong>{note}</strong>}</p>}
          {vote ? <p>You voted: <strong>{ANSWERS[vote].toLowerCase()}</strong>.</p> : <p><strong>Vote by hand, then tap.</strong></p>}
          {!vote && <div className="stack tight" role="group" aria-label={`Your answer for day ${day}`}>
            {(Object.keys(ANSWERS) as Answer[]).map((a) => <button key={a} className="choice" disabled={!today.view} onClick={() => setVotes((v) => ({ ...v, [day]: a }))}>{ANSWERS[a]}</button>)}
          </div>}
          {vote && (
            <div className="stack" role="status">
              <p className="answer"><strong>{pattern} → {ANSWERS[best].toLowerCase()}.</strong> {cause}</p>
              <table>
                <thead><tr><th><UeSimulator /></th><th>Slowest flow</th><th>Resent per packet</th></tr></thead>
                <tbody>{(Object.keys(ANSWERS) as Answer[]).map((a) => <tr key={a} className={a === best ? 'strong' : ''}><td>{ANSWERS[a]}</td><td>{us(finale[day][a].us)}</td><td>{finale[day][a].resends.toFixed(2)}</td></tr>)}</tbody>
              </table>
              {day < 3 && <div><button className="primary" onClick={() => setDay((day + 1) as Day)}>Day {day + 1}</button></div>}
            </div>
          )}
          <p className="small quiet">Simplified: cards dealt evenly, half-busy network. Results come from the full network.</p>
        </section>
      </div>
      {done && day === 3 && <p className="summary-line"><span><strong>Some</strong> complain → move.</span> <span><strong>All</strong> complain → slow down.</span> <span><strong>Silent</strong> → stop guessing.</span></p>}
    </>
  );
}
