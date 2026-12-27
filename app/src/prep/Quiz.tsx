import { useEffect } from 'react';
import { useSaved } from '../kit/saved';
import { STEPS, type StepProps } from './steps';

const QUESTIONS: { question: string; options: string[]; right: number; why: string; step: number }[] = [
  { question: 'Eight flows. Seven finish in 600 µs, one in 2000. When does the step end?', options: ['After about 775 µs, the average', 'After 600 µs', 'After 2000 µs'], right: 2, why: 'The step waits for the slowest flow.', step: 0 },
  { question: 'Two flows share a road while others are idle. Will ECMP move one?', options: ['No', 'Yes, to the idle road', 'Only if packets are lost'], right: 0, why: "The hash doesn't look at load.", step: 1 },
  { question: "You change a packet's card. What do you know about its new road?", options: ['It is a different road', 'It may be a different road', 'It is a less busy road'], right: 1, why: 'Two cards can lead to the same road.', step: 2 },
  { question: 'A courier comes back empty. What happened?', options: ['The link was cut', 'The receiver was too slow to answer', 'A queue was full'], right: 2, why: 'The switch cut the payload and sent the header on, so you find out quickly.', step: 3 },
  { question: 'Your window is twice what the link needs. What do you gain?', options: ['Nothing', 'Twice the speed', 'A shorter queue'], right: 0, why: 'Same speed, longer queue.', step: 4 },
];

export function Quiz({ done, finish, goTo }: StepProps) {
  const [answers, setAnswers] = useSaved<Record<number, number>>('quiz', {});
  const index = QUESTIONS.findIndex((_, i) => answers[i] === undefined);
  const answered = Object.keys(answers).length, right = QUESTIONS.filter((q, i) => answers[i] === q.right).length;
  useEffect(() => { if (answered === QUESTIONS.length) finish(); }, [answered, finish]);
  const shown = index < 0 ? QUESTIONS.length : index;
  return (
    <>
      <h1>{done ? `${right} of ${QUESTIONS.length} right. You are ready for class` : 'Five questions. Only you see the answers'}</h1>
      <div className="stack quiz">
        {QUESTIONS.slice(0, shown + 1).map((q, i) => {
          const picked = answers[i], correct = picked === q.right;
          return (
            <section className="panel stack" key={q.question}>
              <p id={`q${i}`}><strong>{i + 1}. {q.question}</strong></p>
              <div className="row" role="group" aria-labelledby={`q${i}`}>
                {q.options.map((o, k) => <button key={o} className="choice" disabled={picked !== undefined} aria-pressed={picked === k} onClick={() => setAnswers((a) => ({ ...a, [i]: k }))}>{o}</button>)}
              </div>
              {picked !== undefined && (
                <p className="answer" role="status"><strong>{correct ? 'Right.' : `Not quite. The answer is “${q.options[q.right]}”.`}</strong> {q.why}{' '}
                  {!correct && <button className="link" onClick={() => goTo(q.step)}>Look again: {STEPS[q.step].name}</button>}
                </p>
              )}
            </section>
          );
        })}
        {done && <div className="row"><button className="plain" onClick={() => setAnswers({})}>Answer again</button><span className="quiet">Nothing is graded or sent.</span></div>}
      </div>
    </>
  );
}
