import { useState } from 'react';
import { hash } from '../engine/random';
import { useSaved } from '../kit/saved';
import type { StepProps } from './steps';
import { ROADS, SmallNetwork } from './SmallNetwork';

const CARDS = 12, PACKETS = 8;
const roadOf = (card: number) => hash(9, card, 3) % ROADS;
/** How busy each road is, in ticks of extra travel. */
const WAIT = [0, 5, 2, 0];

function spray(round: number) {
  const packets = Array.from({ length: PACKETS }, (_, i) => {
    const card = 1 + (hash(round, i, 5) % CARDS);
    return { number: i + 1, card, arrives: i + WAIT[roadOf(card)] + 0.01 * i };
  });
  return packets.sort((a, b) => a.arrives - b.arrives).map((p) => p.number);
}
const mixedUp = (order: number[]) => order.some((n, i) => n !== i + 1);

export function Cards({ done, finish }: StepProps) {
  const [card, setCard] = useState(1);
  const [tried, setTried] = useSaved<number[]>('cards.tried', [1]);
  const [round, setRound] = useState(0);
  const road = roadOf(card);
  const twin = tried.find((c) => c !== card && roadOf(c) === road);
  const found = tried.some((c) => tried.some((d) => d !== c && roadOf(c) === roadOf(d)));
  const order = round ? spray(round) : null;
  function choose(c: number) {
    setCard(c);
    setTried((t) => (t.includes(c) ? t : [...t, c]));
  }
  function send() {
    let next = round + 1;
    while (!mixedUp(spray(next))) next++;
    setRound(next);
    finish();
  }
  return (
    <>
      <h1>A number in the packet picks the road</h1>
      <div className="panes">
        <section className="panel stack">
          <div className="row" role="group" aria-label="Route cards">
            {Array.from({ length: CARDS }, (_, i) => i + 1).map((c) => <button key={c} className="toggle number" aria-pressed={c === card} aria-label={`Card ${c}`} onClick={() => choose(c)}>{c}</button>)}
          </div>
          <SmallNetwork label={`Card ${card} leads to road ${road + 1}.`} paths={[{ from: 0, road, color: '#1d2433' }]} />
          {order && <p role="status">Packets arrive in this order: <strong>{order.join(', ')}</strong></p>}
        </section>
        <section className="panel stack">
          <p>Each packet carries a <strong>route card</strong>: a number called the <strong>entropy value</strong> (EV). Switches hash it to pick the road.</p>
          <p role="status">Card {card} → road {road + 1}.{twin && ` Card ${twin} goes there too.`}</p>
          {!found && <p><strong>Find two cards that lead to the same road.</strong></p>}
          {found && <p>A new card <em>may</em> change the road. For another sender, the same card can mean a different road.</p>}
          {found && !done && <p><strong>Now give every packet its own random card. This is packet spraying.</strong></p>}
          {(found || done) && <div><button className={done ? 'plain' : 'primary'} onClick={send}>Spray {PACKETS} packets</button></div>}
          {done && <p className="answer" role="status">Spraying uses all roads. But roads differ, so packets arrive <strong>out of order</strong>. The receiver must be able to handle that.</p>}
        </section>
      </div>
    </>
  );
}
