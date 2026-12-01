// Generates the Java edition's resources (java/src/generated/resources) from the
// same spec as the Bedrock packs. GeckoLib reads the Bedrock geometry and
// animation formats directly, so models and animations are shared as-is.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { NS } from '../src/lib/constants.mjs';
import { eggIcon, hasGlow } from '../src/lib/texture.mjs';
import { armorTexture, ARMOUR_SET_IDS, FIRE_ARROW, LANCE, LONGBOW, REWARD_LOOT } from '../src/items.mjs';
import { javaBlockFiles, PORTCULLIS_LIFT, TEXTURES } from '../src/blocks.mjs';
import { ENGINES, FLIGHT, MISSILES } from '../src/machines.mjs';
import { CHEST_TABLES, javaTemplate, STRUCTURES, TOWER } from './structure.mjs';

const BEDROCK_TO_JAVA_SOUNDS = {
  'mob.villager.idle': 'entity.villager.ambient',
  'mob.villager.hit': 'entity.villager.hurt',
  'mob.villager.death': 'entity.villager.death',
  'mob.vindicator.idle': 'entity.vindicator.ambient',
  'mob.vindicator.death': 'entity.vindicator.death',
  'mob.irongolem.hit': 'entity.iron_golem.hurt',
  'mob.pillager.idle': 'entity.pillager.ambient',
  'mob.pillager.hurt': 'entity.pillager.hurt',
  'mob.pillager.death': 'entity.pillager.death',
  'mob.horse.idle': 'entity.horse.ambient',
  'mob.horse.hit': 'entity.horse.hurt',
  'mob.horse.death': 'entity.horse.death',
  'mob.horse.soft': 'entity.horse.step',
  'mob.enderdragon.growl': 'entity.ender_dragon.growl',
  'mob.enderdragon.hit': 'entity.ender_dragon.hurt',
  'mob.blaze.death': 'entity.blaze.death',
  'mob.irongolem.walk': 'entity.iron_golem.step',
  'step.cloth': 'block.wool.step',
  'step.stone': 'block.stone.step',
};

/** Items whose Bedrock and Java ids differ. */
const JAVA_IDS = { wooden_door: 'oak_door', chain: 'iron_chain' };
const javaItem = (id) => (id.includes(':') ? id : `minecraft:${JAVA_IDS[id] ?? id}`);
const javaSound = (s) => {
  const j = BEDROCK_TO_JAVA_SOUNDS[s];
  if (!j) throw new Error(`No Java sound mapped for Bedrock sound "${s}" (tools/java.mjs)`);
  return `minecraft:${j}`;
};

async function write(path, data) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data, null, 2) + '\n');
}

/** One record per being, read by the Java mod at startup (dk.ulfen.medieval.species.Species). */
function speciesRecord(m) {
  return {
    id: m.id,
    kind: m.kind,
    health: m.health,
    xp: m.xp,
    width: m.size[0],
    height: m.size[1],
    speed: m.speed,
    attack: m.attack ?? 0,
    knockbackResistance: m.knockbackResistance ?? 0,
    followRange: m.followRange ?? 16,
    armor: m.armor ?? 0,
    gift: m.gift ? { wants: m.gift.wants.map(javaItem), gives: javaItem(m.gift.gives), cooldown: m.gift.cooldown ?? 0, message: m.gift.message } : null,
    tame: m.tame ? { items: m.tame.items.map(javaItem), chance: m.tame.chance } : null,
    weapon: m.weapon ? { type: m.weapon.type, intervalMin: m.weapon.interval[0], intervalMax: m.weapon.interval[1], range: m.weapon.range, burst: m.weapon.burst ?? 1 } : null,
    guard: m.guard ?? 0,
    hunts: m.hunts ?? [],
    ride: m.ride ? { speed: m.ride.speed, seat: m.ride.seat[1], charge: m.ride.charge } : null,
    barding: m.barding ?? null,
    traits: { noFall: !!m.traits.noFall, fireImmune: !!m.traits.fireImmune },
    sounds: {
      ambient: javaSound(m.sounds.ambient), hurt: javaSound(m.sounds.hurt), death: javaSound(m.sounds.death), step: javaSound(m.sounds.step),
      pitchMin: m.sounds.pitch[0], pitchMax: m.sounds.pitch[1], interval: m.sounds.interval,
    },
    spawn: m.spawn.map((s) => ({ biomes: s.biomes, placement: s.placement, weight: s.weight, min: s.group[0], max: s.group[1] })),
    egg: m.egg,
    animations: Object.keys(m.anims),
    glow: hasGlow(m.materials, m.model),
  };
}

/** One record per item (dk.ulfen.medieval.species.Gear). */
function itemRecord(i) {
  const w = i.sword ?? i.lance;
  return {
    id: i.id,
    kind: i.kind ?? 'basic',
    stack: i.stack ?? 64,
    helmet: i.helmet ? i.helmet.armor : null,
    weapon: w ? { damage: w.damage, speed: w.speed, tier: w.tier ?? 'iron', durability: w.durability } : null,
    armor: i.armor ? { set: i.armor.set, piece: i.armor.piece } : null,
  };
}

/** One record per block (dk.ulfen.medieval.species.BlockSpec). */
function blockRecord(b) {
  return { id: b.id, kind: b.kind, sound: b.javaSound, color: b.color, hardness: b.hardness, box: b.box ?? null };
}

function lootTable(pools) {
  return {
    type: 'minecraft:entity',
    pools: pools.map((l) => ({
      rolls: 1,
      ...(l.chance ? { conditions: [{ condition: 'minecraft:random_chance', chance: l.chance }] } : {}),
      entries: [{
        type: 'minecraft:item',
        name: javaItem(l.item),
        functions: [
          { function: 'minecraft:set_count', count: { type: 'minecraft:uniform', min: l.min, max: l.max } },
          ...(l.chance ? [] : [{ function: 'minecraft:enchanted_count_increase', enchantment: 'minecraft:looting', count: { type: 'minecraft:uniform', min: 0, max: 1 } }]),
        ],
      }],
    })),
  };
}

/** Bedrock recipe -> Java recipe. */
function javaRecipe(recipe) {
  const [type, body] = Object.entries(recipe)[0];
  const name = body.description.identifier.split(':')[1];
  const result = { id: javaItem(body.result.item), count: body.result.count ?? 1 };
  if (type === 'minecraft:recipe_shaped') {
    return [name, {
      type: 'minecraft:crafting_shaped', category: 'equipment', pattern: body.pattern,
      key: Object.fromEntries(Object.entries(body.key).map(([k, v]) => [k, javaItem(v.item.replace(/^minecraft:/, ''))])),
      result,
    }];
  }
  if (type === 'minecraft:recipe_shapeless') {
    return [name, { type: 'minecraft:crafting_shapeless', category: 'misc', ingredients: body.ingredients.map((i) => javaItem(i.item.replace(/^minecraft:/, ''))), result }];
  }
  throw new Error(`Unknown recipe type ${type}`);
}

async function itemModel(A, id, parent) {
  await write(join(A, 'models', 'item', `${id}.json`), { parent, textures: { layer0: `${NS}:item/${id}` } });
  await write(join(A, 'items', `${id}.json`), { model: { type: 'minecraft:model', model: `${NS}:item/${id}` } });
}

const chestLoot = (t) => ({
  type: 'minecraft:chest',
  pools: [{
    rolls: { type: 'minecraft:uniform', min: t.rolls[0], max: t.rolls[1] },
    entries: t.entries.map((l) => ({
      type: 'minecraft:item', name: javaItem(l.item), weight: l.weight,
      functions: [{ function: 'minecraft:set_count', count: { type: 'minecraft:uniform', min: l.min, max: l.max } }],
    })),
  }],
});

/** Where the castle (plains and meadows) and the dragon's lair (forests, taigas, windswept hills) generate on Java. */
const JAVA_WHERE = {
  castle: ['minecraft:plains', 'minecraft:sunflower_plains', 'minecraft:meadow'],
  dragon_lair: ['#minecraft:is_forest', '#minecraft:is_taiga', 'minecraft:windswept_hills', 'minecraft:windswept_forest', 'minecraft:windswept_gravelly_hills'],
};

/**
 * The castle and the kit tower as structure templates (with their residents in them);
 * the castle is also a jigsaw structure of one piece, with where it may generate and how often.
 */
async function buildStructures(D) {
  for (const [name, st] of Object.entries(STRUCTURES)) {
    await write(join(D, 'structure', `${name}.nbt`), javaTemplate(name));
    if (st.kitOnly) continue;
    await write(join(D, 'worldgen', 'template_pool', `${name}.json`), {
      elements: [{
        weight: 1,
        element: { element_type: 'minecraft:single_pool_element', location: `${NS}:${name}`, processors: { processors: [] }, projection: 'rigid' },
      }],
      fallback: 'minecraft:empty',
    });
    await write(join(D, 'worldgen', 'structure', `${name}.json`), {
      type: 'minecraft:jigsaw',
      biomes: `#${NS}:has_structure/${name}`,
      step: 'surface_structures',
      spawn_overrides: {},
      terrain_adaptation: 'beard_thin',
      start_pool: `${NS}:${name}`,
      size: 1,
      // The template has a foundation under the floor.
      start_height: { absolute: -st.spec.skirt },
      project_start_to_heightmap: 'WORLD_SURFACE_WG',
      max_distance_from_center: 80,
      use_expansion_hack: false,
    });
    await write(join(D, 'worldgen', 'structure_set', `${name}.json`), {
      structures: [{ structure: `${NS}:${name}`, weight: 1 }],
      placement: {
        type: 'minecraft:random_spread', spacing: st.spec.javaSpacing, separation: st.spec.javaSeparation, salt: name === 'castle' ? 1201270931 : 1201270947,
        exclusion_zone: { other_set: 'minecraft:villages', chunk_count: 4 },
      },
    });
    await write(join(D, 'tags', 'worldgen', 'biome', 'has_structure', `${name}.json`), { values: JAVA_WHERE[name] });
  }
  for (const [name, t] of Object.entries(CHEST_TABLES)) await write(join(D, 'loot_table', 'chests', `${name}.json`), chestLoot(t));
}

/**
 * A helmet's worn model as a Java block model: the same cubes as the Bedrock
 * attachable, moved into item-model space. On a head, an item model is drawn 10/16
 * of a block across with its centre on the head's centre, so one player pixel is
 * 1.6 model units and the head's centre (0, 28, 0) is (8, 8, 8).
 */
function wornModel(id, { geo }) {
  const r = (n) => Math.round(n * 1000) / 1000;
  const K = 1.6;
  // Item model elements must stay within -16..32: shrink a tall model (the hennin) about the
  // head's centre to fit, and scale it back up in the head display transform.
  const raw = geo.layout.flatMap((c) => [c.origin, c.origin.map((o, i) => o + c.size[i])]).map(([x, y, z]) => [8 + x * K, 8 + (y - 28) * K, 8 + z * K]);
  const reach = Math.max(...raw.flat().map((v) => Math.abs(v - 8)));
  const s = Math.min(1, 24 / reach);
  const to = ([x, y, z]) => [r(8 + x * K * s), r(8 + (y - 28) * K * s), r(8 + z * K * s)];
  const uv = (u, v, w, h) => [u, v, u + w, v + h].map((n, i) => r((n * 16) / (i % 2 ? geo.height : geo.width)));
  const elements = geo.layout.map((c) => {
    const [w, h, d] = c.size, [u, v] = c.uv;
    const face = (rect) => ({ uv: uv(...rect), texture: '#0' });
    return {
      from: to(c.origin), to: to(c.origin.map((o, i) => o + c.size[i])),
      faces: {
        west: face([u, v + d, d, h]), north: face([u + d, v + d, w, h]), east: face([u + d + w, v + d, d, h]),
        south: face([u + 2 * d + w, v + d, w, h]), up: face([u + d, v, w, d]), down: face([u + d + w, v, w, d]),
      },
    };
  });
  return {
    textures: { 0: `${NS}:item/${id}_worn`, particle: `${NS}:item/${id}` },
    elements,
    ...(s < 1 ? { display: { head: { scale: [r(1 / s), r(1 / s), r(1 / s)] } } } : {}),
  };
}

export async function buildJava({ creatures, models, items, blocks, helmets, recipes, langs, icon, OUT }) {
  await rm(OUT, { recursive: true, force: true });
  const A = join(OUT, 'assets', NS);
  const D = join(OUT, 'data', NS);

  const writeGeo = async (id) => {
    const { geo, texture, glow, animations } = models[id];
    await write(join(A, 'geckolib', 'models', 'entity', `${id}.geo.json`), geo.geometry);
    await write(join(A, 'geckolib', 'animations', 'entity', `${id}.animation.json`), animations);
    await write(join(A, 'textures', 'entity', `${id}.png`), texture);
    if (glow) await write(join(A, 'textures', 'entity', `${id}_glowmask.png`), glow);
  };
  for (const [k, m] of creatures.entries()) {
    await writeGeo(m.id);
    await write(join(A, 'textures', 'item', `${m.id}_spawn_egg.png`), eggIcon(m.egg[0], m.egg[1], k + 3));
    await itemModel(A, `${m.id}_spawn_egg`, 'minecraft:item/generated');
    await write(join(D, 'loot_table', 'entities', `${m.id}.json`), lootTable(m.loot));
  }
  for (const e of ENGINES) {
    await writeGeo(e.id);
    await write(join(D, 'loot_table', 'entities', `${e.id}.json`), lootTable([{ item: `${NS}:${e.item}`, min: 1, max: 1, chance: 1 }]));
  }
  for (const m of Object.values(MISSILES)) await writeGeo(m.id);

  for (const item of items) {
    await write(join(A, 'textures', 'item', `${item.id}.png`), item.icon);
    const handheld = ['sword', 'lance'].includes(item.kind);
    await itemModel(A, item.id, handheld ? 'minecraft:item/handheld' : 'minecraft:item/generated');
  }
  // The 3D helmets as worn: their models are drawn on the head (the same cubes as Bedrock's).
  for (const [id, h] of Object.entries(helmets)) {
    await write(join(A, 'textures', 'item', `${id}_worn.png`), h.texture);
    await write(join(A, 'models', 'item', `${id}_worn.json`), wornModel(id, h));
    await write(join(A, 'items', `${id}.json`), {
      model: {
        type: 'minecraft:select', property: 'minecraft:display_context',
        cases: [{ when: 'head', model: { type: 'minecraft:model', model: `${NS}:item/${id}_worn` } }],
        fallback: { type: 'minecraft:model', model: `${NS}:item/${id}` },
      },
    });
  }
  // Armour as worn: the equipment assets and their textures (the same as Bedrock's).
  for (const set of ARMOUR_SET_IDS) {
    await write(join(A, 'textures', 'entity', 'equipment', 'humanoid', `${set}.png`), armorTexture(set, 1));
    await write(join(A, 'textures', 'entity', 'equipment', 'humanoid_leggings', `${set}.png`), armorTexture(set, 2));
    await write(join(A, 'equipment', `${set}.json`), { layers: { humanoid: [{ texture: `${NS}:${set}` }], humanoid_leggings: [{ texture: `${NS}:${set}` }] } });
    await write(join(D, 'tags', 'item', `repairs_${set}.json`), { values: ['minecraft:iron_ingot'] });
  }
  // Fire arrows are arrows: bows and crossbows shoot them.
  await write(join(OUT, 'data', 'minecraft', 'tags', 'item', 'arrows.json'), { replace: false, values: [`${NS}:fire_arrow`] });
  await write(join(OUT, 'data', 'minecraft', 'tags', 'item', 'swords.json'), { replace: false, values: items.filter((i) => i.kind === 'sword').map((i) => `${NS}:${i.id}`) });

  // Blocks: textures, blockstates, models, the item models, loot and the tools that mine them.
  for (const [name, png] of Object.entries(TEXTURES)) await write(join(A, 'textures', 'block', `${name}.png`), png);
  for (const b of blocks) {
    const { models: blockModels, states } = javaBlockFiles(b);
    for (const [name, model] of Object.entries(blockModels)) await write(join(A, 'models', 'block', `${name}.json`), model);
    await write(join(A, 'blockstates', `${b.id}.json`), states);
    if (b.kind === 'wall' || b.kind === 'portcullis' || b.kind === 'throne') {
      // Flat in the hand and the inventory, like vanilla doors and iron bars.
      await write(join(A, 'models', 'item', `${b.id}.json`), { parent: 'minecraft:item/generated', textures: { layer0: `${NS}:block/${b.icon ?? b.tex}` } });
      await write(join(A, 'items', `${b.id}.json`), { model: { type: 'minecraft:model', model: `${NS}:item/${b.id}` } });
    } else {
      await write(join(A, 'items', `${b.id}.json`), { model: { type: 'minecraft:model', model: `${NS}:block/${b.id}` } });
    }
    await write(join(D, 'loot_table', 'blocks', `${b.id}.json`), {
      type: 'minecraft:block',
      pools: [{ rolls: 1, entries: [{ type: 'minecraft:item', name: `${NS}:${b.id}` }], conditions: [{ condition: 'minecraft:survives_explosion' }] }],
    });
  }
  const mineable = (tool, kinds) => write(join(OUT, 'data', 'minecraft', 'tags', 'block', 'mineable', `${tool}.json`), {
    replace: false, values: blocks.filter((b) => kinds.includes(b.kind)).map((b) => `${NS}:${b.id}`),
  });
  await mineable('axe', ['throne', 'wall']);
  await mineable('pickaxe', ['cube', 'portcullis']);
  await write(join(OUT, 'data', 'minecraft', 'tags', 'block', 'needs_stone_tool.json'), { replace: false, values: [`${NS}:portcullis`] });

  await buildStructures(D);

  await write(join(D, 'species.json'), creatures.map(speciesRecord));
  await write(join(D, 'items.json'), items.map(itemRecord));
  await write(join(D, 'blocks.json'), blocks.map(blockRecord));
  await write(join(D, 'reward.json'), REWARD_LOOT.map((l) => ({ ...l, item: javaItem(l.item) })));
  await write(join(D, 'siege.json'), {
    engines: Object.fromEntries(ENGINES.map((e) => [e.id, {
      ammo: Object.fromEntries(Object.entries(e.ammo).map(([k, v]) => [javaItem(k), v])), rangeMin: e.range[0], rangeMax: e.range[1], angle: e.angle, reload: e.reload, launch: e.launch,
    }])),
    missiles: Object.fromEntries(Object.values(MISSILES).map((m) => [m.id, { damage: m.damage, splash: m.splash, radius: m.radius, crater: m.crater, fire: m.fire }])),
    gravity: FLIGHT.gravity,
    drag: FLIGHT.drag,
    lance: LANCE,
    longbow: LONGBOW,
    fireArrow: FIRE_ARROW,
    towerSkirt: TOWER.skirt,
    portcullisLift: PORTCULLIS_LIFT,
  });
  for (const recipe of recipes) {
    const [name, body] = javaRecipe(recipe);
    await write(join(D, 'recipe', `${name}.json`), body);
  }

  // Language files: Bedrock keys -> Java keys.
  for (const [locale, entries] of Object.entries(langs)) {
    const out = {};
    for (const [k, v] of entries) {
      let m;
      if ((m = k.match(new RegExp(`^entity\\.${NS}:(.+)\\.name$`)))) out[`entity.${NS}.${m[1]}`] = v;
      else if ((m = k.match(new RegExp(`^item\\.spawn_egg\\.entity\\.${NS}:(.+)\\.name$`)))) out[`item.${NS}.${m[1]}_spawn_egg`] = v;
      else if ((m = k.match(new RegExp(`^item\\.${NS}:(.+)\\.name$`)))) out[`item.${NS}.${m[1]}`] = v;
      else if ((m = k.match(new RegExp(`^tile\\.${NS}:(.+)\\.name$`)))) out[`block.${NS}.${m[1]}`] = v;
      else if (k.startsWith(`${NS}.`) || k.startsWith('itemGroup.')) out[k] = v.replace('%s', '%s');
    }
    await write(join(A, 'lang', `${locale.toLowerCase()}.json`), out);
  }

  await write(join(A, 'icon.png'), icon);
}
