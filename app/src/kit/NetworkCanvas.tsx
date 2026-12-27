import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { drawNetwork, type NetworkScene } from './drawNetwork';

/** The network, drawn on a canvas. `label` is the text version for people who can't see it. */
export function NetworkCanvas({ scene, label }: { scene: NetworkScene; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    watcher.observe(canvas.current!);
    return () => watcher.disconnect();
  }, []);

  useLayoutEffect(() => {
    const c = canvas.current!, scale = window.devicePixelRatio || 1;
    const w = Math.round(size.width * scale), h = Math.round(size.height * scale);
    if (!w || !h) return;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const ctx = c.getContext('2d')!;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawNetwork(ctx, size.width, size.height, scene);
  }, [scene, size]);

  return <canvas ref={canvas} className="network" role="img" aria-label={label} />;
}
