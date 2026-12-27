import { useEffect, useMemo, useState } from 'react';
import { halfSpeed, healthy } from '../../data/quoted';
import { network } from '../../data/scenarios';
import { LEAVES } from '../../engine/constants';
import { leafToSpine } from '../../engine/links';
import type { RunResult } from '../../engine/types';
import { Predict, QuickCheck, UeSimulator, us, YourRun } from '../../kit/parts';
import { prepare, useRun } from '../../kit/run';
import { RunView } from '../../kit/RunView';
import { useSaved } from '../../kit/saved';

type Step = 'oneRoad' | 'everyRoad' | 'everyRoadOneSlow';
const STEPS: { id: Step; tab: string; title: string; intro: string; question: string; options: [string, string][]; after: string; row: string; quoted: number; label: string }[] = [
  {
    id: 'oneRoad', tab: 'One road', title: 'Each flow gets one road',
    intro: '32 flows. A hash picks one spine for each flow (ECMP).',
    question: 'How will the 8 spines be used?', options: [['even', 'All about equally'], ['uneven', 'Some crowded, some idle']],
    after: 'Some crowded, some idle. The hash never looks at load, so unlucky flows share a road until the end.',
    row: 'One road per flow (ECMP)', quoted: healthy.ecmp, label: 'Network with one road per flow. Some spines carry several flows and build long queues; others are nearly idle.',
  },
  {
    id: 'everyRoad', tab: 'Every road', title: 'Now every packet gets its own road',
    intro: 'Each packet carries a random route card (spraying).',
    question: `One road took ${healthy.ecmp} µs. And now?`, options: [['same', 'About the same'], ['half', 'About half'], ['third', 'About a third']],
    after: 'About a third. Every spine carries its share, so nobody is unlucky for long.',
    row: 'Every road (spraying)', quoted: healthy.spray, label: 'Network with spraying. All 8 spines carry about the same traffic, with short queues.',
  },
  {
    id: 'everyRoadOneSlow', tab: 'One slow spine', title: 'One of the eight spines drops to half speed',
    intro: 'We are still spraying.',
    question: 'What will spraying send to the slow spine?', options: [['less', 'Less than before'], ['same', 'The same as before'], ['nothing', 'Nothing']],
    after: 'The same as before. Spraying uses every road but listens to none.',
    row: 'Every road, one spine at half speed', quoted: halfSpeed.spray, label: 'Network with spraying and spine 1 at half speed. Its queues are long and its links are marked. The other spines are calm.',
  },
];

function sentToFirstSpine({ recording }: RunResult) {
  const links = new Set(Array.from({ length: LEAVES }, (_, leaf) => leafToSpine(leaf, 0)));
  return recording!.hops.link.reduce((n, link) => n + (links.has(link) ? 1 : 0), 0);
}

export function Roads() {
  const [guesses, setGuesses] = useSaved<Partial<Record<Step, string>>>('roads', {});
  const done = STEPS.filter((s) => guesses[s.id]).length;
  const [index, setIndex] = useState(Math.max(0, done - 1));
  useEffect(() => prepare(...STEPS.map((s) => network[s.id])), []);
  const step = STEPS[index], guess = guesses[step.id] ?? null;
  return (
    <>
      <h1>{step.title}</h1>
      <div className="panes">
        <div className="stack">
        <section className="panel">
          <div className="row" role="group" aria-label="Choose a run">
            {STEPS.map((s, i) => <button key={s.id} className="toggle" aria-pressed={i === index} disabled={i > done} onClick={() => setIndex(i)}>{s.tab}</button>)}
          </div>
          <RunView settings={guess ? network[step.id] : null} label={step.label} host={{ id: 8, name: 'you' }} />
        </section>
        {done === STEPS.length && (
        <QuickCheck question="One of 8 spines drops to half speed. How does spraying change what it sends there?" answer="It doesn't." fix="Play the last run again and watch only spine 1." />
      )}
        </div>
        <section className="panel stack">
          <p>{step.intro}</p>
          <Predict question={step.question} options={step.options} value={guess} onChoose={(g) => setGuesses((old) => ({ ...old, [step.id]: g }))} />
          {guess && <p className="answer" role="status">{step.after}</p>}
          {step.id === 'everyRoadOneSlow' && guess && <SpineOne />}
          {done > 0 && (
            <table className="divide">
              <thead><tr><th>Slowest flow</th><th><UeSimulator /></th><th><YourRun /></th></tr></thead>
              <tbody>{STEPS.slice(0, done).map((s) => <Result key={s.id} id={s.id} name={s.row} quoted={s.quoted} strong={s === step} />)}</tbody>
            </table>
          )}
          {guess && index < STEPS.length - 1 && <div><button className="primary" onClick={() => setIndex(index + 1)}>Next question</button></div>}
        </section>
      </div>
    </>
  );
}

function Result({ id, name, quoted, strong }: { id: Step; name: string; quoted: number; strong: boolean }) {
  const { run } = useRun(network[id]);
  return <tr className={strong ? 'strong' : ''}><td>{name}</td><td>{us(quoted)}</td><td>{run ? us(run.result.slowestFlow) : '…'}</td></tr>;
}

function SpineOne() {
  const before = useRun(network.everyRoad).run, after = useRun(network.everyRoadOneSlow).run;
  const counts = useMemo(() => before && after && [before, after].map((r) => sentToFirstSpine(r.result).toLocaleString('en')), [before, after]);
  return counts ? <p className="small quiet"><YourRun /> Packets sent up to spine 1: {counts[0]} when healthy, {counts[1]} at half speed.</p> : null;
}
