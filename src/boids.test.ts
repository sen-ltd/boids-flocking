import { describe, it, expect } from 'vitest';
import {
  vec,
  add,
  sub,
  mag,
  setMag,
  limit,
  wrap,
  acceleration,
  step,
  defaultParams,
  type Boid,
  type Params,
} from './boids';

describe('vector helpers', () => {
  it('adds and subtracts', () => {
    expect(add(vec(1, 2), vec(3, 4))).toEqual(vec(4, 6));
    expect(sub(vec(5, 5), vec(1, 2))).toEqual(vec(4, 3));
  });

  it('setMag scales to the requested length', () => {
    const v = setMag(vec(3, 4), 10); // original length 5
    expect(mag(v)).toBeCloseTo(10);
    expect(v.x).toBeCloseTo(6);
    expect(v.y).toBeCloseTo(8);
  });

  it('setMag leaves the zero vector at zero', () => {
    expect(setMag(vec(0, 0), 10)).toEqual(vec(0, 0));
  });

  it('limit caps length but leaves short vectors alone', () => {
    expect(mag(limit(vec(3, 4), 2))).toBeCloseTo(2);
    expect(limit(vec(1, 0), 5)).toEqual(vec(1, 0));
  });
});

describe('wrap (toroidal world)', () => {
  it('wraps past both edges', () => {
    expect(wrap(105, 100)).toBeCloseTo(5);
    expect(wrap(-5, 100)).toBeCloseTo(95);
    expect(wrap(50, 100)).toBeCloseTo(50);
  });
});

const p: Params = { ...defaultParams };

describe('separation', () => {
  it('pushes two overlapping boids apart', () => {
    // b is to the LEFT of a and very close → a should be pushed to the right (+x)
    const a: Boid = { pos: vec(100, 100), vel: vec(0, 0) };
    const b: Boid = { pos: vec(90, 100), vel: vec(0, 0) };
    const acc = acceleration(a, [a, b], p);
    expect(acc.x).toBeGreaterThan(0);
  });

  it('is zero with no neighbours', () => {
    const a: Boid = { pos: vec(100, 100), vel: vec(1, 0) };
    const acc = acceleration(a, [a], p);
    expect(acc).toEqual(vec(0, 0));
  });
});

describe('alignment', () => {
  it('nudges a boid toward its neighbours heading', () => {
    // one boid still, neighbours (within perception, outside separation) moving +x
    const me: Boid = { pos: vec(100, 100), vel: vec(0, 0.01) };
    const n1: Boid = { pos: vec(135, 100), vel: vec(3, 0) };
    const n2: Boid = { pos: vec(100, 135), vel: vec(3, 0) };
    // isolate alignment
    const acc = acceleration(me, [me, n1, n2], { ...p, separation: 0, cohesion: 0 });
    expect(acc.x).toBeGreaterThan(0);
  });
});

describe('cohesion', () => {
  it('pulls a boid toward the neighbours centre of mass', () => {
    // neighbours are to the right & below (within perception, outside separation)
    const me: Boid = { pos: vec(100, 100), vel: vec(0, 0) };
    const n1: Boid = { pos: vec(140, 100), vel: vec(0, 0) };
    const n2: Boid = { pos: vec(100, 140), vel: vec(0, 0) };
    const acc = acceleration(me, [me, n1, n2], { ...p, separation: 0, alignment: 0 });
    expect(acc.x).toBeGreaterThan(0);
    expect(acc.y).toBeGreaterThan(0);
  });
});

describe('step', () => {
  it('keeps positions inside the world and speed under the cap', () => {
    const boids: Boid[] = Array.from({ length: 40 }, (_, i) => ({
      pos: vec((i * 37) % 300, (i * 53) % 200),
      vel: vec(Math.cos(i), Math.sin(i)),
    }));
    let world = boids;
    for (let t = 0; t < 30; t++) world = step(world, p, 300, 200);
    for (const b of world) {
      expect(b.pos.x).toBeGreaterThanOrEqual(0);
      expect(b.pos.x).toBeLessThan(300);
      expect(b.pos.y).toBeGreaterThanOrEqual(0);
      expect(b.pos.y).toBeLessThan(200);
      expect(mag(b.vel)).toBeLessThanOrEqual(p.maxSpeed + 1e-9);
    }
  });

  it('does not mutate the input array', () => {
    const boids: Boid[] = [{ pos: vec(10, 10), vel: vec(1, 1) }];
    const before = JSON.stringify(boids);
    step(boids, p, 100, 100);
    expect(JSON.stringify(boids)).toEqual(before);
  });

  it('a diffuse cloud contracts under cohesion (average neighbour distance drops)', () => {
    // deterministic ring of boids; with cohesion dominant they should bunch up
    const n = 30;
    const boids: Boid[] = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return { pos: vec(200 + Math.cos(a) * 150, 200 + Math.sin(a) * 150), vel: vec(0, 0) };
    });
    const spread = (bs: Boid[]) => {
      const cx = bs.reduce((s, b) => s + b.pos.x, 0) / bs.length;
      const cy = bs.reduce((s, b) => s + b.pos.y, 0) / bs.length;
      return bs.reduce((s, b) => s + Math.hypot(b.pos.x - cx, b.pos.y - cy), 0) / bs.length;
    };
    const cohesive: Params = { ...p, perception: 400, separation: 0, alignment: 0, cohesion: 1.2 };
    let world = boids;
    for (let t = 0; t < 60; t++) world = step(world, cohesive, 400, 400);
    expect(spread(world)).toBeLessThan(spread(boids));
  });
});
