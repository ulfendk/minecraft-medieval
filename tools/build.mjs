// Generates the behavior pack and resource pack into build/, and the Java
// edition's resources into java/src/generated/resources.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { CREATURES } from '../src/creatures/index.mjs';
import { ENGINES, fireArrow, FLIGHT, MISSILES } from '../src/machines.mjs';
import { animationFile } from '../src/lib/anim.mjs';
import { buildEngine, buildEntity, buildFireArrow, buildLoot, buildMissile, buildSpawnRules, itemId } from '../src/lib/behavior.mjs';
import { buildAnimationControllers, buildClientEntity, buildEntitySounds, buildMachineClient, buildRenderController } from '../src/lib/client.mjs';
import { MIN_ENGINE, NS, PACK_NAME, SCRIPT_SERVER_VERSION } from '../src/lib/constants.mjs';
import { packIcon } from '../src/lib/icon.mjs';
import { buildGeometry } from '../src/lib/model.mjs';
import { glowMask, hasGlow, paintTexture } from '../src/lib/texture.mjs';
import { armorAttachable, armorTexture, ARMOUR_SET_IDS, buildItem, FIRE_ARROW, items, LANCE, LONGBOW, REWARD_LOOT, recipes } from '../src/items.mjs';
import { bedrockBlock, bedrockGeometries, blocks, TEXTURES } from '../src/blocks.mjs';
import { langEntries, LOCALES } from '../src/i18n.mjs';
import { CHEST_TABLES, mcstructure, STRUCTURES, TOWER } from './structure.mjs';
import { buildJava } from './java.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'build');
const BP = join(OUT, 'behavior_pack');
const RP = join(OUT, 'resource_pack');

const UUID = {
  bpHeader: '7d2b9e41-3c6a-4f85-a1d7-58e2c9b04a13',
  bpData: 'e4a17c92-5b3d-4e68-9f21-0c8d7b6a5e24',
  bpScript: '2f9c4d6e-8a1b-4c3d-b5e7-6f0a9d8c7b35',
  rpHeader: 'a6c3e8f1-9d2b-4a74-8e15-3b7c6d9f0e46',
  rpResources: '5b8d1f3a-7c2e-4d96-a4b8-9e0f2c1d6a57',
};

async function write(path, data) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data, null, 2) + '\n');
}

function manifests(version) {
  const v = version.split('.').map(Number);
  const metadata = { authors: ['Knights & Castles contributors'], license: 'MIT' };
  const bp = {
    format_version: 2,
    header: { name: `${PACK_NAME} v${version} (Behavior)`, description: 'pack.description', uuid: UUID.bpHeader, version: v, min_engine_version: MIN_ENGINE },
    modules: [
      { type: 'data', uuid: UUID.bpData, version: v },
      { type: 'script', language: 'javascript', uuid: UUID.bpScript, version: v, entry: 'scripts/main.js' },
    ],
    dependencies: [
      { uuid: UUID.rpHeader, version: v },
      { module_name: '@minecraft/server', version: SCRIPT_SERVER_VERSION },
    ],
    metadata,
  };
  const rp = {
    format_version: 2,
    header: { name: `${PACK_NAME} v${version} (Resources)`, description: 'pack.description', uuid: UUID.rpHeader, version: v, min_engine_version: MIN_ENGINE },
    modules: [{ type: 'resources', uuid: UUID.rpResources, version: v }],
    dependencies: [{ uuid: UUID.bpHeader, version: v }],
    metadata,
  };
  return { bp, rp };
}

/** Geometry, texture (and glow mask) and animation file for each being, engine and missile. */
export function buildModels(models = [...CREATURES, ...ENGINES, ...Object.values(MISSILES), fireArrow]) {
  return Object.fromEntries(models.map((m) => {
    const geo = buildGeometry(`geometry.${NS}.${m.id}`, m.model);
    return [m.id, {
      geo,
      texture: paintTexture(geo, m.materials),
      glow: hasGlow(m.materials, m.model) ? glowMask(geo, m.materials) : null,
      animations: animationFile(m.id, m.anims),
    }];
  }));
}

/** The worn model and texture of each 3D helmet (the Black Knight's helm, the crown, the hennin), shared with Java. */
export function buildHelmets() {
  return Object.fromEntries(items.filter((i) => i.helmet).map((i) => {
    const geo = buildGeometry(`geometry.${NS}.${i.id}_worn`, i.helmet.model);
    return [i.id, { geo, texture: paintTexture(geo, i.helmet.materials, { shading: 0.08 }) }];
  }));
}

/** A helmet on a Bedrock player: its model, bound to the player's head bone. */
function helmetAttachable(id) {
  return {
    format_version: '1.10.0',
    'minecraft:attachable': {
      description: {
        identifier: `${NS}:${id}`,
        materials: { default: 'armor', enchanted: 'armor_enchanted' },
        textures: { default: `textures/models/${NS}/${id}`, enchanted: 'textures/misc/enchanted_item_glint' },
        geometry: { default: `geometry.${NS}.${id}_worn` },
        render_controllers: ['controller.render.armor'],
      },
    },
  };
}

/** What the Script API needs to know (scripts/data.js). */
function scriptData() {
  const beings = Object.fromEntries(CREATURES.map((m) => [`${NS}:${m.id}`, {
    id: m.id, kind: m.kind, gift: m.gift ? { ...m.gift, wants: m.gift.wants.map(itemId), gives: itemId(m.gift.gives) } : null,
    ride: m.ride ?? null, barding: m.barding ?? null, anims: Object.keys(m.anims),
  }]));
  // Each marker block: what it turns into, and who it calls up (relative to the marker).
  const markers = Object.fromEntries(Object.values(STRUCTURES).map((st) => {
    const l = st.layout();
    return [st.marker, {
      floor: st.markerFloor,
      residents: l.residents.map(({ type, pos }) => ({ type: `${NS}:${type}`, at: pos.map((v, k) => v - l.heart[k]) })),
    }];
  }));
  const tower = STRUCTURES.castle_tower.layout();
  return {
    beings,
    reward: REWARD_LOOT.map((l) => ({ ...l, item: itemId(l.item) })),
    engines: Object.fromEntries(ENGINES.map((e) => [`${NS}:${e.id}`, {
      id: e.id, ammo: Object.fromEntries(Object.entries(e.ammo).map(([k, v]) => [itemId(k), `${NS}:${v}`])), range: e.range, angle: e.angle, reload: e.reload, launch: e.launch,
    }])),
    missiles: Object.fromEntries(Object.values(MISSILES).map((m) => [`${NS}:${m.id}`, { damage: m.damage, splash: m.splash, radius: m.radius, crater: m.crater, fire: m.fire }])),
    flight: FLIGHT,
    lance: LANCE,
    longbow: LONGBOW,
    fireArrow: FIRE_ARROW,
    tower: { size: tower.size, heart: tower.heart, skirt: TOWER.skirt },
    markers,
  };
}

/** Natural ground and plants a structure may be built over; anything else (a village, say) stops it. */
const NATURAL_GROUND = [
  'air', 'stone', 'granite', 'diorite', 'andesite', 'tuff', 'dirt', 'coarse_dirt', 'grass_block', 'podzol', 'gravel', 'sand', 'snow_layer',
  'water', 'flowing_water', 'short_grass', 'tall_grass', 'fern', 'large_fern', 'sweet_berry_bush', 'pumpkin', 'melon_block',
  'dandelion', 'poppy', 'azure_bluet', 'oxeye_daisy', 'cornflower', 'lily_of_the_valley', 'allium', 'red_tulip', 'orange_tulip', 'white_tulip', 'pink_tulip',
  'sunflower', 'lilac', 'rose_bush', 'peony', 'bush', 'leaf_litter', 'wildflowers', 'firefly_bush', 'short_dry_grass', 'tall_dry_grass',
  ...['oak', 'birch', 'acacia', 'spruce'].flatMap((w) => [`${w}_log`, `${w}_leaves`]),
].map((b) => (b.includes(':') ? b : `minecraft:${b}`));

const biomeTag = (value, operator = '==') => ({ test: 'has_biome_tag', operator, value });
/** Where the castle (plains and meadows) and the dragon's lair (forests, taigas, windswept hills) generate on Bedrock. */
const BEDROCK_WHERE = {
  castle: { all_of: [biomeTag('overworld'), { any_of: [biomeTag('plains'), biomeTag('meadow')] }, biomeTag('ocean', '!='), biomeTag('river', '!='), biomeTag('frozen', '!=')] },
  dragon_lair: { all_of: [biomeTag('overworld'), { any_of: [biomeTag('forest'), biomeTag('taiga'), biomeTag('extreme_hills')] }, biomeTag('ocean', '!='), biomeTag('river', '!='), biomeTag('frozen', '!='), biomeTag('mesa', '!=')] },
};

/** The marker block of a structure (Bedrock): it calls up the residents and becomes the floor. */
async function writeMarker(st) {
  // The marker looks like the floor and turns into it once the residents have come.
  const id = st.marker.split(':')[1];
  const floorTexture = st.markerFloor.startsWith(`${NS}:`) ? `${NS}_${st.markerFloor.split(':')[1]}` : 'cobblestone';
  await write(join(BP, 'blocks', `${id}.json`), {
    format_version: '1.21.90',
    'minecraft:block': {
      description: { identifier: st.marker, menu_category: { category: 'none' } },
      components: {
        'minecraft:geometry': 'minecraft:geometry.full_block',
        'minecraft:material_instances': { '*': { texture: floorTexture, render_method: 'opaque' } },
        'minecraft:destructible_by_mining': { seconds_to_destroy: 1 },
        'minecraft:loot': `loot_tables/blocks/${NS}_${id}.json`,
        'minecraft:tick': { interval_range: [20, 40], looping: true },
        [st.marker]: {},
      },
    },
  });
  await write(join(BP, 'loot_tables', 'blocks', `${NS}_${id}.json`), {
    pools: [{ rolls: 1, entries: [{ type: 'item', name: st.markerFloor, weight: 1 }] }],
  });
}

/**
 * The castle and the kit tower: each structure, a feature that places the castle on the
 * surface, the rule for where, the chests' loot, and the marker block that calls up who
 * lives there (scripts/castle.js).
 */
async function buildStructures() {
  for (const [name, st] of Object.entries(STRUCTURES)) {
    await write(join(BP, 'structures', NS, `${name}.mcstructure`), mcstructure(name));
    await writeMarker(st);
    if (st.kitOnly) continue;
    const half = Math.floor(st.spec.size / 2);
    await write(join(BP, 'features', `${name}_feature.json`), {
      format_version: '1.21.40',
      'minecraft:structure_template_feature': {
        description: { identifier: `${NS}:${name}_feature` },
        structure_name: `${NS}:${name}`,
        adjustment_radius: 3,
        facing_direction: 'random',
        constraints: { unburied: {}, block_intersection: { block_allowlist: NATURAL_GROUND } },
      },
    });
    const square = { distribution: 'uniform', extent: [0, 16] };
    await write(join(BP, 'feature_rules', `${name}.json`), {
      format_version: '1.21.40',
      'minecraft:feature_rules': {
        description: { identifier: `${NS}:${name}`, places_feature: `${NS}:${name}_feature` },
        conditions: { placement_pass: 'surface_pass', 'minecraft:biome_filter': [BEDROCK_WHERE[name]] },
        // Placed by its corner; the ground is measured at its middle.
        distribution: {
          iterations: 1, scatter_chance: { numerator: 1, denominator: st.spec.bedrockChance }, coordinate_eval_order: 'xzy',
          x: square, z: square, y: `q.heightmap(v.worldx + ${half}, v.worldz + ${half}) - ${st.spec.skirt}`,
        },
      },
    });
  }
  for (const [name, t] of Object.entries(CHEST_TABLES)) {
    await write(join(BP, 'loot_tables', 'chests', `${NS}_${name}.json`), {
      pools: [{
        rolls: { min: t.rolls[0], max: t.rolls[1] },
        entries: t.entries.map((l) => ({ type: 'item', name: itemId(l.item), weight: l.weight, functions: [{ function: 'set_count', count: { min: l.min, max: l.max } }] })),
      }],
    });
  }
}

export async function build({ quiet = false } = {}) {
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  await rm(BP, { recursive: true, force: true });
  await rm(RP, { recursive: true, force: true });

  // Hand-written files first; generated files may add to the same folders.
  await cp(join(ROOT, 'src', 'packs', 'behavior_pack'), BP, { recursive: true });
  await cp(join(ROOT, 'src', 'packs', 'resource_pack'), RP, { recursive: true });

  const { bp, rp } = manifests(pkg.version);
  await write(join(BP, 'manifest.json'), bp);
  await write(join(RP, 'manifest.json'), rp);
  const icon = packIcon();
  await write(join(BP, 'pack_icon.png'), icon);
  await write(join(RP, 'pack_icon.png'), icon);

  const models = buildModels();
  const writeModel = async (id) => {
    const { geo, texture, animations } = models[id];
    await write(join(RP, 'models', 'entity', `${id}.geo.json`), geo.geometry);
    await write(join(RP, 'textures', 'entity', NS, `${id}.png`), texture);
    await write(join(RP, 'animations', `${id}.animation.json`), animations);
  };

  // The beings
  const entitySounds = {};
  for (const m of CREATURES) {
    await write(join(BP, 'entities', `${m.id}.json`), buildEntity(m));
    const rules = buildSpawnRules(m);
    if (rules) await write(join(BP, 'spawn_rules', `${m.id}.json`), rules);
    await write(join(BP, 'loot_tables', 'entities', `${NS}_${m.id}.json`), buildLoot(m.loot));
    if (m.gift) await write(join(BP, 'loot_tables', 'entities', `${NS}_${m.id}_gift.json`), buildLoot([{ item: m.gift.gives, min: 1, max: 1, chance: 1 }]));
    await writeModel(m.id);
    await write(join(RP, 'animation_controllers', `${m.id}.animation_controllers.json`), buildAnimationControllers(m));
    await write(join(RP, 'entity', `${m.id}.entity.json`), buildClientEntity(m));
    entitySounds[`${NS}:${m.id}`] = buildEntitySounds(m);
  }

  // The siege engines, what they throw, and the fire arrow
  for (const e of ENGINES) {
    await write(join(BP, 'entities', `${e.id}.json`), buildEngine(e));
    await write(join(BP, 'loot_tables', 'entities', `${NS}_${e.id}.json`), buildLoot([{ item: `${NS}:${e.item}`, min: 1, max: 1, chance: 1 }]));
    await writeModel(e.id);
    await write(join(RP, 'entity', `${e.id}.entity.json`), buildMachineClient(e.id, e.anims, ['idle'], 'engine'));
  }
  for (const m of Object.values(MISSILES)) {
    await write(join(BP, 'entities', `${m.id}.json`), buildMissile(m));
    await writeModel(m.id);
    await write(join(RP, 'entity', `${m.id}.entity.json`), buildMachineClient(m.id, m.anims, ['fly']));
  }
  await write(join(BP, 'entities', 'fire_arrow.json'), buildFireArrow(FIRE_ARROW));
  await writeModel(fireArrow.id);
  await write(join(RP, 'entity', 'fire_arrow.entity.json'), buildMachineClient(fireArrow.id, fireArrow.anims, ['fly']));

  await write(join(RP, 'render_controllers', 'being.render_controllers.json'), buildRenderController());
  await write(join(RP, 'sounds.json'), { entity_sounds: { entities: entitySounds } });

  // Blocks
  const terrain = {};
  for (const [name, png] of Object.entries(TEXTURES)) {
    await write(join(RP, 'textures', 'blocks', NS, `${name}.png`), png);
    terrain[`${NS}_${name}`] = { textures: `textures/blocks/${NS}/${name}` };
  }
  // The lair's marker borrows the vanilla cobblestone texture.
  terrain.cobblestone = { textures: 'textures/blocks/cobblestone' };
  await write(join(RP, 'textures', 'terrain_texture.json'), { resource_pack_name: NS, texture_name: 'atlas.terrain', padding: 8, num_mip_levels: 4, texture_data: terrain });
  const blockSounds = { format_version: '1.21.40', ...Object.fromEntries(Object.values(STRUCTURES).map((st) => [st.marker, { sound: 'stone' }])) };
  for (const b of blocks) {
    await write(join(BP, 'blocks', `${b.id}.json`), bedrockBlock(b));
    blockSounds[`${NS}:${b.id}`] = { sound: b.sound };
  }
  for (const [name, geo] of Object.entries(bedrockGeometries())) await write(join(RP, 'models', 'blocks', `${name}.geo.json`), geo);
  await write(join(RP, 'blocks.json'), blockSounds);
  await buildStructures();

  // Items
  const itemIds = [...items.map((i) => `${NS}:${i.id}`), ...blocks.map((b) => `${NS}:${b.id}`)];
  const data = scriptData();
  await write(join(BP, 'scripts', 'data.js'), [
    '// Generated by tools/build.mjs',
    `export const ITEMS = ${JSON.stringify(itemIds)};`,
    `export const BEINGS = ${JSON.stringify(data.beings, null, 2)};`,
    `export const REWARD = ${JSON.stringify(data.reward)};`,
    `export const ENGINES = ${JSON.stringify(data.engines, null, 2)};`,
    `export const MISSILES = ${JSON.stringify(data.missiles, null, 2)};`,
    `export const FLIGHT = ${JSON.stringify(data.flight)};`,
    `export const LANCE = ${JSON.stringify(data.lance)};`,
    `export const LONGBOW = ${JSON.stringify(data.longbow)};`,
    `export const FIRE_ARROW = ${JSON.stringify(data.fireArrow)};`,
    `export const TOWER = ${JSON.stringify(data.tower)};`,
    `export const MARKERS = ${JSON.stringify(data.markers, null, 2)};`,
    '',
  ].join('\n'));
  const itemTextures = {};
  for (const item of items) {
    await write(join(BP, 'items', `${item.id}.json`), buildItem(item));
    await write(join(RP, 'textures', 'items', NS, `${item.id}.png`), item.icon);
    itemTextures[`${NS}_${item.id}`] = { textures: `textures/items/${NS}/${item.id}` };
    if (item.armor) await write(join(RP, 'attachables', `${item.id}.json`), armorAttachable(item));
  }
  for (const set of ARMOUR_SET_IDS) {
    for (const layer of [1, 2]) await write(join(RP, 'textures', 'models', 'armor', `${NS}_${set}_${layer}.png`), armorTexture(set, layer));
  }
  const helmets = buildHelmets();
  for (const [id, { geo, texture }] of Object.entries(helmets)) {
    await write(join(RP, 'models', 'entity', `${id}_worn.geo.json`), geo.geometry);
    await write(join(RP, 'textures', 'models', NS, `${id}.png`), texture);
    await write(join(RP, 'attachables', `${id}.json`), helmetAttachable(id));
  }
  await write(join(RP, 'textures', 'item_texture.json'), { resource_pack_name: NS, texture_name: 'atlas.items', texture_data: itemTextures });
  for (const recipe of recipes) {
    const body = Object.values(recipe)[0];
    const name = body.description.identifier.split(':')[1];
    await write(join(BP, 'recipes', `${name}.json`), { format_version: '1.12', ...recipe });
  }

  // Language
  const langs = {};
  for (const locale of LOCALES) {
    const entries = langEntries(locale, { creatures: CREATURES, items, blocks, version: pkg.version });
    langs[locale] = entries;
    const text = entries.map(([k, v]) => `${k}=${v}`).join('\n') + '\n';
    for (const pack of [BP, RP]) await write(join(pack, 'texts', `${locale}.lang`), text);
  }
  for (const pack of [BP, RP]) await write(join(pack, 'texts', 'languages.json'), LOCALES);

  // Java edition resources
  await buildJava({ creatures: CREATURES, models, items, blocks, helmets, recipes, langs, icon, OUT: join(ROOT, 'java', 'src', 'generated', 'resources') });

  if (!quiet) {
    console.log(`Built ${PACK_NAME} ${pkg.version}: ${CREATURES.length} beings, ${ENGINES.length} siege engines, ${items.length} items, ${blocks.length} blocks, ${recipes.length} recipes; Java resources in java/src/generated/resources`);
  }
  return { creatures: CREATURES, models, version: pkg.version };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  build().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
