import { useId, useState, type ReactNode } from 'react';

export const UeSimulator = () => <span className="source" title="Result from HTSIM, the Ultra Ethernet simulator. See Words for the limits.">UE simulator</span>;
export const YourRun = () => <span className="source" title="Calculated just now on this laptop. It can differ by a few percent.">your run</span>;

export const us = (value: number) => `${Math.round(value)} µs`;

/** A question with a few answers. The guess can't be changed: predict first, then look. */
export function Predict<T extends string>({ question, options, value, onChoose }: { question: ReactNode; options: readonly (readonly [T, string])[]; value: T | null; onChoose: (value: T) => void }) {
  const id = useId();
  return (
    <div className="stack">
      <p id={id}><strong>{question}</strong></p>
      <div className="stack tight" role="group" aria-labelledby={id}>
        {options.map(([key, label]) => (
          <button key={key} className="choice" aria-pressed={value === key} disabled={value !== null} onClick={() => onChoose(key)}>{label}</button>
        ))}
      </div>
    </div>
  );
}

/** Closes a block. Students vote by hand; the page stores nothing. */
export function QuickCheck({ question, answer, fix }: { question: string; answer: string; fix: string }) {
  const [shown, setShown] = useState(false);
  return (
    <section className="panel check-question">
      <h3>Quick check, by show of hands</h3>
      <p><strong>{question}</strong></p>
      {shown ? <p className="answer" role="status">{answer} <span className="quiet">Not convinced? {fix}</span></p> : <button className="plain" onClick={() => setShown(true)}>Show the answer</button>}
    </section>
  );
}
