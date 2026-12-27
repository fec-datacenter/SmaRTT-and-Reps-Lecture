import { useCallback, useRef } from 'react';
import { useSaved } from '../kit/saved';
import { STEPS } from './steps';
import './prep.css';

export function PrepSite() {
  const [current, setCurrent] = useSaved('step', 0);
  const [done, setDone] = useSaved<number[]>('done', []);
  const main = useRef<HTMLElement>(null);
  const step = STEPS[current], View = step.view, isDone = done.includes(current);
  const left = STEPS.reduce((sum, s, i) => sum + (i >= current ? s.minutes : 0), 0);
  const finish = useCallback(() => setDone((d) => (d.includes(current) ? d : [...d, current])), [current, setDone]);
  function goTo(i: number) {
    setCurrent(i);
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }
  return (
    <div className="prep">
      <header className="bar">
        <strong>Before class</strong>
        <nav className="steps" aria-label="Steps">
          {STEPS.map((s, i) => <button key={s.name} className={`step ${done.includes(i) ? 'done' : ''}`} aria-current={i === current ? 'step' : undefined} aria-label={`${i + 1}. ${s.name}${done.includes(i) ? ', done' : ''}`} title={s.name} onClick={() => goTo(i)} />)}
        </nav>
        <span className="quiet small">Step {current + 1} of 6: {step.minutes} min. About {left} min left.</span>
      </header>
      <main ref={main} tabIndex={-1} key={current} className="stack block" aria-label={step.name}>
        <View done={isDone} finish={finish} goTo={goTo} />
      </main>
      <footer className="bar foot">
        <button className="plain" disabled={current === 0} onClick={() => goTo(current - 1)}>Back</button>
        {current < STEPS.length - 1 && (isDone
          ? <button className="primary" onClick={() => goTo(current + 1)}>Next: {STEPS[current + 1].name}</button>
          : <button className="link" onClick={() => goTo(current + 1)}>Skip this step</button>)}
      </footer>
    </div>
  );
}
