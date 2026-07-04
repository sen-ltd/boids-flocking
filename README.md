# boids-flocking

An interactive **murmuration** — a whole flock emerging from three simple local
rules, live on an HTML canvas. **TypeScript**, no runtime dependencies. Drag on
the canvas to scatter the flock; tune the rules and watch the behaviour change.

![Boids flocking](assets/screenshot.png)

**Live demo:** https://sen.ltd/portfolio/boids-flocking/

## Run

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests for the steering math (vitest)
npm run build    # production build to dist/
```

## The idea: emergence from three local rules

Craig Reynolds' 1986 "boids" showed that flocking needs no leader and no global
plan. Each agent looks only at its nearby neighbours and applies three steering
rules; the coordinated flock is an **emergent** result, not a programmed one:

- **Separation** — steer away from neighbours that are too close.
- **Alignment** — steer toward the average heading of nearby boids.
- **Cohesion** — steer toward the average position of nearby boids.

Each rule produces a *steering force* in the Reynolds sense — the desired
velocity (at top speed) minus the current one, clamped to a maximum force:

```ts
function steer(desired: Vec, vel: Vec, p: Params): Vec {
  if (mag(desired) === 0) return { x: 0, y: 0 };
  return limit(sub(setMag(desired, p.maxSpeed), vel), p.maxForce);
}
```

The three forces are computed against neighbours found by distance and summed
with the weights you set on the sliders. See `acceleration()` in
[`src/boids.ts`](src/boids.ts).

## The engine is pure and tested

All the vector and steering math lives in `src/boids.ts` with no reference to the
DOM, so it's unit-tested directly (12 vitest cases). The tests pin the direction
of each rule (two close boids push apart; a boid turns toward its neighbours'
heading; a diffuse ring contracts under cohesion), that `step` keeps every boid
inside the toroidal world and under the speed cap, and that it never mutates its
input:

```ts
it('a diffuse cloud contracts under cohesion', () => {
  // ...60 ticks of cohesion-only steering...
  expect(spread(world)).toBeLessThan(spread(boids));
});
```

The canvas front-end in `src/main.ts` owns only the animation loop, rendering
(each boid a triangle coloured by heading, with motion trails), the control
panel, and pointer-to-scatter interaction.

```
src/boids.ts      — pure model: vectors, the three rules, toroidal step()
src/boids.test.ts — 12 vitest cases for the steering math
src/main.ts       — canvas render loop, controls, pointer interaction
```

## License

MIT

<!-- sen-publish:links -->
## Links

- 🌐 Demo: https://sen.ltd/portfolio/boids-flocking/
- 📝 記事: https://qiita.com/sen-ltd/items/31b30a735ea572e3dda7
- 📝 dev.to: https://dev.to/sendotltd/building-a-boids-flocking-simulation-in-typescript-a-murmuration-from-three-local-rules-with-a-3363
<!-- /sen-publish:links -->
