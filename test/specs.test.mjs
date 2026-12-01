// Checks on the shared specs (node --test): every item and block can be crafted or is found
// somewhere, every recipe ingredient exists, loot points at real items, the castle and tower
// layouts only use known blocks and read back, the siege numbers make sense, and the names
// exist in every language.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';

import { CREATURES } from '../src/creatures/index.mjs';
import { items, itemById, REWARD_LOOT, recipes, SWORDS } from '../src/items.mjs';
import { blockById, blocks, PORTCULLIS_BOX, THRONE_MODEL } from '../src/blocks.mjs';
import { CASTLE, castleLayout, towerLayout } from '../src/castle.mjs';
import { LAIR, lairLayout } from '../src/lair.mjs';
import { ENGINES, FLIGHT, MISSILES, siegeShot } from '../src/machines.mjs';
import { blockName, itemName, LOCALES, NAMES } from '../src/i18n.mjs';
import { NS } from '../src/lib/constants.mjs';
import { CHEST_TABLES, javaTemplate, mcstructure, readNbt } from '../tools/structure.mjs';

const own = (id) => id.startsWith(`${NS}:`) && id.slice(NS.length + 1);
const exists = (id) => !!(itemById[id] || blockById[id]);
const results = new Set(recipes.map((r) => own(Object.values(r)[0].result.item)).filter(Boolean));
const found = new Set([
  ...CREATURES.flatMap((c) => [...c.loot.map((l) => own(l.item)), c.gift && own(c.gift.gives)]),
  ...REWARD_LOOT.map((l) => own(l.item)),
  ...Object.values(CHEST_TABLES).flatMap((t) => t.entries.map((l) => own(l.item))),
].filter(Boolean));

test('every item and block can be crafted or is found somewhere', () => {
  for (const i of items) assert.ok(results.has(i.id) || found.has(i.id), `${i.id} cannot be obtained`);
  for (const b of blocks) assert.ok(results.has(b.id) || found.has(b.id), `${b.id} cannot be obtained`);
});

test('recipes, loot, rewards and chests refer to real items of ours', () => {
  for (const r of recipes) {
    const body = Object.values(r)[0];
    const refs = [...Object.values(body.key ?? {}), ...(body.ingredients ?? [])].map((k) => k.item);
    for (const ref of refs) if (own(ref)) assert.ok(exists(own(ref)), `${body.description.identifier} uses unknown ${ref}`);
  }
  for (const c of CREATURES) for (const l of c.loot) if (own(l.item)) assert.ok(exists(own(l.item)), `${c.id} drops unknown ${l.item}`);
  for (const l of REWARD_LOOT) if (own(l.item)) assert.ok(exists(own(l.item)), `a reward holds unknown ${l.item}`);
  for (const t of Object.values(CHEST_TABLES)) for (const l of t.entries) if (own(l.item)) assert.ok(exists(own(l.item)), `a chest holds unknown ${l.item}`);
});

test('recipe names are unique and no recipe makes a Royal Reward', () => {
  const names = recipes.map((r) => Object.values(r)[0].description.identifier);
  assert.equal(new Set(names).size, names.length);
  assert.ok(!recipes.some((r) => Object.values(r)[0].result.item === `${NS}:royal_reward`), 'only the King gives rewards');
});

test('every being, item and block has a name in every language', () => {
  for (const locale of LOCALES) {
    for (const c of CREATURES) assert.ok(NAMES[locale][c.id], `${locale}: ${c.id}`);
    for (const e of ENGINES) assert.ok(NAMES[locale][e.id], `${locale}: ${e.id}`);
    for (const i of items) assert.ok(itemName(locale, i), `${locale}: ${i.id}`);
    for (const b of blocks) assert.ok(blockName(locale, b), `${locale}: ${b.id}`);
  }
});

test('beings have what their kind needs', () => {
  for (const c of CREATURES) {
    if (c.kind === 'companion') assert.ok(c.tame?.items.length, `${c.id}: no taming items`);
    if (c.gift) assert.ok(c.gift.wants.length && c.gift.gives && c.gift.message, `${c.id}: gift`);
    if (c.weapon) assert.ok(c.weapon.interval[0] <= c.weapon.interval[1] && c.weapon.range > 0, `${c.id}: bow`);
    assert.ok(c.anims.idle && c.anims.walk, `${c.id}: needs idle and walk animations`);
  }
  const horse = CREATURES.find((c) => c.id === 'warhorse');
  assert.ok(horse.ride && horse.barding, 'the warhorse can be ridden and barded');
  assert.deepEqual(horse.tame.items.slice(0, 1), ['golden_apple'], 'golden apples win warhorses');
  assert.equal(CREATURES.find((c) => c.id === 'princess').gift.gives, 'golden_apple', 'the Princess gives golden apples');
});

test('swords get stronger with the tier, and the great sword is the strongest and slowest', () => {
  assert.ok(SWORDS.knights_sword.damage > SWORDS.longsword.damage);
  assert.ok(SWORDS.great_sword.damage > SWORDS.knights_sword.damage && SWORDS.great_sword.speed < SWORDS.longsword.speed);
});

test('siege shots land where they are aimed', () => {
  for (const e of ENGINES) {
    for (const d of [e.range[0], (e.range[0] + e.range[1]) / 2, e.range[1]]) {
      for (const rise of [-e.launch, 0, 4]) {
        const v = siegeShot(d, rise, e.angle);
        // Fly it the same way the game does: gravity, drag, then move.
        const a = (e.angle * Math.PI) / 180;
        let x = 0, y = 0, vx = v * Math.cos(a), vy = v * Math.sin(a);
        for (let t = 0; t < 600; t++) {
          vy = (vy - FLIGHT.gravity) * FLIGHT.drag;
          vx *= FLIGHT.drag;
          x += vx;
          y += vy;
          if (vy < 0 && y <= rise) break;
        }
        assert.ok(Math.abs(x - d) < 1, `${e.id}: aimed at ${d} (rise ${rise}), landed at ${x.toFixed(1)}`);
      }
    }
    for (const missile of Object.values(e.ammo)) assert.ok(MISSILES[missile], `${e.id} throws unknown ${missile}`);
  }
  assert.ok(MISSILES.boulder.crater > 0 && MISSILES.fire_pot.fire > 0);
});

test('the castle has walls, a gate, a throne, chests and a marker', () => {
  const layout = castleLayout();
  const kinds = new Map();
  const [sx, sy, sz] = layout.size;
  for (let x = 0; x < sx; x++) for (let y = 0; y < sy; y++) for (let z = 0; z < sz; z++) {
    const k = layout.at(x, y, z);
    kinds.set(k, (kinds.get(k) ?? 0) + 1);
  }
  for (const k of ['stone', 'bricks', 'flag', 'portcullis', 'throne', 'chest', 'castle_heart', 'ladder', 'shield', 'carpet', 'hay', 'water']) assert.ok(kinds.get(k), `no ${k} in the castle`);
  assert.equal(kinds.get('castle_heart'), 1);
  assert.equal(kinds.get('chest'), 2);
  assert.equal(kinds.get('throne'), 1);
  assert.equal(kinds.get('portcullis'), 12, 'a gate three wide and four high');
  // The gate is open to walk through behind the portcullis, and the keep's door too.
  assert.equal(layout.at(CASTLE.gate[0] + 1, CASTLE.skirt, sz - 3), 'air');
  assert.equal(layout.at(15, CASTLE.skirt, CASTLE.keep[3]), 'air');
  // The residents stand in the open (or on a carpet), on something solid.
  for (const r of layout.residents) {
    const [x, y, z] = r.pos;
    assert.ok(['air', 'carpet'].includes(layout.at(x, y, z)), `${r.type} at ${r.pos} is inside ${layout.at(x, y, z)}`);
    assert.notEqual(layout.at(x, y - 1, z), 'air', `${r.type} at ${r.pos} stands on air`);
  }
});

test('the structure files read back', () => {
  for (const [name, make] of [['castle', castleLayout], ['castle_tower', towerLayout], ['dragon_lair', lairLayout]]) {
    const bedrock = readNbt(mcstructure(name));
    assert.deepEqual(bedrock.size, make().size);
    const java = readNbt(gunzipSync(javaTemplate(name)), { little: false });
    assert.equal(java.entities.length, make().residents.length);
  }
});

test('the dragon lies on its hoard in a cave it fits in, with a way in', () => {
  const layout = lairLayout();
  const kinds = new Map();
  const [sx, sy, sz] = layout.size;
  for (let x = 0; x < sx; x++) for (let y = 0; y < sy; y++) for (let z = 0; z < sz; z++) {
    const k = layout.at(x, y, z);
    kinds.set(k, (kinds.get(k) ?? 0) + 1);
  }
  assert.equal(kinds.get('chest'), LAIR.chests.length);
  assert.equal(kinds.get('lair_heart'), 1);
  assert.ok(kinds.get('gold') >= 20, 'a heap of gold');
  const [{ type, pos: [x, y, z] }] = layout.residents;
  assert.equal(type, 'dragon');
  const dragon = CREATURES.find((c) => c.id === 'dragon');
  const tall = Math.ceil(dragon.size[1]);
  for (let h = 0; h < tall; h++) for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
    assert.equal(layout.at(x + dx, y + h, z + dz), 'air', `the dragon has no room at ${[x + dx, y + h, z + dz]}`);
  }
  // From the dragon's spot straight out through the mouth to the open air.
  for (let zz = z; zz < sz - 1; zz++) assert.equal(layout.at(LAIR.mouth[0] + 1, LAIR.skirt, zz), 'air', `the way out is blocked at z ${zz}`);
  assert.ok(dragon.guard > 0 && dragon.resident && dragon.spawn.length === 0, 'dragons live only in their lairs and stay there');
});

test('the block models stay inside what Bedrock allows', () => {
  for (const [from, to] of THRONE_MODEL) {
    assert.ok(from.every((v) => v >= 0) && to[0] <= 16 && to[2] <= 16 && to[1] <= 30, `throne cube ${from} -> ${to}`);
  }
  const [x0, , z0, x1, , z1] = PORTCULLIS_BOX;
  assert.ok(x0 === 0 && x1 === 16 && z1 - z0 === 2, 'the portcullis spans its block');
});
