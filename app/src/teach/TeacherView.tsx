import { useCallback, useEffect, useState } from 'react';
import { BLOCKS, SESSION_LENGTH } from '../class/blocks';
import { ClassSite } from '../class/ClassSite';
import { HARD_QUESTIONS, NOTES } from '../data/teacherNotes';
import { BLOCK_WORDS } from '../data/words';
import { Dialog } from '../kit/Dialog';
import { useSaved } from '../kit/saved';
import './teach.css';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function TeacherView() {
  const [index, setIndex] = useState(0);
  const [list, setList] = useState(false);
  const block = BLOCKS[index], notes = NOTES[block.id], next = BLOCKS[index + 1];
  const onBlock = useCallback((i: number) => setIndex(i), []);
  return (
    <div className="teach">
      <aside className="notes stack" aria-label="Teacher notes">
        <Timer key={block.session} session={block.session} from={block.from} to={block.to} />
        <h2>{block.name}</h2>
        <p><strong>Lead.</strong> {notes.lead}</p>
        <p><strong>Second.</strong> {notes.second}</p>
        {notes.say && <p className="answer">They should be able to say: “{notes.say}”</p>}
        {notes.ifLate && <p className="small">If you are late. {notes.ifLate}</p>}
        <div className="next-word">
          {next ? <>Next word:<strong>{BLOCK_WORDS[next.id]}</strong></> : 'Last block.'}
        </div>
        <button className="toggle" onClick={() => setList(true)}>All words and hard questions</button>
      </aside>
      <ClassSite teacher onBlock={onBlock} />
      <Dialog title="All words and hard questions" open={list} onClose={() => setList(false)}>
        <table>
          <thead><tr><th>Block</th><th>Minutes</th><th>Word</th></tr></thead>
          <tbody>{BLOCKS.map((b) => <tr key={b.id}><td>Session {b.session}: {b.name}</td><td>{b.from}–{b.to}</td><td><strong>{BLOCK_WORDS[b.id] ?? 'none'}</strong></td></tr>)}</tbody>
        </table>
        {HARD_QUESTIONS.map(([q, a]) => <p key={q}><strong>{q}</strong> {a}</p>)}
      </Dialog>
    </div>
  );
}

/** Minutes gone in this session, against the plan. Keeps running if the page is loaded again. */
function Timer({ session, from, to }: { session: 1 | 2; from: number; to: number }) {
  const [started, setStarted] = useSaved<number | null>(`timer.${session}`, null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const gone = started === null ? 0 : Math.max(0, now - started) / 1000;
  const late = gone / 60 - to;
  return (
    <div className="timer">
      <div className="row spread">
        <span className="big">{clock(gone)}</span>
        <button className="toggle" onClick={() => { setStarted(started === null ? Date.now() : null); setNow(Date.now()); }}>{started === null ? `Start session ${session}` : 'Reset'}</button>
      </div>
      <p className="small">Plan: minutes {from}–{to} of {SESSION_LENGTH}.{started !== null && late > 0 && <strong> {Math.ceil(late)} min behind.</strong>}</p>
    </div>
  );
}
