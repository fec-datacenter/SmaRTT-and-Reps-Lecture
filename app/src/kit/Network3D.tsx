import { useEffect, useRef, useState } from 'react';
import type { NetworkScene } from './drawNetwork';
import { NetworkCanvas } from './NetworkCanvas';
import type { Label, NetworkIn3D } from './scene3d';

const load = () => import('./scene3d');

export function can3D(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/** Fetches the 3D part quietly, so it is there even if the network is gone by the finale. */
export const prepare3D = () => { load().catch(() => {}); };

/** The same run in 3D. If anything goes wrong, the 2D picture takes over. */
export function Network3D({ scene, label }: { scene: NetworkScene; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<NetworkIn3D | null>(null);
  const [ready, setReady] = useState(0); // counts up whenever a new frame is needed
  const [failed, setFailed] = useState(false);
  const [labels, setLabels] = useState<Label[]>([]);

  useEffect(() => {
    const element = canvas.current!;
    let gone = false;
    let watcher: ResizeObserver | undefined;
    const redraw = () => setReady((n) => n + 1);
    const lost = () => setFailed(true);
    element.addEventListener('webglcontextlost', lost);
    load().then(({ NetworkIn3D }) => {
      if (gone) return;
      view.current = new NetworkIn3D(element, redraw);
      watcher = new ResizeObserver(([{ contentRect }]) => {
        view.current?.resize(contentRect.width, contentRect.height);
        redraw();
      });
      watcher.observe(element.parentElement!);
    }).catch(lost);
    return () => {
      gone = true;
      element.removeEventListener('webglcontextlost', lost);
      watcher?.disconnect();
      view.current?.dispose();
      view.current = null;
    };
  }, []);

  useEffect(() => {
    if (view.current && ready > 0) setLabels(view.current.draw(scene));
  }, [scene.timeline, scene.time, scene.settings, scene.host?.id, ready]);

  if (failed) return <NetworkCanvas scene={scene} label={label} />;
  return (
    <div className="network three">
      <canvas ref={canvas} role="img" aria-label={`${label} Shown in 3D: hosts in a circle, spines above, queues as towers.`} />
      {labels.map((l) => <span key={l.text} className="three-label" style={{ left: l.x, top: l.y }} aria-hidden="true">{l.text}</span>)}
      <div className="three-turn">
        <button className="toggle" aria-label="Turn left" onClick={() => view.current?.turn(-0.35)}>↺</button>
        <button className="toggle" aria-label="Turn right" onClick={() => view.current?.turn(0.35)}>↻</button>
      </div>
    </div>
  );
}
