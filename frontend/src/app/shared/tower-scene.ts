/* The 3D part of the tower (tower.ts). It is a file of its own so that three.js downloads only when a tower is on screen.
   Nothing here knows about Angular. The scene draws while something moves and stops when it is off screen or still. */
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Fog, Group,
  HemisphereLight, IcosahedronGeometry, InstancedMesh, Material, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PCFShadowMap,
  ACESFilmicToneMapping, PerspectiveCamera, PlaneGeometry, Raycaster, SRGBColorSpace, Scene, Sprite, SpriteMaterial, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { TowerDay } from './tower-days';

export interface TowerOptions {
  sign: string;
  days: TowerDay[];
  dark: boolean;
  /** No movement that the visitor did not start. */
  calm: boolean;
  onPoint(day: number | null, x: number, y: number): void;
  onPick(day: number): void;
}
export interface TowerScene {
  update(days: TowerDay[], now: number, pointed: number | null): void;
  theme(dark: boolean): void;
  /** Lights the windows one after another, bottom to top, then returns to the real state. */
  sweep(): void;
  dispose(): void;
}

const CORAL = 0xe2604f;
const FRONT = 4; // windows on the front of a floor; the other three are on the side
const BASE = 1.7;

/** A gradient that suits the sky the page draws behind the canvas (--sky-* in styles.scss). */
const LIGHT = { fog: 0xb58bb8, sky: 0xa9b6ff, ground: 0x6a4668, hemi: 1.55, sun: 0xffb585, sunPower: 3.3, rim: 1.2, floor: 0x555b9c, exposure: 1.16 };
const DARK = { fog: 0x2c2f6b, sky: 0xb4b6e8, ground: 0x2a2348, hemi: .85, sun: 0xd0cdf5, sunPower: 1.05, rim: .5, floor: 0x2a2f66, exposure: 1.02 };

export function createTower(host: HTMLElement, canvas: HTMLCanvasElement, o: TowerOptions): TowerScene {
  const small = matchMedia('(max-width: 760px)').matches;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  // Without a graphics chip every frame is drawn by the processor. Then the tower is a picture that is redrawn only when it changes.
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
  let still = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)));
  let ratio = still ? 1 : Math.min(devicePixelRatio, small ? 1.5 : 2);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = ACESFilmicToneMapping;

  const scene = new Scene();
  const fog = scene.fog = new Fog(LIGHT.fog, 46, 88);
  const hemi = new HemisphereLight();
  const sun = new DirectionalLight();
  sun.position.set(22, 16, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(still || small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, far: 80 });
  Object.assign(sun.shadow, { radius: 5, bias: -.0006, normalBias: .04 });
  const rim = new DirectionalLight(0x6f7dff);
  rim.position.set(-18, 12, -10);
  scene.add(hemi, sun, rim);

  // ---- building blocks. Everything that never changes is merged into one mesh per material, which keeps old laptops smooth.
  const fixed = new Map<Material, BufferGeometry[]>();
  const keep = (g: BufferGeometry, m: Material) => { fixed.set(m, [...(fixed.get(m) ?? []), g.index ? g.toNonIndexed() : g]); };
  const solid = (color: number, roughness = .85) => new MeshStandardMaterial({ color, roughness });
  const box = (w: number, h: number, d: number, m: Material, x: number, y: number, z: number, r = .06) =>
    keep((r ? new RoundedBoxGeometry(w, h, d, 2, r) : new BoxGeometry(w, h, d)).translate(x, y + h / 2, z), m);
  const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    draw(c.getContext('2d')!);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };

  // ---- ground and streets
  const groundMat = solid(LIGHT.floor, 1);
  const ground = new Mesh(new CircleGeometry(160, 48).rotateX(-Math.PI / 2), groundMat);
  ground.receiveShadow = true;
  scene.add(ground);
  const road = solid(0x363c74, 1), line = solid(0xc9c4ea);
  box(11, .3, 10, solid(0xd9c3c8), 0, 0, 0, .12);
  box(3.2, .04, 120, road, 9, 0, 0, 0);
  box(120, .04, 3.2, road, 0, .002, 8.5, 0);
  for (let i = -26; i < 26; i++) {
    if (Math.abs(i * 2.2 - 8.5) > 2) box(.1, .02, .9, line, 9, .04, i * 2.2, 0);
    if (Math.abs(i * 2.2 - 9) > 2) box(.9, .02, .1, line, i * 2.2, .05, 8.5, 0);
  }

  // ---- what is behind a lit window: a desk, a screen, someone at work
  const rooms = [0, 1, 2, 3, 4, 5, 6, 7].map(v => paint(128, 112, c => {
    const [a, b] = [['#ffdd94', '#ffb955'], ['#ffe6ae', '#ffc468'], ['#ffd388', '#ffa855']][v % 3];
    const wall = c.createLinearGradient(0, 0, 0, 112);
    wall.addColorStop(0, a);
    wall.addColorStop(1, b);
    c.fillStyle = wall; c.fillRect(0, 0, 128, 112);
    const fill = (color: string, shape: () => void) => { c.fillStyle = color; c.beginPath(); shape(); c.fill(); };
    fill('#fff6da', () => c.ellipse(64, 2, 26, 7, 0, 0, 7));
    fill('#8a4a2c', () => { c.rect(14, 80, 72, 6); c.rect(20, 86, 4, 26); c.rect(76, 86, 4, 26); });
    if (v % 4 !== 1) {
      fill('#3b2f57', () => { c.rect(30, 54, 34, 23); c.rect(44, 77, 6, 4); });
      fill('#c9e4ff', () => c.rect(33, 57, 28, 17));
    }
    if (v % 4 !== 2) {
      const shirt = ['#5b3a8c', '#245d7a', '#a33d4c'][v % 3];
      fill('#7a4a35', () => c.arc(82, 50, 9, 0, 7));
      fill(shirt, () => c.roundRect(68, 60, 28, 30, 10));
    }
    fill('#2f7a57', () => c.ellipse(110, 74, 10, 18, 0, 0, 7));
    fill('#c2553a', () => c.rect(102, 90, 16, 14));
  }));
  const lit = rooms.map(map => new MeshBasicMaterial({ map, toneMapped: false }));
  // started but not finished: the lamp is on, the blind is still down
  const partly = rooms.map(map => new MeshBasicMaterial({ map, toneMapped: false, color: 0x8a7fa8 }));
  const glass = (top: string, bottom: string) => new MeshBasicMaterial({ toneMapped: false, map: paint(64, 64, c => {
    const g = c.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    c.fillStyle = 'rgba(200,205,255,.13)';
    c.beginPath(); c.moveTo(12, 64); c.lineTo(44, 0); c.lineTo(58, 0); c.lineTo(26, 64); c.fill();
  }) });
  const dark = glass('#4a508f', '#20265c');

  // ---- the tower
  const W = 6.2, D = 4.8;
  const floors = Math.max(...o.days.map(d => d.floor));
  const H = 12.4 / floors;
  const wall = solid(0xf2e4dc, .8), slab = solid(0xffffff, .7), brick = solid(0xc98d7d), awning = solid(CORAL, .7), pole = solid(0x3b2f57);
  const windows = new Map<number, Mesh>();
  box(W + .7, BASE - .3, D + .7, brick, 0, .3, 0, .08);
  const shop = (x: number, z: number, side: boolean, v: number) => {
    const m = new Mesh(new PlaneGeometry(1.05, .92), lit[v]);
    m.position.set(x, .92, z);
    if (side) m.rotation.y = Math.PI / 2;
    scene.add(m);
  };
  for (let i = 0; i < 4; i++) shop(-2.25 + i * 1.5, D / 2 + .362, false, (i * 3) % 8);
  for (let i = 0; i < 3; i++) shop(W / 2 + .362, 1.5 - i * 1.5, true, (i * 5 + 1) % 8);
  box(W + 1.5, .14, 1.4, awning, 0, 1.52, D / 2 + .9, .05);

  const inFloor = new Map<number, number>();
  for (let f = 0; f < floors; f++) {
    const y = BASE + f * H;
    box(W, H, D, wall, 0, y, 0, .03);
    box(W + .28, .13, D + .28, slab, 0, y - .05, 0, .05);
  }
  const winH = H * .68;
  for (const d of o.days) {
    const i = inFloor.get(d.floor) ?? 0;
    inFloor.set(d.floor, i + 1);
    const y = BASE + (d.floor - 1) * H + H * .53, front = i < FRONT;
    const m = new Mesh(new PlaneGeometry(1.18, winH), dark);
    if (front) m.position.set(-2.25 + i * 1.5, y, D / 2 + .012);
    else { m.position.set(W / 2 + .012, y, 1.5 - (i - FRONT) * 1.5); m.rotation.y = Math.PI / 2; }
    m.userData = { day: d.day, room: (d.day * 5) % 8, front };
    scene.add(m);
    windows.set(d.day, m);
    const { x, z } = m.position;
    if (front) box(1.3, .06, .16, slab, x, y - winH / 2 - .07, D / 2 + .06, .02);
    else box(.16, .06, 1.3, slab, W / 2 + .06, y - winH / 2 - .07, z, .02);
    if (d.mock) {
      if (front) box(1.24, .06, .5, awning, x, y + winH / 2 + .02, D / 2 + .25, .02);
      else box(.5, .06, 1.24, awning, W / 2 + .25, y + winH / 2 + .02, z, .02);
    }
  }
  const top = BASE + floors * H;
  box(W + .35, .22, D + .35, slab, 0, top, 0, .06);
  box(2.2, .8, 1.8, brick, -1.3, top + .2, -.8, .05);
  box(1.1, .5, 1.1, solid(0x8d93c9), 1.9, top + .2, -.7, .1);

  // ---- the sign on the roof: the job at the end of the plan. It turns on with the last window.
  const signW = 5.6, signH = 1.05;
  for (let i = 0; i < 4; i++) box(.09, 1.1, .09, pole, -2.1 + i * 1.4, top + .2, 1.9, 0);
  box(signW, signH, .16, pole, 0, top + .9, 1.9, .05);
  const signTexture = (on: boolean) => paint(1024, 192, c => {
    c.fillStyle = on ? '#e2604f' : '#3b3773';
    c.beginPath(); c.roundRect(4, 4, 1016, 184, 28); c.fill();
    c.fillStyle = on ? '#fff6da' : '#c4b8e6';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let size = 124;
    do { c.font = `800 ${size -= 4}px "Archivo Variable", sans-serif`; } while (c.measureText(o.sign).width > 930);
    c.fillText(o.sign, 512, 102);
  });
  const signMat = new MeshBasicMaterial({ toneMapped: false, transparent: true });
  const sign = new Mesh(new PlaneGeometry(signW, signH), signMat);
  sign.position.set(0, top + .9 + signH / 2, 1.99);
  scene.add(sign);
  let signs: [CanvasTexture, CanvasTexture] | undefined;
  let signOn = false;
  const showSign = (on: boolean) => {
    signOn = on;
    signs ??= [signTexture(false), signTexture(true)];
    signMat.map = signs[on ? 1 : 0];
    signMat.needsUpdate = true;
  };

  // ---- light around today's window, and a frame around the one being pointed at
  const glow = paint(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,214,130,.36)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  const halo = new Sprite(new SpriteMaterial({ map: glow, blending: AdditiveBlending, depthWrite: false }));
  halo.scale.setScalar(2.9);
  const frameMat = new MeshBasicMaterial({ color: 0xfff3d1, toneMapped: false });
  const frame = (mat: Material) => {
    const t = .07, w = 1.18 + t * 2, h = winH + t * 2;
    const m = new Mesh(mergeGeometries([new BoxGeometry(w, t, .09).translate(0, h / 2 - t / 2, 0), new BoxGeometry(w, t, .09).translate(0, t / 2 - h / 2, 0),
      new BoxGeometry(t, h, .09).translate(w / 2 - t / 2, 0, 0), new BoxGeometry(t, h, .09).translate(t / 2 - w / 2, 0, 0)]), mat);
    m.visible = false;
    scene.add(m);
    return m;
  };
  const todayFrame = frame(new MeshBasicMaterial({ color: 0xffc65c, toneMapped: false })), pointFrame = frame(frameMat);
  halo.visible = false;
  scene.add(halo);
  const placeOn = (m: Object3D, w: Mesh | undefined, out: number) => {
    m.visible = !!w;
    if (!w) return;
    m.position.copy(w.position);
    if (w.userData['front']) m.position.z += out; else m.position.x += out;
    m.rotation.copy(w.rotation);
  };

  // ---- the neighbourhood, always the same
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const paneGeo = new PlaneGeometry(.42, .56);
  const panes: { on: number[][]; off: number[][] } = { on: [], off: [] };
  const block = (x: number, z: number, w: number, h: number, d: number, m: Material, share: number) => {
    box(w, h, d, m, x, 0, z, .05);
    box(w + .2, .16, d + .2, m, x, h, z, .04);
    const nx = Math.max(2, Math.round(w / .85)), nz = Math.max(2, Math.round(d / .85));
    for (let j = 0; j < Math.floor((h - .7) / .95); j++) {
      const y = .95 + j * .95;
      for (let i = 0; i < nx; i++) panes[random() < share ? 'on' : 'off'].push([x - w / 2 + (i + .5) * w / nx, y, z + d / 2 + .012, 0]);
      for (let i = 0; i < nz; i++) panes[random() < share ? 'on' : 'off'].push([x + w / 2 + .012, y, z + d / 2 - (i + .5) * d / nz, 1]);
    }
  };
  const clay = solid(0xd9826b), teal = solid(0x5a9c94), iris = solid(0x6f7dcb), sand = solid(0xd9a06b), plum = solid(0xae6a86), deep = solid(0x5d69b8);
  ([[-8.8, -1, 3.8, 6.2, 3.8, clay, .4], [-14.2, .5, 3.6, 4, 4, teal, .3], [-9, -8, 4, 9.5, 4, iris, .25], [-2, -9.5, 4.5, 7.5, 4, sand, .3],
    [5, -10, 4, 11, 4, deep, .2], [-16, -9, 4.5, 7, 4, plum, .3], [14.5, -4, 4, 5.5, 4, sand, .4], [15, 2.5, 4, 3.6, 3.5, teal, .4],
    [13.8, -11, 5, 8, 4, plum, .25], [-22, -4, 4.5, 5, 5, iris, .25], [-21, -14, 5, 10, 5, deep, .2], [-12, -18, 5, 12, 5, iris, .15],
    [0, -19, 5, 13, 5, deep, .15], [11, -20, 5, 10, 5, iris, .15], [22, -12, 5, 9, 5, deep, .15], [-29, -9, 5, 7, 5, plum, .2],
    [-30, -20, 6, 11, 5, iris, .15], [24, -2, 5, 6, 5, clay, .25],
  ] as [number, number, number, number, number, Material, number][]).forEach(b => block(...b));
  const at = new Object3D();
  for (const [list, m] of [[panes.on, new MeshBasicMaterial({ color: 0xffce7a, toneMapped: false })], [panes.off, solid(0x2f3772, .4)]] as const) {
    const mesh = new InstancedMesh(paneGeo, m, list.length);
    list.forEach((p, i) => {
      at.position.set(p[0], p[1], p[2]);
      at.rotation.y = p[3] ? Math.PI / 2 : 0;
      at.updateMatrix();
      mesh.setMatrixAt(i, at.matrix);
    });
    scene.add(mesh);
  }

  const trunk = solid(0x5a3b4b), leaves = [solid(0x4f9478), solid(0x7fae78), solid(0xdf9c5a)];
  [[-4.4, 4], [-2.9, 4.3], [2.9, 4.3], [4.5, 3.9], [4.7, -1], [4.7, -3.5], [-4.8, 0], [-6, 5.8], [-9, 5.5], [-12, 5.8], [-15, 5.2], [-3, 11.5], [0, 12],
    [4, 11.3], [12.3, 5.6], [12, 11.5], [-8, 12], [-13, 11.5], [-18, 5.8]].forEach(([x, z], i) => {
    const s = .7 + random() * .4;
    keep(new CylinderGeometry(.07, .1, .8).translate(x, .5, z), trunk);
    keep(new IcosahedronGeometry(.62 * s, 2).scale(1, 1.1, 1).translate(x, 1.15 + .2 * s, z), leaves[i % 3]);
  });

  const body = new RoundedBoxGeometry(1.3, .36, .66, 3, .12), cabin = new RoundedBoxGeometry(.72, .3, .58, 3, .1), tint = solid(0x2b3570, .2);
  const cars = [[CORAL, 1], [0xffc65c, -1], [0xf2e4dc, 1], [0x5a9c94, -1]].map(([color, way], i) => {
    const car = new Group(), a = new Mesh(body, solid(color, .4)), b = new Mesh(cabin, tint);
    a.position.y = .36;
    b.position.set(-.05, .64, 0);
    car.add(a, b);
    car.position.set(-22 + i * 11, 0, way > 0 ? 9.2 : 7.8);
    if (way < 0) car.rotation.y = Math.PI;
    scene.add(car);
    return { car, speed: way * (1.6 + i * .3) };
  });

  for (const [m, list] of fixed) {
    const mesh = new Mesh(mergeGeometries(list), m);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // ---- camera. The tower always fits the height of the panel; the panel says where in its width it stands.
  const camera = new PerspectiveCamera(24, 2, .1, 220);
  const middle = (top + 2) / 2 + .1;
  const rest = new Vector3(33, 14, 38);
  const orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, { enableZoom: false, enablePan: false, minPolarAngle: 1.12, maxPolarAngle: 1.46, minAzimuthAngle: .2, maxAzimuthAngle: 1.3,
    enableDamping: true, rotateSpeed: .6 });
  canvas.style.touchAction = 'pan-y'; // a finger moving up or down still scrolls the page
  orbit.target.set(0, middle, 0);
  camera.position.copy(rest);

  const size = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    const css = getComputedStyle(host);
    // --tower-x: where the tower stands, --tower-top and --tower-foot: the space kept free above and below it
    const x = parseFloat(css.getPropertyValue('--tower-x')) || .5;
    const above = parseFloat(css.getPropertyValue('--tower-top')) || 16, below = parseFloat(css.getPropertyValue('--tower-foot')) || 16;
    const free = Math.max(120, height - above - below);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const needed = (top + 2.6) / (free / height);
    camera.fov = (2 * Math.atan(needed / 2 / rest.distanceTo(orbit.target)) * 180) / Math.PI;
    camera.setViewOffset(width, height, (.5 - x) * width, (below - above) / 2, width, height);
    draw();
  };

  // ---- drawing: every frame while something moves, 30 a second for the cars alone, not at all when nothing does
  const pops = new Map<Mesh, number>();
  let visible = true, frameId = 0, last = 0, busyUntil = 0, intro = o.calm || still ? 1 : 0, slow = 0, frames = 0, carsOn = !o.calm && !still, sweepAt = 0;
  let state: TowerDay[] = o.days, today = 0;
  const draw = () => { busyUntil = performance.now() + (still ? 0 : 700); if (!frameId && visible) { last = 0; frameId = requestAnimationFrame(tick); } };
  function tick(t: number) {
    frameId = 0;
    const active = t < busyUntil || pops.size > 0 || intro < 1 || sweepAt > 0;
    if (!still) {
      if (!active && !carsOn) return;
      frameId = requestAnimationFrame(tick);
    }
    if (!active && last && t - last < 31) return;
    const measured = last > 0, gap = measured ? t - last : 16, dt = Math.min(gap / 1000, .05);
    last = t;
    if (intro < 1) {
      intro = Math.min(1, intro + dt / 1.5);
      const k = 1 - Math.pow(1 - intro, 3), a = Math.atan2(rest.x, rest.z) - (1 - k) * .42, r = Math.hypot(rest.x, rest.z);
      camera.position.set(Math.sin(a) * r, rest.y - (1 - k) * 5, Math.cos(a) * r);
    }
    if (carsOn) for (const c of cars) {
      c.car.position.x += c.speed * dt;
      if (Math.abs(c.car.position.x) > 40) c.car.position.x = -40 * Math.sign(c.speed);
    }
    if (sweepAt) {
      const n = Math.floor((t - sweepAt) / 26);
      state.forEach((d, i) => { if (i <= n) setWindow(windows.get(d.day)!, 1); });
      if (n >= state.length && !signOn) showSign(true);
      if (n > state.length + 45) { sweepAt = 0; apply(); }
    }
    for (const [w, start] of pops) {
      const k = Math.min((t - start) / 420, 1);
      w.scale.setScalar(.72 + .28 * (1 - Math.pow(1 - k, 3)));
      if (k === 1) pops.delete(w);
    }
    halo.material.opacity = o.calm ? .85 : .7 + .25 * Math.sin(t / 700);
    orbit.update();
    renderer.render(scene, camera);
    // a computer that cannot keep up gets a lighter picture: fewer pixels first, then no movement of its own
    if (still || !measured) return;
    frames++;
    if (gap > 70) slow++;
    if (slow >= 6 || frames >= 60) {
      if (slow >= 6) {
        if (ratio > 1) renderer.setPixelRatio(ratio = 1);
        else {
          still = true;
          carsOn = false;
          intro = 1;
          pops.forEach((_, w) => w.scale.setScalar(1));
          pops.clear();
          if (sweepAt) { sweepAt = 0; apply(); }
        }
        size();
      }
      slow = frames = 0;
    }
  }
  orbit.addEventListener('change', () => { if (still || performance.now() > busyUntil - 350) draw(); });
  orbit.addEventListener('start', () => { intro = 1; draw(); });

  const setWindow = (w: Mesh, done: number) => {
    const m = done >= 1 ? lit[w.userData['room']] : done > 0 ? partly[w.userData['room']] : dark;
    if (w.material === m) return;
    if (m !== dark && !o.calm && !still) pops.set(w, performance.now());
    w.material = m;
  };
  const apply = () => {
    for (const d of state) { const w = windows.get(d.day); if (w) setWindow(w, d.done); }
    const on = state.every(d => d.done >= 1);
    if (!signs || on !== signOn) showSign(on);
  };

  const theme = (isDark: boolean) => {
    const c = isDark ? DARK : LIGHT;
    fog.color.set(c.fog);
    hemi.color.set(c.sky); hemi.groundColor.set(c.ground); hemi.intensity = c.hemi;
    sun.color = new Color(c.sun); sun.intensity = c.sunPower;
    rim.intensity = c.rim;
    groundMat.color.set(c.floor);
    renderer.toneMappingExposure = c.exposure;
    draw();
  };

  // ---- pointing and picking
  const ray = new Raycaster(), spot = new Vector2(), panesList = [...windows.values()];
  const hit = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    spot.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(spot, camera);
    return { day: ray.intersectObjects(panesList)[0]?.object.userData['day'] as number | undefined, x: e.clientX - r.left, y: e.clientY - r.top };
  };
  let down: { x: number; y: number } | null = null, over: number | null = null;
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || (e.buttons && down)) return;
    const h = hit(e);
    canvas.style.cursor = h.day ? 'pointer' : 'grab';
    if (h.day || over) o.onPoint(over = h.day ?? null, h.x, h.y);
  };
  const leave = () => { if (over) o.onPoint(over = null, 0, 0); };
  const press = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
  const release = (e: PointerEvent) => {
    const tap = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6;
    down = null;
    const h = tap ? hit(e) : null;
    if (h?.day) o.onPick(h.day);
  };
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('pointerdown', press);
  canvas.addEventListener('pointerup', release);

  const resizer = new ResizeObserver(size);
  resizer.observe(host);
  const watcher = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) draw(); else { cancelAnimationFrame(frameId); frameId = 0; } });
  watcher.observe(host);

  apply();
  theme(o.dark);
  size();
  // the sign needs the web font; draw it again if the font comes late
  void document.fonts.load('800 100px "Archivo Variable"').then(() => {
    if (!signs) return;
    signs.forEach(s => s.dispose());
    signs = undefined;
    showSign(signOn);
    draw();
  });

  return {
    theme,
    update(days, now, pointed) {
      state = days;
      today = now;
      if (!sweepAt) apply();
      const w = windows.get(today);
      placeOn(todayFrame, w, .03);
      placeOn(halo, w, .4);
      placeOn(pointFrame, pointed && pointed !== today ? windows.get(pointed) : undefined, .04);
      draw();
    },
    sweep() { if (!o.calm && !still) { sweepAt = performance.now() + 900; draw(); } },
    dispose() {
      cancelAnimationFrame(frameId);
      visible = false;
      resizer.disconnect();
      watcher.disconnect();
      orbit.dispose();
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('pointerdown', press);
      canvas.removeEventListener('pointerup', release);
      scene.traverse(x => { if (x instanceof Mesh) { x.geometry.dispose(); for (const m of [x.material].flat() as MeshBasicMaterial[]) { m.map?.dispose(); m.dispose(); } } });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
