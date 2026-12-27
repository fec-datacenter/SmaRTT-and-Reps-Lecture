import { useSaved } from '../../kit/saved';

export function Exit() {
  const [answer, setAnswer] = useSaved('exit.answer', '');
  const [compared, setCompared] = useSaved('exit.compared', false);
  return (
    <>
      <h1>One last case, on your own</h1>
      <div className="panes even">
        <section className="panel stack">
          <p><strong>Two of your 8 paths have gone silent, two come back marked, four are clean.</strong></p>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); if (answer.trim()) setCompared(true); }}>
            <label htmlFor="exit">What is happening? What will REPS do? What will the window do?</label>
            <textarea id="exit" rows={6} value={answer} onChange={(e) => setAnswer(e.target.value)} />
            <div className="row"><button className="primary" disabled={!answer.trim()}>Compare with ours</button><span className="small quiet">Your answer stays on this laptop.</span></div>
          </form>
        </section>
        {compared && (
          <section className="panel stack" role="status">
            <h2>Our answer</h2>
            <p><strong>What:</strong> a path problem. Probably a failure, plus some congestion.</p>
            <p><strong>REPS</strong> drops the marked cards and hears nothing from the silent ones. With freezing, it reuses cards it knows are good.</p>
            <p><strong>The window</strong> should mostly hold, unless losses start shrinking it.</p>
            <h2 className="divide">What Ultra Ethernet says</h2>
            <table className="words">
              <tbody>
                <tr><td><strong>Requires</strong></td><td>NSCC, its version of SMaRTT</td></tr>
                <tr><td><strong>Suggests</strong></td><td>REPS, as one of two example schemes. The choice is left to the implementer</td></tr>
                <tr><td><strong>Omits</strong></td><td>Freezing. It is only in the REPS paper</td></tr>
              </tbody>
            </table>
          </section>
        )}
      </div>
    </>
  );
}
