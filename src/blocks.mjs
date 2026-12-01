// The blocks: castle stone and flagstones (the castles are built of them), the
// portcullis that raises and lowers, the King's throne and the heraldic shield that
// hangs on the castle walls.
// Textures are painted here; tools/build.mjs and tools/java.mjs turn each spec into
// the Bedrock block JSON (and geometry) and the Java blockstates and models.
import { PNG } from 'pngjs';

import { NS } from './lib/constants.mjs';
import { hex, mix, noise3, shade } from './lib/texture.mjs';

// ---------------------------------------------------------------- textures

const css = (c) => `#${c.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
const tone = (c, f) => css(shade(hex(c), f));
const grain = (x, y, seed) => noise3(x * 0.9, y * 0.9, seed * 7.3);
const mixCss = (a, b, t) => css(mix(hex(a), hex(b), Math.max(0, Math.min(1, t))));

/** A 16x16 texture from fn(x, y) -> colour (null = transparent). */
export function paint(fn) {
  const png = new PNG({ width: 16, height: 16 });
  png.data.fill(0);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const c = fn(x, y);
      if (c) png.data.set(hex(c), (y * 16 + x) * 4);
    }
  return PNG.sync.write(png);
}

const STONE = '#a8a296';
const MORTAR = '#6e6a62';

/** Weathered limestone: pale grey-buff with darker flecks. */
const stone = (x, y, seed) => {
  const n = grain(x, y, seed);
  if (n > 0.82) return tone(STONE, 0.8);
  if (n < 0.1) return tone(STONE, 1.08);
  return tone(STONE, 0.92 + n * 0.12);
};

export const TEXTURES = {
  // Big squared blocks of stone (ashlar) laid in courses, two to a row, offset.
  castle_stone: paint((x, y) => {
    const row = Math.floor(y / 8);
    const off = row % 2 ? 4 : 12;
    if (y % 8 === 7 || (x + off) % 16 === 15) return tone(MORTAR, 0.95 + grain(x, y, 2) * 0.1);
    if (y % 8 === 0 || (x + off) % 16 === 0) return tone(STONE, 1.1);
    return stone(x, y, 1 + row);
  }),
  // Worn square flagstones for floors.
  castle_flagstones: paint((x, y) => {
    if (x % 8 === 7 || y % 8 === 7) return tone(MORTAR, 0.9 + grain(x, y, 3) * 0.1);
    const tile = Math.floor(x / 8) + 2 * Math.floor(y / 8);
    return tone(['#9a968c', '#a8a296', '#8e8a80', '#a29c90'][tile], 0.92 + grain(x, y, 4 + tile) * 0.14);
  }),
  // An iron grating of bars with spikes at the bottom (cut out).
  portcullis: paint((x, y) => {
    const bar = x % 5 === 1 || x % 5 === 2;
    const rail = y % 5 === 1;
    if (bar && y === 15) return null;
    if (bar) return x % 5 === 1 ? '#5a5c62' : '#3a3c42';
    if (rail && x > 0 && x < 15) return '#4a4c52';
    return null;
  }),
  // The throne's parts (see THRONE_MODEL): dark oak in columns 0..7, red velvet in 8..11, gold in 12..15.
  throne: paint((x, y) => {
    if (x < 8) return tone('#4a2e1a', 0.88 + grain(x, y, 11) * 0.24 + (x % 4 === 3 ? -0.1 : 0));
    if (x < 12) return tone('#a01828', 0.9 + grain(x, y, 12) * 0.16);
    return tone('#e8b830', (x + y) % 3 ? 1 : 1.15);
  }),
  // The throne as a picture, for the inventory (Java) and the website.
  throne_icon: paint((x, y) => {
    if (y <= 1 && x >= 6 && x <= 9) return '#e8b830';
    if (y >= 2 && y <= 9 && x >= 4 && x <= 11) return x === 4 || x === 11 ? '#3a2414' : y >= 3 && x >= 6 && x <= 9 ? '#a01828' : '#4a2e1a';
    if (y >= 9 && y <= 11 && x >= 2 && x <= 13) return x <= 3 || x >= 12 ? (y === 9 ? '#e8b830' : '#4a2e1a') : '#c02030';
    if (y >= 12 && (x === 3 || x === 4 || x === 11 || x === 12)) return '#3a2414';
    if (y === 12 && x > 4 && x < 11) return '#4a2e1a';
    return null;
  }),
  // A heater shield: royal blue with a golden cross and a white rim (cut out).
  heraldic_shield: paint((x, y) => {
    const cx = x - 7.5;
    const halfW = y < 8 ? 6.5 : 6.5 - (y - 8) * 0.85;
    if (y < 1 || y > 15 || Math.abs(cx) > halfW) return null;
    if (y === 1 || Math.abs(cx) > halfW - 1) return '#e8e8ec';
    if (Math.abs(cx) < 1 || (y >= 5 && y <= 6)) return '#e8b830';
    return tone('#2a48a8', 0.92 + grain(x, y, 13) * 0.16);
  }),
};

// ---------------------------------------------------------------- the blocks

/**
 * kind: cube (full block), portcullis (an iron grating that raises into the block above
 * and lowers again), throne (a model that faces you) and wall (a plate against a wall,
 * on one of four sides).
 * sound: Bedrock block sound; javaSound: the Java SoundType; color: map colour.
 */
export const blocks = [
  { id: 'castle_stone', name: 'Castle Stone', kind: 'cube', tex: 'castle_stone', sound: 'stone', javaSound: 'STONE', color: '#a8a296', hardness: 2.0 },
  { id: 'castle_flagstones', name: 'Castle Flagstones', kind: 'cube', tex: 'castle_flagstones', sound: 'stone', javaSound: 'STONE', color: '#9a968c', hardness: 2.0 },
  { id: 'portcullis', name: 'Portcullis', kind: 'portcullis', tex: 'portcullis', sound: 'metal', javaSound: 'IRON', color: '#4a4c52', hardness: 5.0 },
  { id: 'throne', name: 'Throne', kind: 'throne', tex: 'throne', icon: 'throne_icon', sound: 'wood', javaSound: 'WOOD', color: '#a01828', hardness: 2.0 },
  { id: 'heraldic_shield', name: 'Heraldic Shield', kind: 'wall', tex: 'heraldic_shield', box: [1, 0, 15, 15, 16, 16], sound: 'wood', javaSound: 'WOOD', color: '#2a48a8', hardness: 0.5 },
];

/**
 * The throne, facing north (its back against the south): a seat with a red cushion,
 * arms with golden knobs and a tall back with a golden crest. Cubes as [from, to, uv
 * rectangle] in pixels of the 16x16 texture.
 */
const WOOD = [0, 0, 8, 16], VELVET = [8, 0, 12, 16], GILT = [12, 0, 16, 16];
export const THRONE_MODEL = [
  [[2, 0, 2], [14, 7, 14], WOOD],
  [[3, 7, 3], [13, 8, 12], VELVET],
  [[1, 7, 3], [3, 12, 13], WOOD],
  [[13, 7, 3], [15, 12, 13], WOOD],
  [[1, 12, 3], [3, 13, 5], GILT],
  [[13, 12, 3], [15, 13, 5], GILT],
  [[2, 7, 12], [14, 26, 14], WOOD],
  [[4, 9, 11.5], [12, 24, 12], VELVET],
  [[6, 26, 12], [10, 29, 14], GILT],
  [[2, 26, 12], [4, 27, 14], GILT],
  [[12, 26, 12], [14, 27, 14], GILT],
];

/** The portcullis is a grating across the middle of its block (z 7..9 facing north). */
export const PORTCULLIS_BOX = [0, 0, 7, 16, 16, 9];
/** How far it rises (pixels) when open: almost all the way into the block above. */
export const PORTCULLIS_LIFT = 14;

export const blockById = Object.fromEntries(blocks.map((b) => [b.id, b]));

/** Blocks fixed to the side of another block (kind `wall`) are a plate `box` in pixels against the wall at z 15..16 (south). */
export const isPlate = (b) => b.kind === 'wall';
export const isFacing = (b) => b.kind === 'wall' || b.kind === 'throne' || b.kind === 'portcullis';

/** Which way a block faces -> its turn about y (Bedrock, degrees). */
export const DOOR_WALLS = { south: 0, east: 90, north: 180, west: 270 };

// ---------------------------------------------------------------- Bedrock

const tex = (name, render_method = 'opaque') => ({ texture: `${NS}_${name}`, render_method });
const turn = (b) => Object.entries(DOOR_WALLS).map(([wall, deg]) => ({ wall, deg }));

export function bedrockBlock(b) {
  const description = { identifier: `${NS}:${b.id}`, menu_category: { category: 'construction' } };
  const components = {
    'minecraft:destructible_by_mining': { seconds_to_destroy: b.hardness },
    'minecraft:destructible_by_explosion': { explosion_resistance: b.kind === 'cube' ? 6 : 3 },
    'minecraft:map_color': b.color,
    'minecraft:display_name': `tile.${NS}:${b.id}.name`,
  };
  const out = { format_version: '1.21.90', 'minecraft:block': { description, components } };
  if (b.kind === 'cube') {
    components['minecraft:geometry'] = 'minecraft:geometry.full_block';
    components['minecraft:material_instances'] = { '*': tex(b.tex) };
    return out;
  }
  description.traits = { 'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'] } };
  components['minecraft:geometry'] = `geometry.${NS}.${b.id}`;
  components['minecraft:material_instances'] = { '*': { ...tex(b.tex, 'alpha_test'), ambient_occlusion: false } };
  components['minecraft:light_dampening'] = 0;
  if (b.kind === 'wall') {
    const [x0, y0, z0, x1, y1, z1] = b.box;
    components['minecraft:collision_box'] = false;
    components['minecraft:selection_box'] = { origin: [x0 - 8, y0, z0 - 8], size: [x1 - x0, y1 - y0, z1 - z0] };
    out['minecraft:block'].permutations = turn(b).map(({ wall, deg }) => ({
      condition: `q.block_state('minecraft:cardinal_direction') == '${wall}'`,
      components: { 'minecraft:transformation': { rotation: [0, deg, 0] } },
    }));
  } else if (b.kind === 'throne') {
    components['minecraft:collision_box'] = { origin: [-7, 0, -7], size: [14, 16, 14] };
    components['minecraft:selection_box'] = { origin: [-7, 0, -7], size: [14, 16, 14] };
    out['minecraft:block'].permutations = turn(b).map(({ wall, deg }) => ({
      condition: `q.block_state('minecraft:cardinal_direction') == '${wall}'`,
      components: { 'minecraft:transformation': { rotation: [0, deg, 0] } },
    }));
  } else if (b.kind === 'portcullis') {
    // Use it (or, on Java, power it) to raise it and every portcullis block joined to it
    // (scripts/castle.js); raised, it hangs up in the gate's arch and you walk under it.
    description.states = { [`${NS}:open`]: [false, true] };
    components[`${NS}:portcullis`] = {};
    const [x0, y0, z0, x1, y1, z1] = PORTCULLIS_BOX;
    const closed = { origin: [x0 - 8, y0, z0 - 8], size: [x1 - x0, y1 - y0, z1 - z0] };
    components['minecraft:collision_box'] = closed;
    components['minecraft:selection_box'] = closed;
    const permutations = [];
    for (const { wall, deg } of turn(b)) {
      for (const open of [false, true]) {
        permutations.push({
          condition: `q.block_state('minecraft:cardinal_direction') == '${wall}' && q.block_state('${NS}:open') == ${open}`,
          components: {
            'minecraft:transformation': { rotation: [0, deg % 180, 0], translation: [0, open ? PORTCULLIS_LIFT / 16 : 0, 0] },
            ...(open ? { 'minecraft:collision_box': false, 'minecraft:selection_box': { origin: [-8, 0, -1], size: [16, 2, 2] } } : {}),
          },
        });
      }
    }
    out['minecraft:block'].permutations = permutations;
  }
  return out;
}

const geometry = (id, cubes) => ({
  format_version: '1.12.0',
  'minecraft:geometry': [{
    description: { identifier: `geometry.${NS}.${id}`, texture_width: 16, texture_height: 16 },
    bones: [{ name: 'block', pivot: [0, 0, 0], cubes }],
  }],
});

/** Cubes as [from, to, uv] (Java style, pixels in the block) -> Bedrock cubes. */
const modelCubes = (cubes) => cubes.map(([from, to, [u0, v0, u1, v1]]) => {
  const face = { uv: [u0, v0], uv_size: [u1 - u0, v1 - v0] };
  // Java's north is Bedrock's -z: the same numbers, moved to the block's centre.
  return { origin: [from[0] - 8, from[1], from[2] - 8], size: [0, 1, 2].map((k) => to[k] - from[k]), uv: Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map((f) => [f, face])) };
});

/** Block geometries the blocks need (resource pack models/blocks). */
export function bedrockGeometries() {
  const plate = (b) => {
    const [x0, y0, z0, x1, y1, z1] = b.box;
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    const front = { uv: [x0, 16 - y1], uv_size: [w, h] };
    return geometry(b.id, [{
      origin: [x0 - 8, y0, z0 - 8], size: [w, h, d],
      uv: {
        north: front, south: front,
        east: { uv: [x0, 16 - y1], uv_size: [d, h] }, west: { uv: [x1 - d, 16 - y1], uv_size: [d, h] },
        up: { uv: [x0, 16 - y1], uv_size: [w, d] }, down: { uv: [x0, 16 - y0 - d], uv_size: [w, d] },
      },
    }]);
  };
  const [px0, py0, pz0, px1, py1, pz1] = PORTCULLIS_BOX;
  return {
    [`${NS}.throne`]: geometry('throne', modelCubes(THRONE_MODEL)),
    [`${NS}.portcullis`]: geometry('portcullis', modelCubes([[[px0, py0, pz0], [px1, py1, pz1], [0, 0, 16, 16]]]).map((c) => ({
      ...c, uv: { ...c.uv, east: { uv: [0, 0], uv_size: [2, 16] }, west: { uv: [0, 0], uv_size: [2, 16] }, up: { uv: [0, 0], uv_size: [16, 2] }, down: { uv: [0, 0], uv_size: [16, 2] } },
    }))),
    ...Object.fromEntries(blocks.filter(isPlate).map((b) => [`${NS}.${b.id}`, plate(b)])),
  };
}

// ---------------------------------------------------------------- Java

const jtex = (name) => `${NS}:block/${name}`;
const FACES = ['north', 'south', 'east', 'west', 'up', 'down'];
const facingVariants = (model, extra = '') => Object.fromEntries(['north', 'east', 'south', 'west'].map((f, k) => [`facing=${f}${extra}`, { model, ...(k ? { y: k * 90 } : {}) }]));

/** Java blockstates and block models for a block. */
export function javaBlockFiles(b) {
  const model = `${NS}:block/${b.id}`;
  const models = {};
  let states;
  if (b.kind === 'cube') {
    models[b.id] = { parent: 'minecraft:block/cube_all', textures: { all: jtex(b.tex) } };
  } else if (b.kind === 'throne') {
    models[b.id] = {
      parent: 'minecraft:block/block',
      textures: { t: jtex(b.tex), particle: jtex(b.tex) },
      elements: THRONE_MODEL.map(([from, to, uv]) => ({ from, to, faces: Object.fromEntries(FACES.map((f) => [f, { uv, texture: '#t' }])) })),
    };
    states = { variants: facingVariants(model) };
  } else if (b.kind === 'portcullis') {
    const [x0, y0, z0, x1, y1, z1] = PORTCULLIS_BOX;
    const grate = (lift) => ({
      parent: 'minecraft:block/block',
      textures: { bars: jtex(b.tex), particle: jtex(b.tex) },
      elements: [{
        from: [x0, y0 + lift, z0], to: [x1, y1 + lift, z1],
        faces: {
          north: { uv: [0, 0, 16, 16], texture: '#bars' }, south: { uv: [0, 0, 16, 16], texture: '#bars' },
          east: { uv: [0, 0, 2, 16], texture: '#bars' }, west: { uv: [0, 0, 2, 16], texture: '#bars' },
          up: { uv: [0, 0, 16, 2], texture: '#bars' }, down: { uv: [0, 0, 16, 2], texture: '#bars' },
        },
      }],
    });
    models[b.id] = grate(0);
    models[`${b.id}_open`] = grate(PORTCULLIS_LIFT);
    states = {
      variants: Object.fromEntries(['north', 'east', 'south', 'west'].flatMap((f, k) => [false, true].map((open) => [
        `facing=${f},open=${open}`, { model: open ? `${model}_open` : model, ...(k % 2 ? { y: 90 } : {}) },
      ]))),
    };
  } else if (isPlate(b)) {
    // Facing north (the plate's front), fixed to the wall to its south.
    const [x0, y0, z0, x1, y1, z1] = b.box;
    const front = [x0, 16 - y1, x1, 16 - y0];
    models[b.id] = {
      parent: 'minecraft:block/block',
      textures: { door: jtex(b.tex), particle: jtex(b.tex) },
      elements: [{
        from: [x0, y0, z0], to: [x1, y1, z1],
        faces: {
          north: { uv: front, texture: '#door' },
          south: { uv: front, texture: '#door' },
          east: { uv: [x0, 16 - y1, x0 + z1 - z0, 16 - y0], texture: '#door' },
          west: { uv: [x1 - (z1 - z0), 16 - y1, x1, 16 - y0], texture: '#door' },
          up: { uv: [x0, 16 - y1, x1, 16 - y1 + z1 - z0], texture: '#door' },
          down: { uv: [x0, 16 - y0 - (z1 - z0), x1, 16 - y0], texture: '#door' },
        },
      }],
    };
    states = { variants: facingVariants(model) };
  }
  return { models, states: states ?? { variants: { '': { model } } } };
}
