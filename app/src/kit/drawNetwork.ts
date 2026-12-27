import { HOSTS, HOSTS_PER_LEAF, LEAVES, MARK_FROM, PACKET, QUEUE_CAPACITY, SPINES } from '../engine/constants';
import { hostToLeaf, leafToHost, leafToSpine, LINKS, PLACES, spineToLeaf } from '../engine/links';
import type { Settings } from '../engine/types';
import { CLEAN, INK, KIND_COLORS, LOST, MARKED, TRIMMED } from './colors';
import type { Timeline } from './timeline';

export interface NetworkScene {
  settings: Pick<Settings, 'slowSpines' | 'deadSpine'>;
  timeline: Timeline | null;
  time: number;
  /** Draw single packets. Only useful in slow motion: at normal speed one crosses a link within a frame. */
  packets: boolean;
  /** One host to point out, and what to call it. */
  host?: { id: number; name: string };
}

const LINK_TIME = 1; // microseconds
const LOAD_WINDOW = 10;
const LINE = '#c5ced0';
const LABEL = '#4c5d66';

type Point = [number, number];

function layout(width: number, height: number) {
  const left = 64, right = width - 14, usable = right - left;
  const y = { spine: 62, leaf: Math.max(height * 0.58, 150), host: height - 32 };
  return {
    y, left,
    spine: (i: number): Point => [left + (usable * (i + 0.5)) / SPINES, y.spine],
    leaf: (i: number): Point => [left + (usable * (i + 0.5)) / LEAVES, y.leaf],
    host: (i: number): Point => {
      const rack = Math.floor(i / HOSTS_PER_LEAF), rackWidth = usable / LEAVES;
      return [left + rackWidth * rack + (rackWidth * (0.6 + (i % HOSTS_PER_LEAF))) / (HOSTS_PER_LEAF + 0.2), y.host];
    },
    spineWidth: Math.min(58, (usable / SPINES) * 0.72),
    leafWidth: Math.min(150, (usable / LEAVES) * 0.7),
    hostSize: Math.min(13, usable / 48),
  };
}

export function drawNetwork(ctx: CanvasRenderingContext2D, width: number, height: number, scene: NetworkScene) {
  const { timeline, time, settings } = scene;
  const at = layout(width, height);
  const deadNow = (spine: number) => settings.deadSpine?.spine === spine && time >= settings.deadSpine.from && time < settings.deadSpine.to;
  ctx.clearRect(0, 0, width, height);
  ctx.lineCap = 'round';

  const ends = (link: number): [Point, Point] => {
    const p = PLACES[link];
    if (p.type === 'leafToSpine') return [at.leaf(p.leaf), at.spine(p.spine)];
    if (p.type === 'spineToLeaf') return [at.spine(p.spine), at.leaf(p.leaf)];
    if (p.type === 'leafToHost') return [at.leaf(p.leaf), at.host(p.host)];
    return [at.host(p.host), at.leaf(p.leaf)];
  };

  // Links: thicker and darker with traffic, orange when most of it is marked.
  const traffic = timeline?.traffic(time - LOAD_WINDOW, time);
  const full = (LOAD_WINDOW * 12_500) / PACKET;
  const line = (there: number, back: number, spine: number) => {
    const busy = traffic ? Math.min(1, Math.max(traffic.all[there], traffic.all[back]) / full) : 0;
    const busiest = traffic && traffic.all[back] > traffic.all[there] ? back : there;
    const marked = traffic && traffic.all[busiest] > 4 && traffic.notClean[busiest] > traffic.all[busiest] / 2;
    const [a, b] = ends(there);
    ctx.beginPath();
    ctx.setLineDash(deadNow(spine) ? [3, 6] : []);
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.strokeStyle = marked ? MARKED : LINE;
    ctx.lineWidth = 1 + 3 * busy;
    ctx.stroke();
    if (!marked && busy > 0) {
      ctx.globalAlpha = busy * 0.45;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  };
  for (let leaf = 0; leaf < LEAVES; leaf++) for (let s = 0; s < SPINES; s++) line(leafToSpine(leaf, s), spineToLeaf(leaf, s), s);
  for (let h = 0; h < HOSTS; h++) line(hostToLeaf(h), leafToHost(h), -1);
  ctx.setLineDash([]);

  if (timeline && scene.packets) {
    const { time: started, link, kind } = timeline.recording.hops;
    const [from, to] = timeline.hops(time - LINK_TIME, time);
    for (let i = from; i < to; i++) {
      if (link[i] >= LINKS) continue;
      const [a, b] = ends(link[i]);
      const done = (time - started[i]) / LINK_TIME;
      drawSymbol(ctx, a[0] + (b[0] - a[0]) * done, a[1] + (b[1] - a[1]) * done, 3.4, kind[i]);
    }
  }

  // Switches, each with its queues as small bars. A bar turns orange once packets start getting marked.
  const bar = (queue: number, x: number, base: number, w: number, up: number, speed: number) => {
    if (!timeline) return;
    const bytes = timeline.waiting(queue, time);
    if (bytes <= 0) return;
    const h = Math.max(1.5, (bytes / QUEUE_CAPACITY) * 38);
    ctx.fillStyle = bytes > MARK_FROM * speed ? MARKED : '#6f8a92';
    ctx.fillRect(x, up > 0 ? base - h : base, w, h);
  };
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let s = 0; s < SPINES; s++) {
    const [x, y] = at.spine(s), w = at.spineWidth, speed = settings.slowSpines?.[s] ?? 1, dead = deadNow(s);
    ctx.fillStyle = dead ? '#ffffff' : INK;
    ctx.strokeStyle = dead ? LOST : INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 9, w, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.font = `600 ${w < 40 ? 11 : 12}px system-ui, sans-serif`;
    ctx.fillStyle = dead ? '#6b675e' : '#ffffff';
    ctx.fillText(dead ? 'dead' : speed < 1 ? (speed === 0.5 ? '½' : '¼') + (w > 50 ? ' speed' : '') : String(s + 1), x, y + 1);
    if (!dead) for (let leaf = 0; leaf < LEAVES; leaf++) bar(spineToLeaf(leaf, s), x - w / 2 + 3 + (leaf * (w - 6)) / LEAVES, y - 11, (w - 6) / LEAVES - 2, 1, speed);
  }
  for (let leaf = 0; leaf < LEAVES; leaf++) {
    const [x, y] = at.leaf(leaf), w = at.leafWidth;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 7, w, 14, 4);
    ctx.fill();
    for (let s = 0; s < SPINES; s++) bar(leafToSpine(leaf, s), x - w / 2 + 3 + (s * (w - 6)) / SPINES, y - 9, (w - 6) / SPINES - 2, 1, settings.slowSpines?.[s] ?? 1);
    for (let i = 0; i < HOSTS_PER_LEAF; i++) bar(leafToHost(leaf * HOSTS_PER_LEAF + i), x - w / 2 + 3 + (i * (w - 6)) / HOSTS_PER_LEAF, y + 9, (w - 6) / HOSTS_PER_LEAF - 2, -1, 1);
  }
  for (let h = 0; h < HOSTS; h++) {
    const [x, y] = at.host(h), mine = h === scene.host?.id, size = at.hostSize * (mine ? 1.5 : 1);
    ctx.fillStyle = mine ? INK : '#8fa1a8';
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
    if (mine) {
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillStyle = INK;
      ctx.fillText(scene.host!.name, Math.max(at.left + ctx.measureText(scene.host!.name).width / 2, x), y + 19);
    }
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = LABEL;
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.fillText('Spines', 0, at.y.spine + 1);
  ctx.fillText('Racks', 0, at.y.leaf + 1);
  ctx.fillText('Hosts', 0, at.y.host + 1);
}

/** Clean: circle. Marked: triangle. Trimmed: cross. */
export function drawSymbol(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, kind: number) {
  ctx.beginPath();
  if (kind === 2) {
    ctx.moveTo(x - r, y - r);
    ctx.lineTo(x + r, y + r);
    ctx.moveTo(x + r, y - r);
    ctx.lineTo(x - r, y + r);
    ctx.strokeStyle = TRIMMED;
    ctx.lineWidth = r * 0.6;
    ctx.stroke();
    return;
  }
  ctx.fillStyle = KIND_COLORS[kind] ?? CLEAN;
  if (kind === 1) {
    ctx.moveTo(x, y - r * 1.2);
    ctx.lineTo(x + r * 1.2, y + r);
    ctx.lineTo(x - r * 1.2, y + r);
  } else {
    ctx.arc(x, y, r, 0, 7);
  }
  ctx.fill();
}
