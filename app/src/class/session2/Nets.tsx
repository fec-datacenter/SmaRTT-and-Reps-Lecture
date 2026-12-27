import { useMemo, useState } from 'react';
import { safetyNets, safetyNetsWithReps } from '../../data/quoted';
import { safetyNet } from '../../data/scenarios';
import { Predict, UeSimulator, us, YourRun } from '../../kit/parts';
import { useRun } from '../../kit/run';
import { useSaved } from '../../kit/saved';

type Rules = keyof typeof safetyNets;
const NAMES: Record<Rules, string> = { 'on,on': 'Both, as specified', 'off,on': 'Without the trim cut', 'on,off': 'Without QuickAdapt', 'off,off': 'Neither' };

export function Nets() {
  const [trimCut, setTrimCut] = useState(true);
  const [quickAdapt, setQuickAdapt] = useState(true);
  const [seen, setSeen] = useSaved<Rules[]>('nets.seen', ['on,on']);
  const [side, setSide] = useSaved<string | null>('nets.side', null);
  const rules = `${trimCut ? 'on' : 'off'},${quickAdapt ? 'on' : 'off'}` as Rules;
  const now = safetyNets[rules];
  const settings = useMemo(() => safetyNet(trimCut, quickAdapt), [trimCut, quickAdapt]);
  const incast = useRun(settings.incast), slow = useRun(settings.slowSpine);
  function change(trim: boolean, quick: boolean) {
    setTrimCut(trim);
    setQuickAdapt(quick);
    const key = `${trim ? 'on' : 'off'},${quick ? 'on' : 'off'}` as Rules;
    setSeen((s) => (s.includes(key) ? s : [...s, key]));
  }
  const all = seen.length === 4;
  return (
    <>
      <h1>Two rules act when a packet comes back empty</h1>
      <div className="panes">
        <section className="panel stack">
          <div className="two-choices">
            <Switch name="Trim cut" on={trimCut} change={(on) => change(on, quickAdapt)}>Each empty packet takes one packet off the window. No vote.</Switch>
            <Switch name="QuickAdapt" on={quickAdapt} change={(on) => change(trimCut, on)}>After heavy loss, set the window to what actually got through.</Switch>
          </div>
          <div className="two-choices scores" role="status">
            <div>
              <h3>16 senders, one receiver</h3>
              <p><span className="big">{now.incastResends}</span> resent per packet</p>
              <p className="small quiet"><YourRun /> {incast.run ? incast.run.result.resendsPerPacket.toFixed(2) : incast.error ? 'the model stopped' : '…'}</p>
            </div>
            <div>
              <h3>One spine at half speed</h3>
              <p><span className="big">{now.slowSpine}</span> µs, slowest flow</p>
              <p className="small quiet"><YourRun /> {slow.run ? us(slow.run.result.slowestFlow) : slow.error ? 'the model stopped' : '…'}</p>
            </div>
          </div>
          <table>
            <thead><tr><th>We spray in both. <UeSimulator /></th><th>Incast: resent per packet</th><th>Slow spine: slowest flow</th></tr></thead>
            <tbody>
              {(Object.keys(NAMES) as Rules[]).map((r) => (
                <tr key={r} className={r === rules ? 'strong' : ''}><td>{NAMES[r]}</td><td>{seen.includes(r) ? safetyNets[r].incastResends : '?'}</td><td>{seen.includes(r) ? us(safetyNets[r].slowSpine) : '?'}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="panel stack">
          <p>Switch each rule off, one at a time. Then switch off both.</p>
          {seen.some((r) => r.startsWith('off')) && <p className="answer" role="status">So it was the <strong>trim cut</strong>. One slow road sends back empty packets, and each one shrinks the window for all eight roads.</p>}
          {all && <Predict question="Would you keep the trim cut? Pick a side and defend it." value={side} onChoose={setSide} options={[['keep', 'Keep it'], ['remove', 'Remove it']]} />}
          {side && (
            <div className="stack" role="status">
              <p>With <strong>REPS</strong> instead of spraying, all four rows take <strong>{safetyNetsWithReps} µs</strong> on the slow spine. <UeSimulator /></p>
              <p className="answer">A bad road you keep using taxes the good ones. REPS avoids the tax by leaving.</p>
              <p className="small quiet">There is no single right answer. We tested one small network with equal flows. What does this evidence not cover?</p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function Switch({ name, on, change, children }: { name: string; on: boolean; change: (on: boolean) => void; children: string }) {
  return (
    <button className="switch" role="switch" aria-checked={on} aria-label={name} onClick={() => change(!on)}>
      <span className="row spread"><strong>{name}</strong><span className="knob">{on ? 'On' : 'Off'}</span></span>
      <span className="small">{children}</span>
    </button>
  );
}
