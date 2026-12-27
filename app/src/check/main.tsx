import { useCallback, useEffect, useRef, useState } from 'react';
import { CHECK_RUNS, LIMITS } from '../data/laptopCheck';
import { network } from '../data/scenarios';
import { mount } from '../kit/mount';
import { NetworkCanvas } from '../kit/NetworkCanvas';
import { PlayerControls, usePlayer } from '../kit/player';
import { recall, startModel, useRun } from '../kit/run';
import { Timeline } from '../kit/timeline';
import './check.css';

type Step = 'ready' | 'model' | 'drawing' | 'done';
interface Report { runMs: number; same: boolean; frameMs: number; fps: number; threeD: boolean }

const DRAWING_SECONDS = 8;

function has3D() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

function LaptopCheck() {
  const [step, setStep] = useState<Step>('ready');
  const [failed, setFailed] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [copied, setCopied] = useState(false);
  const [road, setRoad] = useState<'oneRoad' | 'everyRoad'>('everyRoad');
  const partial = useRef({ runMs: 0, same: false });
  const frames = useRef<number[]>([]);

  const { run } = useRun(step === 'ready' || step === 'model' ? null : network[road]);
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  useEffect(() => setTimeline(run?.result.recording ? new Timeline(run.result.recording) : null), [run]);

  const onFrame = useCallback((ms: number) => {
    if (document.visibilityState === 'visible') frames.current.push(ms);
  }, []);
  const player = usePlayer(run?.result ?? null, { onFrame });
  const { play } = player;

  useEffect(() => { startModel(); }, []);

  async function start() {
    setFailed(null);
    setReport(null);
    setCopied(false);
    setRoad('everyRoad');
    setStep('model');
    try {
      let slowest = 0, same = true;
      for (const { settings, events, slowestFlow } of CHECK_RUNS) {
        const { result, tookMs } = await recall(settings);
        slowest = Math.max(slowest, tookMs);
        same &&= result.counts.events === events && result.slowestFlow === slowestFlow;
      }
      partial.current = { runMs: slowest, same };
      setStep('drawing');
    } catch (e) {
      setFailed(e instanceof Error ? e.message : String(e));
      setStep('ready');
    }
  }

  // Measure drawing for a fixed time, once the run is on screen. The first frames include loading, so they don't count.
  useEffect(() => {
    if (step !== 'drawing' || !timeline) return;
    play();
    frames.current = [];
    const timer = setTimeout(() => {
      const seen = frames.current.slice(10).sort((a, b) => a - b);
      const frameMs = seen.length ? seen[Math.floor(seen.length * 0.95)] : Infinity;
      const total = seen.reduce((a, b) => a + b, 0);
      setReport({ ...partial.current, frameMs, fps: total ? (1000 * seen.length) / total : 0, threeD: has3D() });
      setStep('done');
    }, DRAWING_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [step, timeline, play]);

  const fast = report !== null && report.runMs < LIMITS.runMs;
  const smooth = report !== null && report.frameMs <= LIMITS.frameMs;
  const verdict = !report ? '' : !report.same ? 'Wrong answer: please tell your teachers' : fast && smooth ? 'This laptop is ready' : 'This laptop is slow: please tell your teachers';
  const summary = report && [
    verdict,
    `Model ${Math.round(report.runMs)} ms, same answer: ${report.same ? 'yes' : 'NO'}`,
    `Drawing ${Math.round(report.fps)} frames/s, slow frames ${Math.round(report.frameMs)} ms, 3D: ${report.threeD ? 'yes' : 'no'}`,
    `${window.innerWidth}×${window.innerHeight} at ${window.devicePixelRatio}×, ${navigator.hardwareConcurrency ?? '?'} cores`,
    navigator.userAgent,
  ].join('\n');

  const result = run?.result;
  const label = `Network with 32 hosts, 4 racks and 8 spines at ${Math.round(player.time)} microseconds.`;
  return (
    <main className="check stack">
      <header className="stack">
        <h1>Is your laptop ready for class?</h1>
        <p>This takes about 15 seconds and plays a moving picture. Nothing is sent anywhere.</p>
      </header>
      <div className="panes">
        <section className="panel" aria-label="Network">
          <div className="row" role="group" aria-label="Traffic">
            <button className="toggle" aria-pressed={road === 'oneRoad'} disabled={step !== 'done'} onClick={() => setRoad('oneRoad')}>One road per flow</button>
            <button className="toggle" aria-pressed={road === 'everyRoad'} disabled={step !== 'done'} onClick={() => setRoad('everyRoad')}>Every road</button>
          </div>
          <NetworkCanvas label={label} scene={{ settings: network[road], timeline, time: player.time, packets: player.slow }} />
          <PlayerControls player={player} />
          {step === 'done' && result && <p className="small quiet">Slowest flow: {Math.round(result.slowestFlow)} µs. Try dragging the time, or slow motion.</p>}
        </section>
        <section className="panel stack" aria-live="polite">
          {step === 'ready' && <button className="primary" onClick={start}>Start the check</button>}
          {failed && <p className="problem">The network model didn't start: {failed} Try another browser, or tell your teachers.</p>}
          {step === 'model' && <p className="busy">Running the network model…</p>}
          {step === 'drawing' && <p className="busy">Drawing the network…</p>}
          {report && summary && (
            <>
              <h2 data-testid="verdict">{verdict}</h2>
              <table>
                <tbody>
                  <tr><td>Network model</td><td>{Math.round(report.runMs)} ms</td></tr>
                  <tr><td>Same answer as everyone</td><td data-testid="same">{report.same ? 'yes' : 'no'}</td></tr>
                  <tr><td>Drawing</td><td>{Math.round(report.fps)} frames/s</td></tr>
                  <tr><td>3D</td><td>{report.threeD ? 'yes' : 'no, you will see 2D'}</td></tr>
                </tbody>
              </table>
              <p>Send this result to your teachers:</p>
              <pre className="summary" tabIndex={0}>{summary}</pre>
              <div className="row">
                <button className="primary" onClick={() => navigator.clipboard?.writeText(summary).then(() => setCopied(true), () => setCopied(false))}>{copied ? 'Copied' : 'Copy result'}</button>
                <button className="plain" onClick={start}>Check again</button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

mount(<LaptopCheck />);
