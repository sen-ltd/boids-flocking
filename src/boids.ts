// The flocking model. Craig Reynolds' "boids": each agent follows three local
// steering rules against only its nearby neighbours, yet a coordinated flock
// emerges globally. This module is pure and framework-free so the steering math
// can be unit-tested without a canvas.

export interface Vec {
  x: number;
  y: number;
}

export const vec = (x: number, y: number): Vec => ({ x, y });
export const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a: Vec, s: number): Vec => ({ x: a.x * s, y: a.y * s });
export const mag = (a: Vec): number => Math.hypot(a.x, a.y);

/** Scale a vector to length `len` (no-op on the zero vector). */
export function setMag(a: Vec, len: number): Vec {
  const m = mag(a);
  return m === 0 ? { x: 0, y: 0 } : scale(a, len / m);
}

/** Clamp a vector's length to at most `max`. */
export function limit(a: Vec, max: number): Vec {
  const m = mag(a);
  return m > max ? scale(a, max / m) : a;
}

export interface Boid {
  pos: Vec;
  vel: Vec;
}

export interface Params {
  /** Neighbour radius for alignment & cohesion. */
  perception: number;
  /** Personal-space radius for separation. */
  separationDist: number;
  separation: number;
  alignment: number;
  cohesion: number;
  maxSpeed: number;
  maxForce: number;
}

export const defaultParams: Params = {
  perception: 50,
  separationDist: 24,
  separation: 1.6,
  alignment: 1.0,
  cohesion: 0.9,
  maxSpeed: 3.2,
  maxForce: 0.08,
};

/** A Reynolds steering force: desired velocity (at max speed) minus current. */
function steer(desired: Vec, vel: Vec, p: Params): Vec {
  if (mag(desired) === 0) return { x: 0, y: 0 };
  return limit(sub(setMag(desired, p.maxSpeed), vel), p.maxForce);
}

/**
 * The acceleration on `boid` from its neighbours, as the weighted sum of the
 * three rules:
 *   - separation: steer away from neighbours that are too close
 *   - alignment:  steer toward the average heading of nearby boids
 *   - cohesion:   steer toward the average position of nearby boids
 */
export function acceleration(boid: Boid, others: Boid[], p: Params): Vec {
  let sepSum = vec(0, 0);
  let aliSum = vec(0, 0);
  let cohSum = vec(0, 0);
  let sepN = 0;
  let neighbourN = 0;

  for (const other of others) {
    if (other === boid) continue;
    const offset = sub(boid.pos, other.pos);
    const d = mag(offset);
    if (d > 0 && d < p.separationDist) {
      // weight by inverse distance so the closest neighbours push hardest
      sepSum = add(sepSum, scale(setMag(offset, 1), 1 / d));
      sepN++;
    }
    if (d > 0 && d < p.perception) {
      aliSum = add(aliSum, other.vel);
      cohSum = add(cohSum, other.pos);
      neighbourN++;
    }
  }

  let acc = vec(0, 0);
  if (sepN > 0) {
    acc = add(acc, scale(steer(scale(sepSum, 1 / sepN), boid.vel, p), p.separation));
  }
  if (neighbourN > 0) {
    acc = add(acc, scale(steer(scale(aliSum, 1 / neighbourN), boid.vel, p), p.alignment));
    const toCenter = sub(scale(cohSum, 1 / neighbourN), boid.pos);
    acc = add(acc, scale(steer(toCenter, boid.vel, p), p.cohesion));
  }
  return acc;
}

/** Wrap a coordinate into [0, size) so the flock lives on a torus. */
export function wrap(value: number, size: number): number {
  return ((value % size) + size) % size;
}

/**
 * Advance the whole flock one tick. Returns a new array (the input is read-only)
 * so a caller can diff or test frame-to-frame. Positions wrap around the
 * width×height torus.
 */
export function step(boids: Boid[], p: Params, width: number, height: number): Boid[] {
  return boids.map((b) => {
    const vel = limit(add(b.vel, acceleration(b, boids, p)), p.maxSpeed);
    const pos = { x: wrap(b.pos.x + vel.x, width), y: wrap(b.pos.y + vel.y, height) };
    return { pos, vel };
  });
}
