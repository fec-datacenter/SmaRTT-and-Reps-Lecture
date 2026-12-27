import { network } from '../../data/scenarios';
import { NetworkCanvas } from '../../kit/NetworkCanvas';
import type { BlockProps } from '../blocks';

const YOU = { id: 8, name: 'you' };

export function Join({ seat, setSeat }: BlockProps) {
  return (
    <>
      <h1>{seat ? 'This is your network' : 'Are you A or B?'}</h1>
      <div className="panes">
        <section className="panel">
          <NetworkCanvas scene={{ settings: network.oneRoad, timeline: null, time: 0, packets: false, host: seat ? YOU : undefined }} label="Network map: 32 hosts in 4 racks, joined by 8 spines. You are the first host of the second rack." />
        </section>
        <section className="panel stack">
          <p>Your teachers count around the circle. Tap your letter.</p>
          <div className="row" role="group" aria-label="Seat">
            {(['A', 'B'] as const).map((s) => <button key={s} className="choice seat-choice" aria-pressed={seat === s} onClick={() => setSeat(s)}>{s}</button>)}
          </div>
          {seat && (
            <div className="stack divide" role="status">
              <p>32 hosts, 8 spines: 8 roads between racks. All hosts work on one job.</p>
              <p className="answer"><strong>The job ends when the slowest flow ends.</strong></p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
