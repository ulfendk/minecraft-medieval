// Structure files for the castle and the kit tower (src/castle.mjs):
// - Bedrock: a .mcstructure (little-endian NBT), placed by a world-generation feature
//   (or, for the tower, the Castle Tower Kit). Features don't place entities, so a
//   marker block under the floor calls up who lives there when the structure is first
//   near a player (scripts/castle.js).
// - Java: a structure template .nbt (gzipped big-endian NBT) with them in it, placed
//   by a jigsaw structure (or the kit).
// The NBT writer is the same as minecraft-monsters' tools/structure.mjs.
import { gzipSync } from 'node:zlib';

import { NS } from '../src/lib/constants.mjs';
import { CASTLE, castleLayout, TOWER, towerLayout } from '../src/castle.mjs';
import { LAIR, lairLayout } from '../src/lair.mjs';

const TAG = { end: 0, byte: 1, int: 3, double: 6, string: 8, list: 9, compound: 10 };
/** The block version the Bedrock palette is written for (1.21.60); newer games update it. */
const BLOCK_VERSION = 18168865;
/** Java world version (data version) of Minecraft 26.3. */
const JAVA_DATA_VERSION = 5023;

// Typed values are marked with a symbol, so a compound may have a key called "type"
// (a Java chest's block properties do).
const KIND = Symbol('nbt type');
export const byte = (value) => ({ [KIND]: TAG.byte, value });
export const double = (value) => ({ [KIND]: TAG.double, value });
export const list = (type, items) => ({ [KIND]: TAG.list, itemType: TAG[type], items });

function typeOf(value) {
  if (typeof value === 'number') return TAG.int;
  if (typeof value === 'string') return TAG.string;
  if (value[KIND] !== undefined) return value[KIND];
  return TAG.compound;
}

class Writer {
  parts = [];
  constructor(little) {
    this.little = little;
  }
  u8(n) {
    this.parts.push(Buffer.from([n & 0xff]));
  }
  i32(n) {
    const b = Buffer.alloc(4);
    this.little ? b.writeInt32LE(n) : b.writeInt32BE(n);
    this.parts.push(b);
  }
  f64(n) {
    const b = Buffer.alloc(8);
    this.little ? b.writeDoubleLE(n) : b.writeDoubleBE(n);
    this.parts.push(b);
  }
  str(s) {
    const data = Buffer.from(s, 'utf8');
    const len = Buffer.alloc(2);
    this.little ? len.writeUInt16LE(data.length) : len.writeUInt16BE(data.length);
    this.parts.push(len, data);
  }
  payload(type, value) {
    if (type === TAG.byte) this.u8(value.value);
    else if (type === TAG.int) this.i32(value);
    else if (type === TAG.double) this.f64(value.value);
    else if (type === TAG.string) this.str(value);
    else if (type === TAG.list) {
      this.u8(value.items.length ? value.itemType : TAG.end);
      this.i32(value.items.length);
      for (const item of value.items) this.payload(value.itemType, item);
    } else {
      for (const [name, v] of Object.entries(value)) {
        this.u8(typeOf(v));
        this.str(name);
        this.payload(typeOf(v), v);
      }
      this.u8(TAG.end);
    }
  }
}

/** An NBT file: an unnamed root compound. Bedrock is little-endian, Java big-endian. */
export function writeNbt(root, { little = true } = {}) {
  const w = new Writer(little);
  w.u8(TAG.compound);
  w.str('');
  w.payload(TAG.compound, root);
  return Buffer.concat(w.parts);
}

/** Reads back what writeNbt writes (for the validator). */
export function readNbt(buf, { little = true } = {}) {
  let at = 0;
  const u8 = () => buf[at++];
  const i32 = () => ((at += 4), little ? buf.readInt32LE(at - 4) : buf.readInt32BE(at - 4));
  const f64 = () => ((at += 8), little ? buf.readDoubleLE(at - 8) : buf.readDoubleBE(at - 8));
  const str = () => {
    const n = little ? buf.readUInt16LE(at) : buf.readUInt16BE(at);
    at += 2 + n;
    return buf.toString('utf8', at - n, at);
  };
  const payload = (type) => {
    if (type === TAG.byte) return u8();
    if (type === TAG.int) return i32();
    if (type === TAG.double) return f64();
    if (type === TAG.string) return str();
    if (type === TAG.list) {
      const t = u8(), n = i32();
      return Array.from({ length: n }, () => payload(t));
    }
    const out = {};
    for (let t = u8(); t !== TAG.end; t = u8()) out[str()] = payload(t);
    return out;
  };
  u8();
  str();
  return payload(TAG.compound);
}

// ---------------------------------------------------------------- blocks

const own = (id) => `${NS}:${id}`;
const chest = (facing) => ({
  bedrock: ['minecraft:chest', { 'minecraft:cardinal_direction': facing }],
  java: ['minecraft:chest', { facing, type: 'single', waterlogged: 'false' }],
});
const same = (id) => ({ bedrock: [id], java: [id] });
const ladder = (facing) => ({
  bedrock: ['minecraft:ladder', { facing_direction: { north: 2, south: 3, west: 4, east: 5 }[facing] }],
  java: ['minecraft:ladder', { facing, waterlogged: 'false' }],
});
// A plate or throne facing `front` (Java FACING); Bedrock stores the way the player
// faced when placing it, the opposite.
const OPPOSITE = { north: 'south', south: 'north', east: 'west', west: 'east' };
const facing = (id, front, extra = {}) => ({
  bedrock: [own(id), { 'minecraft:cardinal_direction': OPPOSITE[front], ...extra.bedrock }],
  java: [own(id), { facing: front, ...extra.java }],
});

/** Each kind of block in the layouts, per edition. Java properties are strings. */
const BLOCKS = {
  air: same('minecraft:air'),
  dirt: same('minecraft:dirt'),
  grass: same('minecraft:grass_block'),
  stone: same(own('castle_stone')),
  flag: same(own('castle_flagstones')),
  bricks: same('minecraft:stone_bricks'),
  mossy: same('minecraft:mossy_stone_bricks'),
  cracked: same('minecraft:cracked_stone_bricks'),
  cobble: same('minecraft:cobblestone'),
  path: same('minecraft:gravel'),
  planks: same('minecraft:spruce_planks'),
  log: { bedrock: ['minecraft:spruce_log', { pillar_axis: 'y' }], java: ['minecraft:spruce_log', { axis: 'y' }] },
  table: same('minecraft:stripped_spruce_wood'),
  fence: { bedrock: ['minecraft:spruce_fence'], java: ['minecraft:spruce_fence', { east: 'false', west: 'false', north: 'false', south: 'false', waterlogged: 'false' }] },
  slab: { bedrock: ['minecraft:spruce_slab', { 'minecraft:vertical_half': 'bottom' }], java: ['minecraft:spruce_slab', { type: 'bottom', waterlogged: 'false' }] },
  hay: { bedrock: ['minecraft:hay_block', { pillar_axis: 'y', deprecated: 0 }], java: ['minecraft:hay_block', { axis: 'y' }] },
  water: { bedrock: ['minecraft:water', { liquid_depth: 0 }], java: ['minecraft:water', { level: '0' }] },
  grass_plant: same('minecraft:short_grass'),
  gold: same('minecraft:gold_block'),
  pink: same('minecraft:pink_wool'),
  carpet: same('minecraft:red_carpet'),
  lantern: { bedrock: ['minecraft:lantern', { hanging: byte(0) }], java: ['minecraft:lantern', { hanging: 'false', waterlogged: 'false' }] },
  chest: chest('south'),
  ladder: ladder('north'),
  ladder_east: ladder('east'),
  ladder_west: ladder('west'),
  ladder_south: ladder('south'),
  throne: facing('throne', 'south'),
  shield: facing('heraldic_shield', 'south'),
  portcullis: facing('portcullis', 'south', { bedrock: { [`${NS}:open`]: byte(0) }, java: { open: 'false', powered: 'false' } }),
  // Java places the residents with the structure; Bedrock needs a marker block.
  stone_rock: same('minecraft:stone'),
  andesite: same('minecraft:andesite'),
  mossy_cobble: same('minecraft:mossy_cobblestone'),
  raw_gold: same('minecraft:raw_gold_block'),
  bone: { bedrock: ['minecraft:bone_block', { pillar_axis: 'y', deprecated: 0 }], java: ['minecraft:bone_block', { axis: 'y' }] },
  magma: same('minecraft:magma'),
  cobweb: { bedrock: ['minecraft:web'], java: ['minecraft:cobweb'] },
  castle_heart: { bedrock: [own('castle_heart')], java: [own('castle_flagstones')] },
  lair_heart: { bedrock: [own('lair_heart')], java: ['minecraft:cobblestone'] },
  tower_heart: { bedrock: [own('tower_heart')], java: [own('castle_flagstones')] },
};

/** What the castle's and the tower's chests hold (both editions' loot tables). */
export const CHEST_TABLES = {
  castle: {
    rolls: [5, 8],
    entries: [
      { item: 'iron_ingot', min: 2, max: 6, weight: 12 },
      { item: 'gold_ingot', min: 1, max: 4, weight: 8 },
      { item: 'bread', min: 2, max: 6, weight: 10 },
      { item: 'golden_apple', min: 1, max: 1, weight: 4 },
      { item: 'arrow', min: 6, max: 16, weight: 8 },
      { item: own('fire_arrow'), min: 4, max: 12, weight: 8 },
      { item: own('longsword'), min: 1, max: 1, weight: 4 },
      { item: own('lance'), min: 1, max: 1, weight: 3 },
      { item: own('longbow'), min: 1, max: 1, weight: 3 },
      { item: own('squires_mail_chestplate'), min: 1, max: 1, weight: 3 },
      { item: own('knights_plate_helmet'), min: 1, max: 1, weight: 2 },
      { item: own('warhorse_barding'), min: 1, max: 1, weight: 2 },
      { item: own('fire_pot'), min: 1, max: 3, weight: 3 },
      { item: own('royal_reward'), min: 1, max: 1, weight: 2 },
      { item: 'emerald', min: 1, max: 4, weight: 6 },
      { item: 'diamond', min: 1, max: 1, weight: 1 },
    ],
  },
  hoard: {
    rolls: [6, 9],
    entries: [
      { item: 'gold_ingot', min: 4, max: 12, weight: 14 },
      { item: 'gold_block', min: 1, max: 3, weight: 6 },
      { item: 'emerald', min: 2, max: 8, weight: 10 },
      { item: 'diamond', min: 1, max: 3, weight: 6 },
      { item: 'golden_apple', min: 1, max: 2, weight: 5 },
      { item: 'enchanted_golden_apple', min: 1, max: 1, weight: 1 },
      { item: 'golden_horse_armor', min: 1, max: 1, weight: 3 },
      { item: own('crown'), min: 1, max: 1, weight: 2 },
      { item: own('dragon_scale'), min: 1, max: 4, weight: 5 },
      { item: own('knights_sword'), min: 1, max: 1, weight: 2 },
      { item: own('knights_plate_chestplate'), min: 1, max: 1, weight: 2 },
      { item: own('royal_reward'), min: 1, max: 2, weight: 3 },
    ],
  },
  tower: {
    rolls: [3, 5],
    entries: [
      { item: 'bread', min: 2, max: 5, weight: 10 },
      { item: 'arrow', min: 6, max: 16, weight: 10 },
      { item: own('fire_arrow'), min: 4, max: 8, weight: 8 },
      { item: 'iron_ingot', min: 1, max: 3, weight: 6 },
      { item: 'torch', min: 4, max: 8, weight: 6 },
      { item: own('longbow'), min: 1, max: 1, weight: 1 },
    ],
  },
};

/**
 * The structures: their layout, chest loot, and the marker block (Bedrock) that calls
 * up the residents. The rarity and the biomes are used by tools/build.mjs and tools/java.mjs.
 */
export const STRUCTURES = {
  castle: { layout: castleLayout, spec: CASTLE, chests: { chest: 'castle' }, marker: own('castle_heart'), markerFloor: own('castle_flagstones') },
  dragon_lair: { layout: lairLayout, spec: LAIR, chests: { chest: 'hoard' }, marker: own('lair_heart'), markerFloor: 'minecraft:cobblestone' },
  castle_tower: { layout: towerLayout, spec: TOWER, chests: { chest: 'tower' }, marker: own('tower_heart'), markerFloor: own('castle_flagstones'), kitOnly: true },
};

function forEachBlock(layout, fn) {
  const [sx, sy, sz] = layout.size;
  for (let x = 0; x < sx; x++) for (let y = 0; y < sy; y++) for (let z = 0; z < sz; z++) fn(x, y, z, layout.at(x, y, z));
}

/** A structure as a Bedrock .mcstructure. */
export function mcstructure(name) {
  const { layout: make, chests } = STRUCTURES[name];
  const layout = make();
  const palette = [], seen = new Map(), indices = [], positionData = {};
  forEachBlock(layout, (x, y, z, kind) => {
    if (!kind) return indices.push(-1);
    if (!BLOCKS[kind]) throw new Error(`${name}: unknown block kind ${kind}`);
    if (!seen.has(kind)) {
      const [blockName, states = {}] = BLOCKS[kind].bedrock;
      seen.set(kind, palette.length);
      palette.push({ name: blockName, states, version: BLOCK_VERSION });
    }
    if (chests[kind]) {
      positionData[String(indices.length)] = {
        block_entity_data: {
          id: 'Chest', isMovable: byte(1), Findable: byte(0), x, y, z,
          LootTable: `loot_tables/chests/${NS}_${chests[kind]}.json`, LootTableSeed: 0, Items: list('compound', []),
        },
      };
    }
    indices.push(seen.get(kind));
  });
  return writeNbt({
    format_version: 1,
    size: list('int', layout.size),
    structure: {
      block_indices: list('list', [list('int', indices), list('int', indices.map(() => -1))]),
      entities: list('compound', []),
      palette: { default: { block_palette: list('compound', palette), block_position_data: positionData } },
    },
    structure_world_origin: list('int', [0, 0, 0]),
  });
}

/** A structure as a Java structure template, with its residents in it. */
export function javaTemplate(name) {
  const { layout: make, chests } = STRUCTURES[name];
  const layout = make();
  const palette = [], seen = new Map(), blocks = [];
  forEachBlock(layout, (x, y, z, kind) => {
    if (!kind) return;
    if (!seen.has(kind)) {
      const [id, props] = BLOCKS[kind].java;
      seen.set(kind, palette.length);
      palette.push(props ? { id, properties: props } : { id });
    }
    const block = { pos: list('int', [x, y, z]), state: seen.get(kind) };
    if (chests[kind]) block.nbt = { id: 'minecraft:chest', LootTable: `${NS}:chests/${chests[kind]}` };
    blocks.push(block);
  });
  const entities = layout.residents.map(({ type, pos }) => {
    const p = [pos[0] + 0.5, pos[1], pos[2] + 0.5];
    return {
      pos: list('double', p.map(double)),
      blockPos: list('int', p.map(Math.floor)),
      nbt: { id: own(type), PersistenceRequired: byte(1) },
    };
  });
  const root = {
    DataVersion: JAVA_DATA_VERSION,
    size: list('int', layout.size),
    palette: list('compound', palette),
    blocks: list('compound', blocks),
    entities: list('compound', entities),
  };
  return gzipSync(writeNbt(root, { little: false }));
}

export { CASTLE, LAIR, TOWER };
