import { useEffect, useMemo, useState } from 'react';
import { incastWithReps } from '../../data/quoted';
import { everyoneToOne } from '../../data/scenarios';
import { Kind, type RunResult } from '../../engine/types';
import { UeSimulator, us, YourRun } from '../../kit/parts';
import { prepare, useRun } from '../../kit/run';
import { RunView } from '../../kit/RunView';
import { useSaved } from '../../kit/saved';

export function Cliffhanger() {
  const [step, setStep] = useSaved<'start' | 'on' | 'off'>('cliffhanger', 'start');
  const [shown, setShown] = useState<'on' | 'off'>(step === 'off' ? 'off' : 'on');
  const [question, setQuestion] = useSaved('cliffhanger.question', false);
  useEffect(() => prepare(everyoneToOne.on, everyoneToOne.off), []);
  if (question)
    return (
      <div className="question">
        <h1>You have the best path selection there is. What now?</h1>
        <div><button className="link" onClick={() => setQuestion(false)}>Back to the network</button></div>
      </div>
    );
  return (
    <>
      <h1>Sixteen senders, one receiver</h1>
      <div className="panes">
        <section className="panel">
          <div className="row" role="group" aria-label="Rate control">
            <button className="toggle" aria-pressed={shown === 'on'} disabled={step === 'start'} onClick={() => setShown('on')}>Rate control on</button>
            <button className="toggle" aria-pressed={shown === 'off'} disabled={step !== 'off'} onClick={() => setShown('off')}>Rate control off</button>
          </div>
          <RunView settings={step === 'start' ? null : everyoneToOne[shown]} waitingText="Start the run to see the network." host={{ id: 0, name: 'receiver' }} label={`Incast: 16 hosts in two racks all send to host 1. ${shown === 'off' ? 'Queues stay full at the receiver and at all 8 spines.' : 'The queue at the receiver is kept short, and the spines are free.'}`}>
            {(run, time) => <ComingBack result={run.result} time={time} />}
          </RunView>
        </section>
        <section className="panel stack">
          <p>Everyone delivers to one door: an <strong>incast</strong>. REPS picks the roads. One report per packet again.</p>
          {step === 'start' && <div><button className="primary" onClick={() => setStep('on')}>Start the incast</button></div>}
          {step === 'on' && (
            <>
              <p>That went well. But a second mechanism has been running quietly all along: <strong>rate control</strong>. It decides how many couriers are out at once.</p>
              <div><button className="primary" onClick={() => { setStep('off'); setShown('off'); }}>Switch rate control off</button></div>
            </>
          )}
          {step === 'off' && <p className="answer" role="status">Every card comes back marked or empty. REPS drops them all and draws again, but there is no better road to move to.</p>}
          {step !== 'start' && (
            <table className="divide">
              <thead><tr><th><UeSimulator /></th><th>Slowest flow</th><th>Resent per packet</th></tr></thead>
              <tbody>
                <tr><td>Rate control on</td><td>{us(incastWithReps.rateControlOn.us)}</td><td>{incastWithReps.rateControlOn.resends}</td></tr>
                {step === 'off' && <tr className="strong"><td>Rate control off</td><td>{us(incastWithReps.rateControlOff.us)}</td><td>{incastWithReps.rateControlOff.resends}</td></tr>}
              </tbody>
            </table>
          )}
          {step !== 'start' && <Mine shown={shown} />}
          {step === 'off' && <div><button className="primary" onClick={() => setQuestion(true)}>One question for the break</button></div>}
        </section>
      </div>
    </>
  );
}

function Mine({ shown }: { shown: 'on' | 'off' }) {
  const { run } = useRun(everyoneToOne[shown]);
  return run && <p className="small quiet"><YourRun /> rate control {shown}: {us(run.result.slowestFlow)}, {run.result.resendsPerPacket.toFixed(shown === 'on' ? 2 : 1)} resent per packet</p>;
}

function ComingBack({ result, time }: { result: RunResult; time: number }) {
  const { reports } = result.recording!;
  const { full, empty } = useMemo(() => {
    let full = 0, empty = 0;
    for (let i = 0; i < reports.time.length && reports.time[i] <= time; i++) reports.kind[i] === Kind.trimmed ? empty++ : full++;
    return { full, empty };
  }, [reports, time]);
  return <p className="small">Couriers back so far: <strong>{full.toLocaleString('en')}</strong> full, <strong>{empty.toLocaleString('en')}</strong> empty.</p>;
}
