// The siege engines and what they throw:
//  - the trebuchet: a tall timber frame with a long throwing arm, a counterweight box
//    on its short end and a sling on its long end. Load it with cobblestone, look at
//    what you want to hit and use it: the arm swings over and a boulder flies.
//  - the catapult (a mangonel): a wheeled frame with a spoon-shaped arm that slams
//    against a padded crossbar. Faster to reload, shorter range, and it also throws
//    fire pots that burst into flames.
// Both editions aim the same way (siegeShot below): the shot arcs at the engine's angle
// with the speed that lands it on the block the player looks at.
import { mottle, region, stripes } from './lib/texture.mjs';

const r = (n) => Math.round(n * 100) / 100;

const TIMBER = { base: '#7a5634', layers: [stripes('#5e4024', { axis: 1, period: 3, width: 0.22, warp: 0.6 })] };
const BEAM = { base: '#6a4a2c', layers: [stripes('#4e341c', { axis: 2, period: 3, width: 0.22, warp: 0.6 })] };
const IRON = { base: '#4a4c52', layers: [mottle(0.1)] };
const ROPE = { base: '#c8a878', layers: [stripes('#a8885a', { axis: 0, period: 2, width: 0.4, warp: 0 })] };
const STONE = { base: '#8a8a8a', layers: [mottle(0.2, { scale: 2 }), mottle(0.1, { scale: 6, seed: 9 })] };

/** Keyframes from [time, value] pairs. */
const keys = (...pairs) => Object.fromEntries(pairs.map(([t, v]) => [r(t).toFixed(2), v]));

// ---------------------------------------------------------------- trebuchet

/** The trebuchet faces -z (it throws forward). Its axle is 40 pixels up. */
const AXLE = 40;

function trebuchetModel() {
  const frame = [];
  for (const x of [7, -9]) {
    frame.push(
      // The base beams and the two raking legs of each A-frame up to the axle.
      { origin: [x, 0, -22], size: [2, 3, 44], mat: 'beam' },
      { origin: [x, 3, -3], size: [2, AXLE - 3, 6], mat: 'timber' },
      { origin: [x, 3, -16], size: [2, 2, 14], mat: 'beam' },
      { origin: [x, 3, 2], size: [2, 2, 14], mat: 'beam' },
      { origin: [x, 3, -15], size: [2, 22, 2], mat: 'timber' },
      { origin: [x, 3, 13], size: [2, 22, 2], mat: 'timber' },
      { origin: [x, 23, -15], size: [2, 2, 30], mat: 'beam' },
    );
  }
  frame.push(
    // Cross beams joining the frames, and the axle bearings.
    { origin: [-7, 0, -20], size: [14, 3, 2], mat: 'beam' },
    { origin: [-7, 0, 18], size: [14, 3, 2], mat: 'beam' },
    { origin: [-7, 23, -15], size: [14, 2, 2], mat: 'beam' },
    { origin: [-7, 23, 13], size: [14, 2, 2], mat: 'beam' },
    { origin: [-10, AXLE - 2, -2], size: [20, 3, 3], mat: 'iron' },
    // A winch at the back to haul the arm down.
    { origin: [-7, 6, 15], size: [14, 3, 3], mat: 'iron' },
    { origin: [-8, 5, 14], size: [1, 5, 5], mat: 'timber' },
    { origin: [7, 5, 14], size: [1, 5, 5], mat: 'timber' },
  );
  // The arm: 44 pixels behind the axle (the throwing end, with the sling) and 12 in
  // front (the counterweight box hanging from it). Cocked, the long end is down at the back.
  const arm = [
    { origin: [-1.5, AXLE - 1.5, -12], size: [3, 3, 56], mat: 'timber' },
    { origin: [-6, AXLE - 12, -16], size: [12, 9, 9], mat: 'weight' },
    { origin: [-1, AXLE - 4, -13], size: [2, 3, 2], mat: 'rope' },
    { origin: [-0.5, AXLE - 1, 44], size: [1, 1, 6], mat: 'rope' },
  ];
  const load = [{ origin: [-3, AXLE - 4, 47], size: [6, 6, 6], mat: 'stone' }];
  return {
    bones: [
      { name: 'root', pivot: [0, 0, 0] },
      { name: 'frame', parent: 'root', pivot: [0, 0, 0], cubes: frame },
      { name: 'arm', parent: 'frame', pivot: [0, AXLE, 0], rotation: [-35, 0, 0], cubes: arm },
      // The boulder in the sling: shown while the trebuchet is loaded.
      { name: 'load', parent: 'arm', pivot: [0, AXLE, 47], cubes: load },
    ],
  };
}

const machineMaterials = {
  timber: TIMBER,
  beam: BEAM,
  iron: IRON,
  rope: ROPE,
  stone: STONE,
  weight: { base: '#6a4a2c', layers: [region('#3a3c42', ({ j, i, fw, fh }) => j === 0 || j === fh - 1 || i === 0 || i === fw - 1)] },
};

export const trebuchet = {
  id: 'trebuchet',
  name: 'Trebuchet',
  item: 'trebuchet',
  size: [2.2, 3.0],
  health: 60,
  // What it throws (ammunition item -> missile), how far (blocks), at what angle, how
  // often (seconds to reload) and where the shot starts (blocks above its feet).
  ammo: { cobblestone: 'boulder' },
  range: [10, 96],
  angle: 45,
  reload: 3,
  launch: 4,
  model: trebuchetModel(),
  materials: machineMaterials,
  anims: {
    // The counterweight drops, the arm swings up and over, and it is hauled down again.
    fire: {
      animation_length: 3,
      bones: {
        arm: { rotation: keys([0, [0, 0, 0]], [0.45, [150, 0, 0]], [0.6, [140, 0, 0]], [1.0, [148, 0, 0]], [2.6, [0, 0, 0]], [3, [0, 0, 0]]) },
        frame: { position: keys([0, [0, 0, 0]], [0.45, [0, 0, -0.5]], [0.7, [0, 0, 0.3]], [1.0, [0, 0, 0]]) },
      },
    },
    idle: { loop: true, animation_length: 4, bones: { arm: { rotation: keys([0, [0, 0, 0]], [2, [0.6, 0, 0]], [4, [0, 0, 0]]) } } },
  },
};

// ---------------------------------------------------------------- catapult

const PIVOT_Y = 12;

function catapultModel() {
  const base = [];
  for (const x of [6, -8]) {
    base.push(
      { origin: [x, 5, -16], size: [2, 3, 32], mat: 'beam' },
      // The uprights of the crossbar the arm slams against.
      { origin: [x, 8, 3], size: [2, 16, 2], mat: 'timber' },
      { origin: [x, 8, -9], size: [2, 2, 12], mat: 'beam' },
    );
  }
  base.push(
    { origin: [-6, 5, -16], size: [12, 2, 2], mat: 'beam' },
    { origin: [-6, 5, 14], size: [12, 2, 2], mat: 'beam' },
    { origin: [-7, 22, 3], size: [14, 3, 2], mat: 'beam' },
    // The padded bar the arm hits.
    { origin: [-5, 22, 5], size: [10, 3, 1], mat: 'pad' },
    // The torsion bundle of twisted rope round the pivot.
    { origin: [-6, PIVOT_Y - 2, 6], size: [12, 4, 4], mat: 'rope' },
  );
  const wheels = [];
  for (const x of [8, -10]) for (const z of [-14, 10]) wheels.push({ origin: [x, 0, z], size: [2, 9, 6], mat: 'wheel' });
  // The arm lies back along the frame, its spoon at the rear; firing swings it up and forward.
  const arm = [
    { origin: [-1.5, PIVOT_Y - 1, 8], size: [3, 3, 22], mat: 'timber' },
    { origin: [-3.5, PIVOT_Y - 1, 27], size: [7, 2, 7], mat: 'iron' },
    { origin: [-3.5, PIVOT_Y + 1, 27], size: [1, 2, 7], mat: 'iron' },
    { origin: [2.5, PIVOT_Y + 1, 27], size: [1, 2, 7], mat: 'iron' },
    { origin: [-3.5, PIVOT_Y + 1, 33], size: [7, 2, 1], mat: 'iron' },
  ];
  const load = [{ origin: [-2.5, PIVOT_Y + 1, 28], size: [5, 5, 5], mat: 'stone' }];
  return {
    bones: [
      { name: 'root', pivot: [0, 0, 0] },
      { name: 'frame', parent: 'root', pivot: [0, 0, 0], cubes: [...base, ...wheels] },
      { name: 'arm', parent: 'frame', pivot: [0, PIVOT_Y, 8], cubes: arm },
      { name: 'load', parent: 'arm', pivot: [0, PIVOT_Y, 30], cubes: load },
    ],
  };
}

export const catapult = {
  id: 'catapult',
  name: 'Catapult',
  item: 'catapult',
  size: [1.6, 1.6],
  health: 40,
  ammo: { cobblestone: 'boulder', 'medieval:fire_pot': 'fire_pot' },
  range: [8, 56],
  angle: 40,
  reload: 1.5,
  launch: 2,
  model: catapultModel(),
  materials: { ...machineMaterials, pad: { base: '#8a5a3a', layers: [mottle(0.15, { scale: 2 })] }, wheel: { base: '#5a3a20', layers: [region('#3a3c42', ({ j, fh, i, fw }) => j === 0 || j === fh - 1 || i === 0 || i === fw - 1)] } },
  anims: {
    fire: {
      animation_length: 1.5,
      bones: {
        arm: { rotation: keys([0, [0, 0, 0]], [0.18, [96, 0, 0]], [0.28, [88, 0, 0]], [0.5, [92, 0, 0]], [1.3, [0, 0, 0]], [1.5, [0, 0, 0]]) },
        frame: { rotation: keys([0, [0, 0, 0]], [0.2, [-3, 0, 0]], [0.4, [1, 0, 0]], [0.6, [0, 0, 0]]) },
      },
    },
    idle: { loop: true, animation_length: 4, bones: { arm: { rotation: keys([0, [0, 0, 0]], [2, [0.5, 0, 0]], [4, [0, 0, 0]]) } } },
  },
};

export const ENGINES = [trebuchet, catapult];

// ---------------------------------------------------------------- missiles

/**
 * What the engines throw. `damage` on a direct hit; `splash` damage within `radius`
 * blocks; `crater` is the radius of blocks knocked out (if the mobGriefing rule allows);
 * `fire` the radius set alight.
 */
export const MISSILES = {
  boulder: {
    id: 'boulder',
    size: [0.6, 0.6],
    damage: 18, splash: 8, radius: 3, crater: 2.2, fire: 0,
    model: {
      bones: [{
        name: 'root', pivot: [0, 4, 0],
        cubes: [
          { origin: [-4, 0, -4], size: [8, 8, 8], mat: 'stone' },
          { origin: [-3, -1, -3], size: [6, 10, 6], mat: 'stone' },
          { origin: [-5, 1, -3], size: [10, 6, 6], mat: 'stone' },
          { origin: [-3, 1, -5], size: [6, 6, 10], mat: 'stone' },
        ],
      }],
    },
    materials: { stone: STONE },
  },
  fire_pot: {
    id: 'fire_pot',
    size: [0.4, 0.4],
    damage: 6, splash: 3, radius: 3, crater: 0, fire: 2.5,
    model: {
      bones: [{
        name: 'root', pivot: [0, 3, 0],
        cubes: [
          { origin: [-3, 0, -3], size: [6, 5, 6], mat: 'clay' },
          { origin: [-2, 5, -2], size: [4, 1, 4], mat: 'clay' },
          { origin: [-1.5, 6, -1.5], size: [3, 2, 3], mat: 'flame' },
        ],
      }],
    },
    materials: {
      clay: { base: '#b0603a', layers: [mottle(0.12), region('#6a3a20', ({ p }) => Math.abs(p[1] - 3) < 0.6)] },
      flame: { base: '#ffb02a', glow: true, shading: 0, layers: [region('#ff5a1a', ({ j }) => j > 0)] },
    },
  },
};

/** Spin while flying. */
const spin = { fly: { loop: true, animation_length: 1, bones: { root: { rotation: keys([0, [0, 0, 0]], [0.5, [180, 90, 0]], [1, [360, 180, 0]]) } } } };
for (const m of Object.values(MISSILES)) m.anims = spin;

/** Gravity and air drag of the missiles, per tick (both editions use these). */
export const FLIGHT = { gravity: 0.05, drag: 0.99 };

/**
 * The speed (blocks per tick) to launch a missile at `angle` degrees so it comes down
 * `distance` blocks away and `rise` blocks higher (negative: lower), with FLIGHT's
 * gravity and drag. Found by bisection on a simulated flight. Both editions use the
 * same numbers: scripts/siege.js and SiegeEngine.java port this function.
 */
export function siegeShot(distance, rise, angle) {
  const a = (angle * Math.PI) / 180;
  const reach = (v) => {
    let x = 0, y = 0, vx = v * Math.cos(a), vy = v * Math.sin(a);
    // Each tick: gravity, then drag, then move (as Java's ThrowableProjectile, and scripts/siege.js).
    for (let t = 0; t < 600; t++) {
      vy = (vy - FLIGHT.gravity) * FLIGHT.drag;
      vx *= FLIGHT.drag;
      x += vx;
      y += vy;
      if (vy < 0 && y <= rise) return x;
    }
    return x;
  };
  let lo = 0.1, hi = 6;
  for (let k = 0; k < 40; k++) {
    const mid = (lo + hi) / 2;
    if (reach(mid) < distance) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * The fire arrow in flight (Bedrock; Java draws it as an arrow that is on fire): a shaft
 * along z with a steel head at -z, white fletching and a flame of burning pitch behind the head.
 */
export const fireArrow = {
  id: 'fire_arrow',
  model: {
    bones: [{
      name: 'root', pivot: [0, 0, 0],
      cubes: [
        { origin: [-0.5, -0.5, -8], size: [1, 1, 15], mat: 'shaft' },
        { origin: [-1, -1, -10], size: [2, 2, 2], mat: 'head' },
        { origin: [-1.5, -1.5, -7], size: [3, 3, 3], mat: 'flame' },
        { origin: [0, -2, 4], size: [0, 4, 4], mat: 'fletch' },
        { origin: [-2, 0, 4], size: [4, 0, 4], mat: 'fletch' },
      ],
    }],
  },
  materials: {
    shaft: { base: '#8a6a40', layers: [mottle(0.1)] },
    head: '#5a5a62',
    fletch: '#e8e0d0',
    flame: { base: '#ffb02a', glow: true, shading: 0, layers: [region('#ff5a1a', ({ j }) => j > 1)] },
  },
  // Pointed along its flight (Bedrock: the projectile's pitch).
  anims: { fly: { loop: true, bones: { root: { rotation: ['-query.target_x_rotation', 0, 0] } } } },
};
