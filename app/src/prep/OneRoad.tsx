import { useState } from 'react';
import { hash } from '../engine/random';
import type { StepProps } from './steps';
import { ROADS, SmallNetwork } from './SmallNetwork';

const ALONE = 600;
const roadsFor = (roll: number) => [hash(1, roll, 1) % ROADS, hash(2, roll, 1) % ROADS];

export function OneRoad({ done, finish }: StepProps) {
  const [roll, setRoll] = useState(0);
  const [a, b] = roadsFor(roll), collide = a === b;
  const time = collide ? ALONE * 2 : ALONE;
  function again() {
    setRoll(roll + 1);
    const [x, y] = roadsFor(roll + 1);
    if (x === y) finish();
  }
  return (
    <>
      <h1>One road for the whole flow</h1>
      <div className="panes">
        <section className="panel stack">
          <SmallNetwork label={`Flow 1 takes road ${a + 1}. Flow 2 takes road ${b + 1}. ${collide ? 'They collide.' : 'They do not meet.'}`} paths={[{ from: 0, road: a, color: '#1c2b2a' }, { from: 1, road: b, color: '#7f8bb0', dashed: true }]} />
          <div className="row spread">
            <button className="primary" onClick={again}>Roll the hash again</button>
            <p role="status">{collide ? <strong>Collision. Each flow gets half the road: {time} µs. {ROADS - 1} roads sit idle.</strong> : <>No collision: {time} µs each.</>}</p>
          </div>
        </section>
        <section className="panel stack">
          <p>Four roads lead from left to right. A <strong>road</strong> is a <strong>path</strong> through one spine switch.</p>
          <p><strong>ECMP</strong> puts the flow's addresses into a hash. The result picks the road, and the flow keeps it to the end.</p>
          <p><strong>Roll until both flows share a road.</strong></p>
          {done && <p className="answer" role="status">Bad luck, and it stays that way. The hash does not look at load, so ECMP will not move either flow.</p>}
        </section>
      </div>
    </>
  );
}
