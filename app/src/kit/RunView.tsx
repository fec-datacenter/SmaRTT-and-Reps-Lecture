import { useMemo, type ReactNode } from 'react';
import type { Settings } from '../engine/types';
import type { NetworkScene } from './drawNetwork';
import { Network3D } from './Network3D';
import { NetworkCanvas } from './NetworkCanvas';
import { PlayerControls, usePlayer } from './player';
import { useRun, type Run } from './run';
import { Timeline } from './timeline';

/** One run on screen: the network, the controls, and whatever `children` draws for the current time. */
export function RunView({ settings, label, host, waitingText = 'The network appears after your guess.', stillAt, threeD = false, children }: {
  settings: Settings | null;
  /** Text version of the picture. */
  label: string;
  host?: NetworkScene['host'];
  waitingText?: string;
  /** Show one moment, without controls. */
  stillAt?: number;
  threeD?: boolean;
  children?: (run: Run, time: number) => ReactNode;
}) {
  const { run, busy, error, retry } = useRun(settings);
  const timeline = useMemo(() => (run?.result.recording ? new Timeline(run.result.recording) : null), [run]);
  const player = usePlayer(run?.result ?? null, { autoplay: stillAt === undefined });
  const time = stillAt ?? player.time;
  const Picture = threeD ? Network3D : NetworkCanvas;
  return (
    <div className="run">
      <div className="run-picture">
        <Picture label={label} scene={{ settings: settings ?? {}, timeline, time, packets: player.slow, host }} />
        {!settings && <p className="run-note">{waitingText}</p>}
        {busy && <p className="run-note busy" role="status">Running the network model…</p>}
        {error && (
          <div className="run-note problem" role="alert">
            <p>The network model stopped: {error}</p>
            <p>The numbers from the UE simulator still hold. <button className="link" onClick={retry}>Try again</button></p>
          </div>
        )}
      </div>
      {stillAt === undefined && <PlayerControls player={player} />}
      {run && children?.(run, time)}
    </div>
  );
}
