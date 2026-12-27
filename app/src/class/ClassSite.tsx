import { useEffect, useRef, useState } from 'react';
import { GLOSSARY } from '../data/words';
import { Dialog } from '../kit/Dialog';
import { prepare3D } from '../kit/Network3D';
import { UeSimulator, YourRun } from '../kit/parts';
import { startModel } from '../kit/run';
import { startOver, useSaved } from '../kit/saved';
import { BLOCKS, SESSIONS, type Seat } from './blocks';
import { blockFor } from './gate';
import './class.css';

const IDS = BLOCKS.map((b) => b.id);
const clamp = (n: number) => Math.min(BLOCKS.length - 1, Math.max(0, n));

/** The class site. `teacher` opens every block and swaps the word gate for a plain "next" button. */
export function ClassSite({ teacher = false, onBlock }: { teacher?: boolean; onBlock?: (index: number) => void }) {
  const [saved, setSaved] = useSaved('place', { opened: 0, current: 0 });
  const [seat, setSeat] = useSaved<Seat | null>('seat', null);
  const [words, setWords] = useState(false);
  const title = useRef<HTMLElement>(null);
  const opened = teacher ? BLOCKS.length - 1 : clamp(saved.opened);
  const current = Math.min(clamp(saved.current), opened);
  const block = BLOCKS[current];

  useEffect(() => { startModel(); prepare3D(); }, []);
  useEffect(() => { onBlock?.(current); }, [current, onBlock]);

  function go(index: number) {
    setSaved((s) => ({ opened: Math.max(s.opened, index), current: index }));
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }

  const View = block.view;
  const session = BLOCKS.filter((b) => b.session === block.session);
  return (
    <div className="class">
      <header className="bar">
        <strong>Session {block.session} · {SESSIONS[block.session]}</strong>
        <nav className="steps" aria-label="Blocks">
          {session.map((b) => {
            const i = BLOCKS.indexOf(b), open = i <= opened;
            return <button key={b.id} className="step" disabled={!open} aria-current={i === current ? 'step' : undefined} aria-label={open ? `${i % 6 + 1}. ${b.name}` : `Block ${i % 6 + 1}, not open yet`} title={open ? b.name : undefined} onClick={() => go(i)} />;
          })}
        </nav>
        {seat && <span className="quiet seat">Seat {seat}</span>}
        <button className="toggle" onClick={() => setWords(true)}>Words</button>
      </header>

      <main ref={title} tabIndex={-1} className="stack block" key={block.id} aria-label={block.name}>
        <View seat={seat} setSeat={setSeat} />
      </main>

      <footer className="bar foot">
        <button className="plain" disabled={current === 0} onClick={() => go(current - 1)}>Back</button>
        {current === BLOCKS.length - 1 ? <button className="link" onClick={startOver}>Start over</button>
          : current < opened ? <button className="primary" onClick={() => go(current + 1)}>Next: {BLOCKS[current + 1].name}</button>
          : <NextWord key={current} open={(i) => go(i)} next={current + 1} />}
      </footer>

      <Dialog title="Words" open={words} onClose={() => setWords(false)}>
        <table className="words">
          <thead><tr><th>In our story</th><th>Real term</th><th>What it is</th></tr></thead>
          <tbody>
            {GLOSSARY.filter((g) => IDS.indexOf(g.from) >= 0 && IDS.indexOf(g.from) <= opened).map((g) => (
              <tr key={g.term}><td>{g.story}</td><td><strong>{g.term}</strong></td><td>{g.meaning}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="small quiet"><UeSimulator /> Results from HTSIM: one small network, equal flows, 100 Gb/s, the median of five traffic patterns (two in the first case). They show directions, not exact ratios. They are not results from the papers.</p>
        <p className="small quiet"><YourRun /> Calculated on this laptop, for one traffic pattern. It can differ.</p>
      </Dialog>
    </div>
  );
}

function NextWord({ open, next }: { open: (block: number) => void; next: number }) {
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(0);
  return (
    <form className="row" onSubmit={(e) => {
      e.preventDefault();
      const block = blockFor(text, IDS);
      if (block >= 0) open(block);
      else if (text.trim()) setWrong((n) => n + 1);
    }}>
      <label htmlFor="word">Next word:</label>
      <input id="word" type="text" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby="word-help" />
      <button className="primary">Open</button>
      <span id="word-help" className="small" role="status">
        {wrong > 0 && 'That is not the word. '}
        {wrong >= 2 && <button type="button" className="link" onClick={() => open(next)}>Open anyway</button>}
      </span>
    </form>
  );
}

