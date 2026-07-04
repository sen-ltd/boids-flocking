// Canvas front-end for the flocking model in ./boids. The simulation itself is
// pure and lives in boids.ts; this file only owns the canvas, the animation
// loop, the control panel, and pointer interaction.

import { step, wrap, mag, defaultParams, type Boid, type Params, type Vec } from './boids';

const canvas = document.getElementById('stage') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

let width = 0;
let height = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  // Backing store at device resolution; CSS keeps the element at logical size.
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  // Reset any prior transform (setting canvas.width already does) and scale so
  // all drawing below can use logical (CSS) coordinates.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const params: Params = { ...defaultParams };
let boids: Boid[] = [];

function spawn(n: number) {
  boids = Array.from({ length: n }, () => {
    const a = Math.random() * Math.PI * 2;
    const s = 1 + Math.random() * params.maxSpeed;
    return {
      pos: { x: Math.random() * width, y: Math.random() * height },
      vel: { x: Math.cos(a) * s, y: Math.sin(a) * s },
    };
  });
}

// ---- pointer: hold to scatter the flock away from the cursor ----
const pointer = { x: 0, y: 0, active: false };
const REPEL_RADIUS = 130;
const REPEL_FORCE = 0.9;

function pointerPos(e: PointerEvent): Vec {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
canvas.addEventListener('pointerdown', (e) => {
  pointer.active = true;
  Object.assign(pointer, pointerPos(e));
});
canvas.addEventListener('pointermove', (e) => Object.assign(pointer, pointerPos(e)));
window.addEventListener('pointerup', () => (pointer.active = false));

function applyPointer() {
  if (!pointer.active) return;
  for (const b of boids) {
    const dx = b.pos.x - pointer.x;
    const dy = b.pos.y - pointer.y;
    const d = Math.hypot(dx, dy);
    if (d > 0 && d < REPEL_RADIUS) {
      const f = (REPEL_FORCE * (REPEL_RADIUS - d)) / REPEL_RADIUS;
      b.vel.x += (dx / d) * f;
      b.vel.y += (dy / d) * f;
    }
  }
}

// ---- rendering ----
function hslForHeading(vel: Vec): string {
  const hue = ((Math.atan2(vel.y, vel.x) * 180) / Math.PI + 360) % 360;
  return `hsl(${hue.toFixed(0)} 85% 65%)`;
}

let trails = true;

function draw() {
  if (trails) {
    ctx.fillStyle = 'rgba(11, 16, 32, 0.22)'; // fade previous frame for motion trails
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0b1020';
    ctx.fillRect(0, 0, width, height);
  }

  for (const b of boids) {
    const angle = Math.atan2(b.vel.y, b.vel.x);
    ctx.save();
    ctx.translate(b.pos.x, b.pos.y);
    ctx.rotate(angle);
    ctx.fillStyle = hslForHeading(b.vel);
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-4, 3);
    ctx.lineTo(-4, -3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function frame() {
  boids = step(boids, params, width, height);
  applyPointer();
  // re-wrap after the pointer nudge so nothing escapes the torus
  for (const b of boids) {
    b.pos.x = wrap(b.pos.x, width);
    b.pos.y = wrap(b.pos.y, height);
    const s = mag(b.vel);
    if (s > params.maxSpeed) {
      b.vel.x *= params.maxSpeed / s;
      b.vel.y *= params.maxSpeed / s;
    }
  }
  draw();
  requestAnimationFrame(frame);
}

// ---- controls ----
function bind(id: string, outId: string, onChange: (v: number) => void, fmt = (v: number) => v.toFixed(2)) {
  const input = document.getElementById(id) as HTMLInputElement;
  const out = document.getElementById(outId) as HTMLOutputElement;
  const update = () => {
    const v = parseFloat(input.value);
    out.textContent = fmt(v);
    onChange(v);
  };
  input.addEventListener('input', update);
  update();
}

bind('sep', 'sepOut', (v) => (params.separation = v));
bind('ali', 'aliOut', (v) => (params.alignment = v));
bind('coh', 'cohOut', (v) => (params.cohesion = v));
bind('per', 'perOut', (v) => (params.perception = v), (v) => v.toFixed(0));
bind('spd', 'spdOut', (v) => (params.maxSpeed = v), (v) => v.toFixed(1));
bind(
  'cnt',
  'cntOut',
  (v) => {
    const target = Math.round(v);
    if (target > boids.length) {
      for (let i = boids.length; i < target; i++) {
        const a = Math.random() * Math.PI * 2;
        boids.push({
          pos: { x: Math.random() * width, y: Math.random() * height },
          vel: { x: Math.cos(a) * params.maxSpeed, y: Math.sin(a) * params.maxSpeed },
        });
      }
    } else {
      boids.length = target;
    }
  },
  (v) => v.toFixed(0),
);

(document.getElementById('reset') as HTMLButtonElement).addEventListener('click', () =>
  spawn(boids.length),
);
(document.getElementById('trails') as HTMLInputElement).addEventListener('change', (e) => {
  trails = (e.target as HTMLInputElement).checked;
});

spawn(220);
requestAnimationFrame(frame);
