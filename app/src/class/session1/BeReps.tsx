import { useEffect, useRef, useState } from 'react';
import { RULES } from '../../data/beReps';
import { QuickCheck } from '../../kit/parts';
import { prefersCalm } from '../../kit/player';
import { useSaved } from '../../kit/saved';
import { Symbol } from '../../kit/Symbols';
import { machineChoice, newGame, send, won, type Game } from './game';

const show = (card: number) => String(card).padStart(2, '0');
const { goal, couriers, hintAfter } = RULES;

export function BeReps() {
  const [seed, setSeed] = useSaved('beReps.game', 1);
  const [game, setGame] = useSaved<Game>('beReps.state', newGame(1));
  const [rule, setRule] = useSaved('beReps.rule', '');
  const [named, setNamed] = useSaved('beReps.named', false);
  const [hint, setHint] = useState(false);
  const late = game.returns.length >= hintAfter;
  const canWrite = won(game) || late;

  if (named) return <Named seed={seed} mine={game} rule={rule} back={() => setNamed(false)} />;
  return (
    <>
      <h1>Get {goal} clean returns in a row</h1>
      <div className="panes">
        <section className="panel stack">
          <Desk game={game} play={(card) => setGame((g) => send(g, card))} />
          <p>Each card leads to one hidden road. Some roads are bad, and that can change. A card travels with its courier: you can't reuse it until it returns.</p>
        </section>
        <section className="panel stack">
          <Score game={game} />
          {late && !won(game) && (
            <div className="stack divide">
              <p>{game.returns.length} returns so far.{hint && <> <strong>Look at your desk. Which of these cards would you trust again?</strong></>}</p>
              <div className="row">
                {!hint && <button className="plain" onClick={() => setHint(true)}>Give me a hint</button>}
                <button className="plain" onClick={() => { setSeed(seed + 1); setGame(newGame(seed + 1)); setHint(false); }}>Start a new game</button>
              </div>
            </div>
          )}
          {canWrite && (
            <form className="stack divide" onSubmit={(e) => { e.preventDefault(); if (rule.trim()) setNamed(true); }}>
              <label htmlFor="rule"><strong>{won(game) ? `You did it, after ${game.returns.length} returns. ` : ''}Write your rule in one sentence:</strong></label>
              <textarea id="rule" value={rule} onChange={(e) => setRule(e.target.value)} placeholder="When a card comes back…" />
              <div><button className="primary" disabled={!rule.trim()}>That's my rule</button></div>
            </form>
          )}
        </section>
      </div>
    </>
  );
}

function Desk({ game, play }: { game: Game; play?: (card: number | null) => void }) {
  const over = won(game) || !play;
  const draw = useRef<HTMLButtonElement>(null);
  return (
    <>
      <div className="stack tight">
        <h3>Back on {play ? 'your' : 'the'} desk{play && !over ? ': pick a card to send, or draw a new one' : ''}</h3>
        <div className="cards">
          {play && <button ref={draw} className="route-card new" disabled={over} onClick={() => play(null)}>?<small>draw new</small></button>}
          {game.desk.map(({ card, clean }) => {
            const mark = clean ? 'clean' : 'marked';
            const face = <>{show(card)}<small><Symbol mark={mark} size={13} />{mark}</small></>;
            return play ? <button key={card} className={`route-card ${mark}`} disabled={over} aria-label={`Send card ${card}, came back ${mark}`} onClick={() => { play(card); draw.current?.focus({ preventScroll: true }); }}>{face}</button>
              : <span key={card} className={`route-card ${mark}`}>{face}</span>;
          })}
        </div>
      </div>
      <div className="stack tight">
        <h3>Out on the road: {game.out.length} of {couriers}</h3>
        <div className="cards">{game.out.map((card) => <span key={card} className="route-card away">{show(card)}</span>)}</div>
      </div>
    </>
  );
}

function Score({ game }: { game: Game }) {
  return (
    <>
      <h3>In a row</h3>
      <p role="status"><span className="big">{game.streak}</span> of {goal}</p>
      <div className="history" role="img" aria-label={`${game.returns.length} returns, ${game.returns.filter(Boolean).length} clean`}>
        {game.returns.map((clean, i) => <Symbol key={i} mark={clean ? 'clean' : 'marked'} size={16} />)}
      </div>
    </>
  );
}

function Named({ seed, mine, rule, back }: { seed: number; mine: Game; rule: string; back: () => void }) {
  const [game, setGame] = useState(() => newGame(seed));
  const [playing, setPlaying] = useState(false);
  const step = (g: Game) => send(g, machineChoice(g));
  useEffect(() => {
    if (!playing || won(game)) return;
    const timer = setTimeout(() => setGame(step), 380);
    return () => clearTimeout(timer);
  }, [playing, game]);

  function start() {
    let g = newGame(seed);
    if (prefersCalm()) while (!won(g)) g = step(g);
    setGame(g);
    setPlaying(true);
  }
  return (
    <>
      <h1>Your rule has a name: REPS</h1>
      <div className="panes">
        <div className="stack">
        <section className="panel stack">
          <Desk game={game} />
          <Score game={game} />
          <div className="row">
            <button className="primary" onClick={start}>{playing ? 'Play it again' : 'Watch the machine play your game'}</button>
            {won(game) && <span role="status">Machine: {game.returns.length} returns. {won(mine) ? `You: ${mine.returns.length}.` : ''}</span>}
          </div>
        </section>
        <QuickCheck question="Card 17 comes back marked. What does REPS know about the road?" answer="Nothing. Only that this card did badly just now." fix="Ask your neighbour: their card 17 takes another road." />
        </div>
        <section className="panel stack">
          <h3>You wrote</h3>
          <p className="answer">{rule}</p>
          <h3>REPS: Recycled Entropy Packet Spraying</h3>
          <p>Card back clean: use it once more. Marked: forget it. Nothing clean: draw at random.</p>
          <p>The card's real name is <strong>entropy value</strong> (EV). REPS never learns which road a card leads to. Two cards can share a road, and your card 17 is a different road for your neighbour.</p>
          <div><button className="link" onClick={back}>Back to my game</button></div>
        </section>
      </div>
    </>
  );
}
