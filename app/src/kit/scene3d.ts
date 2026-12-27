import {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, DirectionalLight, EdgesGeometry, Group, HemisphereLight, LineBasicMaterial, LineSegments,
  Mesh, MeshLambertMaterial, PerspectiveCamera, Scene, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HOSTS, HOSTS_PER_LEAF, LEAVES, MARK_FROM, PACKET, QUEUE_CAPACITY, SPINES } from '../engine/constants';
import { hostToLeaf, leafToHost, leafToSpine, PLACES, spineToLeaf } from '../engine/links';
import { INK, MARKED } from './colors';
import type { NetworkScene } from './drawNetwork';

const LOAD_WINDOW = 10, TOWER = 2.7;
const CALM = '#7d8fa3', IDLE = new Color('#cfd4da'), BUSY = new Color('#56657a'), HOT = new Color(MARKED);
const HOST_R = 9.5, LEAF_R = 5, SPINE_R = 3.4, LEAF_Y = 2.4, SPINE_Y = 6;

const around = (radius: number, turn: number, y: number) => new Vector3(radius * Math.cos(turn * 2 * Math.PI), y, radius * Math.sin(turn * 2 * Math.PI));
const hostAt = (h: number) => around(HOST_R, (h + 0.5) / HOSTS, 0);
const leafAt = (l: number) => around(LEAF_R, (l + 0.5) / LEAVES, LEAF_Y);
const spineAt = (s: number) => around(SPINE_R, (s + 0.5) / SPINES, SPINE_Y);

export interface Label { text: string; x: number; y: number }

/** Hosts in a circle, like the class. Racks inside, spines above. A tower shows how much is waiting for that spine or host. */
export class NetworkIn3D {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(36, 1, 0.1, 100);
  private controls: OrbitControls;
  private links: LineSegments;
  private linkEnds: number[][] = [];
  private spines: Mesh[] = [];
  private hosts: Mesh[] = [];
  private spineTowers: Mesh[] = [];
  private hostTowers: Mesh[] = [];
  private dead = new Group();
  private width = 1;
  private height = 1;

  constructor(canvas: HTMLCanvasElement, private onChange: () => void) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.scene.add(new HemisphereLight('#ffffff', '#c9ccd2', 2.4));
    const sun = new DirectionalLight('#ffffff', 1.6);
    sun.position.set(6, 14, 8);
    this.scene.add(sun);
    const floor = new Mesh(new CircleGeometry(HOST_R + 1.6, 64), new MeshLambertMaterial({ color: '#eceae3' }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.26;
    this.scene.add(floor);

    const box = (size: [number, number, number], at: Vector3, color: string, turn = 0) => {
      const mesh = new Mesh(new BoxGeometry(...size), new MeshLambertMaterial({ color }));
      mesh.position.copy(at);
      mesh.rotation.y = -turn * 2 * Math.PI;
      this.scene.add(mesh);
      return mesh;
    };
    const tower = (at: Vector3, width: number) => {
      const mesh = box([width, 1, width], at, CALM);
      mesh.geometry.translate(0, 0.5, 0); // grows upward from its base
      mesh.visible = false;
      return mesh;
    };
    for (let l = 0; l < LEAVES; l++) box([0.9, 0.35, 3.2], leafAt(l), INK, (l + 0.5) / LEAVES);
    for (let s = 0; s < SPINES; s++) {
      this.spines.push(box([1, 0.35, 1.5], spineAt(s), INK, (s + 0.5) / SPINES));
      this.spineTowers.push(tower(spineAt(s).add(new Vector3(0, 0.2, 0)), 0.62));
    }
    for (let h = 0; h < HOSTS; h++) {
      this.hosts.push(box([0.6, 0.5, 0.6], hostAt(h), '#a3b0b8', (h + 0.5) / HOSTS));
      this.hostTowers.push(tower(around(HOST_R - 1.05, (h + 0.5) / HOSTS, -0.25), 0.55));
    }

    const points: number[] = [];
    const link = (a: Vector3, b: Vector3, ...queues: number[]) => {
      points.push(...a.toArray(), ...b.toArray());
      this.linkEnds.push(queues);
    };
    for (let l = 0; l < LEAVES; l++) for (let s = 0; s < SPINES; s++) link(leafAt(l), spineAt(s), leafToSpine(l, s), spineToLeaf(l, s));
    for (let h = 0; h < HOSTS; h++) link(hostAt(h), leafAt(Math.floor(h / HOSTS_PER_LEAF)), hostToLeaf(h), leafToHost(h));
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(points.length), 3));
    this.links = new LineSegments(geometry, new LineBasicMaterial({ vertexColors: true }));
    this.scene.add(this.links, this.dead);

    this.camera.position.set(0, 14, 21);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(0, 2.2, 0);
    this.controls.enablePan = false;
    this.controls.enableZoom = false; // The page must keep scrolling.
    this.controls.minPolarAngle = 0.5;
    this.controls.maxPolarAngle = 1.45;
    this.controls.addEventListener('change', this.onChange);
    this.controls.update();
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    // Stand far enough back to see the whole circle, however narrow the picture is.
    const reach = Math.tan((this.camera.fov / 2) * (Math.PI / 180)) * Math.min(1.55, this.camera.aspect);
    this.camera.position.sub(this.controls.target).setLength((HOST_R + 2.6) / reach).add(this.controls.target);
    this.controls.update();
  }

  /** Turns the view, in radians. Also works from the keyboard, through the buttons beside the picture. */
  turn(angle: number) {
    this.camera.position.sub(this.controls.target).applyAxisAngle(new Vector3(0, 1, 0), angle).add(this.controls.target);
    this.controls.update();
  }

  draw({ settings, timeline, time, host }: NetworkScene): Label[] {
    const deadSpine = settings.deadSpine && time >= settings.deadSpine.from && time < settings.deadSpine.to ? settings.deadSpine.spine : -1;
    const waitingForSpine = new Float32Array(SPINES), longest = new Float32Array(SPINES);
    if (timeline)
      PLACES.forEach((place, queue) => {
        if (!('spine' in place)) return;
        const bytes = timeline.waiting(queue, time);
        waitingForSpine[place.spine] += bytes;
        longest[place.spine] = Math.max(longest[place.spine], bytes);
      });
    const grow = (tower: Mesh, bytes: number, hot: boolean) => {
      tower.visible = bytes > 0;
      tower.scale.y = Math.max(0.03, (bytes / QUEUE_CAPACITY) * TOWER);
      (tower.material as MeshLambertMaterial).color.set(hot ? MARKED : CALM);
    };
    for (let s = 0; s < SPINES; s++) {
      const isDead = s === deadSpine;
      grow(this.spineTowers[s], isDead ? 0 : waitingForSpine[s], longest[s] > MARK_FROM * (settings.slowSpines?.[s] ?? 1));
      this.spines[s].visible = !isDead;
    }
    for (let h = 0; h < HOSTS; h++) {
      const bytes = timeline?.waiting(leafToHost(h), time) ?? 0;
      grow(this.hostTowers[h], bytes, bytes > MARK_FROM);
      (this.hosts[h].material as MeshLambertMaterial).color.set(h === host?.id ? INK : '#a3b0b8');
      this.hosts[h].scale.setScalar(h === host?.id ? 1.5 : 1);
    }
    this.markDead(deadSpine);
    this.colorLinks(timeline, time, deadSpine);
    this.renderer.render(this.scene, this.camera);

    const labels: Label[] = [];
    if (host) labels.push(this.label(host.name, hostAt(host.id).add(new Vector3(0, -0.9, 0))));
    if (deadSpine >= 0) labels.push(this.label('dead spine', spineAt(deadSpine).add(new Vector3(0, 0.8, 0))));
    for (const [s, speed] of Object.entries(settings.slowSpines ?? {})) labels.push(this.label(speed === 0.5 ? '½ speed' : '¼ speed', spineAt(Number(s)).add(new Vector3(0, -0.7, 0))));
    return labels;
  }

  /** A dead spine is only an outline: nothing there answers. */
  private markDead(spine: number) {
    if (this.dead.userData.spine === spine) return;
    this.dead.userData.spine = spine;
    this.dead.clear();
    if (spine < 0) return;
    const outline = new LineSegments(new EdgesGeometry(this.spines[spine].geometry), new LineBasicMaterial({ color: '#8b8878' }));
    outline.position.copy(this.spines[spine].position);
    outline.rotation.copy(this.spines[spine].rotation);
    this.dead.add(outline);
  }

  private colorLinks(timeline: NetworkScene['timeline'], time: number, deadSpine: number) {
    const traffic = timeline?.traffic(time - LOAD_WINDOW, time), full = (LOAD_WINDOW * 12_500) / PACKET;
    const colors = this.links.geometry.getAttribute('color'), color = new Color();
    this.linkEnds.forEach(([there, back], i) => {
      const place = PLACES[there];
      const busiest = traffic && traffic.all[back] > traffic.all[there] ? back : there;
      const all = traffic?.all[busiest] ?? 0;
      if ('spine' in place && place.spine === deadSpine) color.set('#eceae3');
      else if (all > 4 && traffic!.notClean[busiest] > all / 2) color.copy(HOT);
      else color.copy(IDLE).lerp(BUSY, Math.min(1, all / full));
      colors.setXYZ(2 * i, color.r, color.g, color.b);
      colors.setXYZ(2 * i + 1, color.r, color.g, color.b);
    });
    colors.needsUpdate = true;
  }

  private label(text: string, at: Vector3): Label {
    const p = at.project(this.camera);
    return { text, x: ((p.x + 1) / 2) * this.width, y: ((1 - p.y) / 2) * this.height };
  }

  dispose() {
    this.controls.dispose();
    this.scene.traverse((o) => {
      if (o instanceof Mesh || o instanceof LineSegments) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    this.renderer.dispose();
  }
}
