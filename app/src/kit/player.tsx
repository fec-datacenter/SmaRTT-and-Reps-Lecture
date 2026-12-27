import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RunResult } from '../engine/types';

const WHOLE_RUN_SECONDS = 10;
const SLOW_MOTION = 3; // microseconds per second

export interface Player {
  time: number;
  end: number;
  playing: boolean;
  slow: boolean;
  play: () => void;
  pause: () => void;
  seek: (time: number) => void;
  setSlow: (slow: boolean) => void;
}

export const prefersCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Plays a finished run. Everything is already calculated, so time can be paused, dragged or slowed at will. */
export function usePlayer(result: RunResult | null, { autoplay = true, onFrame }: { autoplay?: boolean; onFrame?: (ms: number) => void } = {}): Player {
  const end = useMemo(() => {
    if (!result) return 0;
    if (Number.isFinite(result.slowestFlow)) return result.slowestFlow;
    return result.recording?.hops.time.at(-1) ?? 0;
  }, [result]);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const frame = useRef(onFrame);
  frame.current = onFrame;

  useEffect(() => {
    setTime(0);
    setPlaying(end > 0 && autoplay && !prefersCalm());
  }, [result, end, autoplay]);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now(), handle = 0;
    const tick = (now: number) => {
      const ms = Math.max(0, now - last);
      last = now;
      frame.current?.(ms);
      const step = (Math.min(ms, 100) / 1000) * (slow ? SLOW_MOTION : end / WHOLE_RUN_SECONDS);
      setTime((t) => Math.min(end, t + step));
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [playing, slow, end]);

  useEffect(() => {
    if (playing && end > 0 && time >= end) setPlaying(false);
  }, [playing, time, end]);

  const play = useCallback(() => {
    setTime((t) => (t >= end ? 0 : t));
    setPlaying(end > 0);
  }, [end]);
  const pause = useCallback(() => setPlaying(false), []);
  const seek = useCallback((t: number) => {
    setPlaying(false);
    setTime(t);
  }, []);
  return { time, end, playing, slow, play, pause, seek, setSlow };
}

export function PlayerControls({ player }: { player: Player }) {
  const { time, end, playing, slow } = player;
  return (
    <div className="player">
      <button className="round" onClick={playing ? player.pause : player.play} disabled={!end} aria-label={playing ? 'Pause' : time >= end && end > 0 ? 'Play again' : 'Play'}>
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">{playing ? <path d="M4 3h4v14H4zM12 3h4v14h-4z" /> : <path d="M5 2l13 8-13 8z" />}</svg>
      </button>
      <input type="range" min={0} max={end || 1} step={0.5} value={time} disabled={!end} aria-label="Time" aria-valuetext={`${Math.round(time)} microseconds`} onChange={(e) => player.seek(Number(e.target.value))} />
      <output className="clock">{Math.round(time)} µs</output>
      <button className="toggle" aria-pressed={slow} disabled={!end} onClick={() => player.setSlow(!slow)}>Slow motion</button>
    </div>
  );
}
