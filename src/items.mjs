// The gear: swords, the lance, the longbow and fire arrows, two suits of armour,
// the Black Knight's helm, the crown and the hennin, warhorse barding, the King's
// reward, the siege engines and their fire pots, and the Castle Kit. Icons are
// 16x16 pixel art, drawn in code. Recipes for the items and for the blocks of
// src/blocks.mjs.
//
// Each item has a `kind` that both editions understand:
//   basic, sword, lance, bow, arrow, armor, helmet, barding, present, engine, kit.
import { PNG } from 'pngjs';

import { NS } from './lib/constants.mjs';
import { fur, hex, mix, mottle, pixelIcon, region, shade } from './lib/texture.mjs';

// ---------------------------------------------------------------- icon helpers

function canvas(draw) {
  const png = new PNG({ width: 16, height: 16 });
  png.data.fill(0);
  const set = (x, y, c) => {
    if (x < 0 || y < 0 || x > 15 || y > 15) return;
    png.data.set(hex(c), (y * 16 + x) * 4);
  };
  draw(set);
  return PNG.sync.write(png);
}

const css = (c) => `#${c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/**
 * A sword on the diagonal, pommel at the bottom left: a grip, a crossguard and a blade
 * `len` steps long (`wide`: a broader blade).
 */
function swordIcon({ blade = '#d8dee8', guard = '#e8b830', grip = '#4a2e1a', len = 9, wide = false } = {}) {
  const edge = css(shade(hex(blade), 0.72));
  const light = css(mix(hex(blade), hex('#ffffff'), 0.5));
  return canvas((set) => {
    set(1, 14, guard);
    set(2, 13, grip);
    set(3, 12, grip);
    // The crossguard, across the diagonal.
    for (const [x, y] of [[2, 10], [3, 11], [4, 12], [5, 13], [4, 11]]) set(x, y, guard);
    for (let k = 0; k < len; k++) {
      const x = 5 + k, y = 10 - k;
      set(x, y, light);
      set(x - 1, y, blade);
      set(x, y + 1, edge);
      if (wide) {
        set(x + 1, y + 1, edge);
        set(x - 1, y - 1, blade);
      }
    }
    set(5 + len, 10 - len, light);
  });
}

/** Armour icons in the knight's colours (the shapes of the vanilla armour icons). */
const ARMOUR_SHAPES = {
  helmet: [
    '................',
    '................',
    '................',
    '....AAAAAAAA....',
    '...AABBBBBBAA...',
    '...ABBBBBBBBA...',
    '...ABVVVVVVBA...',
    '...ABBBVVBBBA...',
    '...ABB.VV.BBA...',
    '...AA......AA...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  chestplate: [
    '................',
    '..AAA......AAA..',
    '.ABBAA....AABBA.',
    '.ABBBAAAAAABBBA.',
    '.ABBBTTTTTTBBBA.',
    '..AABTTVVTTBAA..',
    '....ATVVVVTA....',
    '....ATTVVTTA....',
    '....ATTVVTTA....',
    '....ATTTTTTA....',
    '....ATTTTTTA....',
    '....AAAAAAAA....',
    '................',
    '................',
    '................',
    '................',
  ],
  leggings: [
    '................',
    '................',
    '....AAAAAAAA....',
    '....AVVVVVVA....',
    '....ABBBBBBA....',
    '....ABBAABBA....',
    '....ABBA.ABBA...',
    '....ABBA.ABBA...',
    '....ABBA.ABBA...',
    '....ABBA.ABBA...',
    '....ABBA.ABBA...',
    '....AAAA.AAAA...',
    '................',
    '................',
    '................',
    '................',
  ],
  boots: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '...AAA....AAA...',
    '...ABA....ABA...',
    '...ABA....ABA...',
    '..ABBA....ABBA..',
    '.ABBBA....ABBBA.',
    '.AVVVA....AVVVA.',
    '.AAAAA....AAAAA.',
    '................',
    '................',
    '................',
  ],
};

const ICONS = {
  lance: [[
    '...............W',
    '..............WB',
    '.............WB.',
    '............SB..',
    '...........SS...',
    '..........SS....',
    '.........SS.....',
    '........SS......',
    '.......RR.......',
    '......RRRR......',
    '.....RRRRRR.....',
    '.....RRRRR......',
    '....GG.RR.......',
    '...GG...........',
    '..GG............',
    '.G..............',
  ], { W: '#f0f4fa', B: '#a8b0bc', S: '#d8c8a0', R: '#2a48a8', G: '#6a4426' }],
  longbow: [[
    '..........WWS...',
    '.........W..S...',
    '........W...S...',
    '.......W....S...',
    '......W.....S...',
    '.....W......S...',
    '.....W......S...',
    '....W.......S...',
    '....WL......S...',
    '....W.......S...',
    '.....W......S...',
    '.....W......S...',
    '......W.....S...',
    '.......W....S...',
    '........WW..S...',
    '..........WWS...',
  ], { W: '#8a5a30', L: '#e8c070', S: '#e8e0c8' }],
  fire_arrow: [[
    '............YO..',
    '...........YRO..',
    '..........YRY...',
    '.........GRY....',
    '........SG......',
    '.......SS.......',
    '......SS........',
    '.....SS.........',
    '....SS..........',
    '...SS...........',
    '..FS............',
    '.FFF............',
    'FF.F............',
    '................',
    '................',
    '................',
  ], { S: '#8a6a40', G: '#5a5a62', F: '#e8e0d0', Y: '#ffd040', O: '#ff8a1a', R: '#ff4a1a' }],
  fire_pot: [[
    '................',
    '.......Y........',
    '......YOY.......',
    '.....YORY.......',
    '......ORO.......',
    '.....CCCCC......',
    '......CcC.......',
    '....CCCCCCC.....',
    '...CCCCCCCCC....',
    '...CcCCCCCcC....',
    '...BBBBBBBBB....',
    '...CCCCCCCCC....',
    '....CcCCCcC.....',
    '.....CCCCC......',
    '................',
    '................',
  ], { C: '#b0603a', c: '#d08050', B: '#6a3a20', Y: '#ffd040', O: '#ff8a1a', R: '#ff4a1a' }],
  black_knight_helm: [[
    '.......RR.......',
    '......RRRR......',
    '.......RR.......',
    '....AAAAAAAA....',
    '...ABBBBBBBBA...',
    '...ABBBBBBBBA...',
    '...AEEEEEEEEA...',
    '...ABBBBEBBBA...',
    '...ABBBBEBBBA...',
    '...ABBBBEBBBA...',
    '...ABBBBBBBBA...',
    '...AAAAAAAAAA...',
    '................',
    '................',
    '................',
    '................',
  ], { A: '#101012', B: '#3a3c44', E: '#ff3a1a', R: '#b01414' }],
  crown: [[
    '................',
    '................',
    '................',
    '..G....G....G...',
    '..GG..GGG..GG...',
    '..GGG.GGG.GGG...',
    '..GGGGGGGGGGG...',
    '..GRGGBGGGRGG...',
    '..GGGGGGGGGGG...',
    '..YYYYYYYYYYY...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ], { G: '#e8b830', Y: '#b88a20', R: '#d01830', B: '#2a5ad8' }],
  hennin: [[
    '.............V..',
    '..........PP.V..',
    '.........PPP..V.',
    '........PPPp..V.',
    '.......PPPPp...V',
    '......PPPPpp...V',
    '.....PPPPPpp...V',
    '....PPPPPPpp...V',
    '...PPPPPPPPpp..V',
    '..GGGGGGGGGGG..V',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ], { P: '#f0a0c0', p: '#d07898', G: '#e8b830', V: '#f6e6ee' }],
  warhorse_barding: [[
    '................',
    '................',
    '...SS...........',
    '..SSSS..........',
    '..SSSSBBBBBBB...',
    '...BBBBBBBBBBB..',
    '...BBBGBBBBGBBB.',
    '...BBBGBBBBGBBB.',
    '...BGGGGGBGGGGB.',
    '...BBBGBBBBGBBB.',
    '...BBBGBBBBGBBB.',
    '...BBBBBBBBBBBB.',
    '...GGGGGGGGGGGG.',
    '................',
    '................',
    '................',
  ], { S: '#c8ced8', B: '#2a48a8', G: '#e8b830' }],
  royal_reward: [[
    '................',
    '......G..G......',
    '.....GGGGGG.....',
    '....GRGGGBGG....',
    '...BBBBBBBBBB...',
    '..BWWWWWWWWWWB..',
    '..BWWWWWWWWWWB..',
    '..BBBBBGGBBBBB..',
    '..BWWWWGGWWWWB..',
    '..BWWWWGGWWWWB..',
    '..BWWWWWWWWWWB..',
    '..BWWWWWWWWWWB..',
    '..BBBBBBBBBBBB..',
    '................',
    '................',
    '................',
  ], { B: '#5a3418', W: '#8a5a2a', G: '#e8b830', R: '#d01830' }],
  trebuchet: [[
    '..............S.',
    '.............SS.',
    '......W.....WW..',
    '......WW...W....',
    '.....WAWW.W.....',
    '.....WWAWW......',
    '....WWW.AW......',
    '....WW..WAA.....',
    '...WW....WAA....',
    '...WW.....WWA...',
    '..WW.......WW...',
    '..WW........WW..',
    '.WW..........WW.',
    'BBBBBBBBBBBBBBBB',
    'B..............B',
    '................',
  ], { W: '#7a5634', A: '#5e4024', B: '#4e341c', S: '#8a8a8a' }],
  catapult: [[
    '................',
    '................',
    '..SS............',
    '.SSSS...........',
    '.IIII...........',
    '..IWW...........',
    '....WW......P...',
    '.....WW.....P...',
    '......WW....P...',
    '.......WW...P...',
    '..BBBBBBWWBBBBB.',
    '..BBBBBBBBBBBBB.',
    '...OO.......OO..',
    '..O..O.....O..O.',
    '...OO.......OO..',
    '................',
  ], { W: '#7a5634', B: '#5e4024', P: '#6a4a2c', I: '#4a4c52', S: '#8a8a8a', O: '#3a2414' }],
  dragon_scale: [[
    '................',
    '................',
    '......RRRR......',
    '.....RrrrrR.....',
    '....RrrYYrrR....',
    '....RrYYYYrR....',
    '...RrrYYYYrrR...',
    '...RrrrYYrrrR...',
    '...RrrrrrrrrR...',
    '....RrrrrrrR....',
    '....RRrrrrRR....',
    '.....RRrrRR.....',
    '......RRRR......',
    '.......RR.......',
    '................',
    '................',
  ], { R: '#6a0e0a', r: '#b0201a', Y: '#e8b830' }],
  castle_kit: [[
    '................',
    '..G.G.G..G.G.G..',
    '..GGGGG..GGGGG..',
    '..GgggG..GgggG..',
    '..GgDgGGGGgDgG..',
    '..GgggGgggGgggG.',
    '..GggggggggggG..',
    '..GgggggDgggggG.',
    '..GggggDDDggggG.',
    '..GgggDDDDDgggG.',
    '..GgggDDDDDgggG.',
    '..GGGGGGGGGGGGG.',
    '..BBBBBBBBBBBBB.',
    '................',
    '................',
    '................',
  ], { G: '#8a8c90', g: '#a8aab0', D: '#3a2a1a', B: '#5a7a3a' }],
};

// ---------------------------------------------------------------- the items

/** What a Royal Reward holds: one roll of this (both editions). */
export const REWARD_LOOT = [
  { item: 'emerald', min: 2, max: 6, weight: 14 },
  { item: 'gold_ingot', min: 2, max: 5, weight: 10 },
  { item: 'golden_apple', min: 1, max: 2, weight: 8 },
  { item: 'medieval:fire_arrow', min: 8, max: 16, weight: 10 },
  { item: 'medieval:longsword', min: 1, max: 1, weight: 6 },
  { item: 'medieval:knights_sword', min: 1, max: 1, weight: 3 },
  { item: 'medieval:lance', min: 1, max: 1, weight: 4 },
  { item: 'medieval:knights_plate_helmet', min: 1, max: 1, weight: 3 },
  { item: 'medieval:knights_plate_boots', min: 1, max: 1, weight: 3 },
  { item: 'medieval:warhorse_barding', min: 1, max: 1, weight: 3 },
  { item: 'medieval:crown', min: 1, max: 1, weight: 1 },
  { item: 'diamond', min: 1, max: 2, weight: 3 },
];

/**
 * Swords: damage in hit points (fist included), like vanilla swords (iron 6, diamond 7).
 * `tier` is the vanilla material they are made like (durability, repair, enchanting).
 */
export const SWORDS = {
  longsword: { damage: 7, speed: -2.4, tier: 'iron', durability: 300 },
  knights_sword: { damage: 8, speed: -2.4, tier: 'diamond', durability: 1700 },
  great_sword: { damage: 11, speed: -3.0, tier: 'iron', durability: 450 },
  dragonslayer: { damage: 10, speed: -2.6, tier: 'diamond', durability: 2400 },
};

/** The lance: a little damage on foot; riding, more the faster the horse goes. */
export const LANCE = { damage: 4, speed: -3.2, durability: 250, perSpeed: 30, maxBonus: 16 };

/** The longbow shoots harder and further than a bow. */
export const LONGBOW = { durability: 480, damageBonus: 1.5 };

/** Fire arrows burn whatever they hit; they light flammable blocks (if mobGriefing allows). */
export const FIRE_ARROW = { damage: 5, burn: 5 };

/**
 * The 3D helmets, worn on the head (Bedrock attachable, Java item model): Bedrock player
 * pixels, the head is the box x -4..4, y 24..32, z -4..4, facing -z.
 */
const HELMETS = {
  black_knight_helm: {
    armor: 3,
    model: {
      bones: [{
        name: 'head', pivot: [0, 24, 0],
        cubes: [
          { origin: [-4.5, 23.5, -4.5], size: [9, 9, 9], mat: 'helm', marks: [{ face: 'front', x: 1, y: 3, w: 7, h: 1, color: '#ff3a1a' }, { face: 'front', x: 4, y: 5, w: 1, h: 3, color: '#ff3a1a' }] },
          { origin: [-1, 32.5, -2], size: [2, 3, 5], mat: 'plume' },
          { origin: [-1, 34.5, 1], size: [2, 2, 4], mat: 'plume' },
        ],
      }],
    },
    materials: {
      helm: { base: '#2a2c32', layers: [mottle(0.06)] },
      plume: { base: '#b01414', layers: [fur(0.12)] },
    },
  },
  crown: {
    armor: 1,
    model: {
      bones: [{
        name: 'head', pivot: [0, 24, 0],
        cubes: [
          { origin: [-4.5, 31, -4.5], size: [9, 2, 9], mat: 'gold' },
          { origin: [-4.5, 33, -4.5], size: [1, 2, 1], mat: 'gold' },
          { origin: [3.5, 33, -4.5], size: [1, 2, 1], mat: 'gold' },
          { origin: [-0.5, 33, -4.5], size: [1, 2, 1], mat: 'gold' },
          { origin: [-4.5, 33, 3.5], size: [1, 2, 1], mat: 'gold' },
          { origin: [3.5, 33, 3.5], size: [1, 2, 1], mat: 'gold' },
          { origin: [-0.5, 33, 3.5], size: [1, 2, 1], mat: 'gold' },
        ],
      }],
    },
    materials: { gold: { base: '#e8b830', layers: [mottle(0.08), region('#d01830', ({ face, i, j }) => face === 'front' && j === 0 && i % 4 === 1)] } },
  },
  hennin: {
    armor: 1,
    model: {
      bones: [{
        name: 'head', pivot: [0, 24, 0],
        cubes: [
          { origin: [-4.5, 31, -3.5], size: [9, 2, 8], mat: 'cone' },
          { origin: [-3, 33, -2], size: [6, 3, 6], mat: 'cone' },
          { origin: [-2.5, 36, -1], size: [5, 3, 5], mat: 'cone' },
          { origin: [-2, 39, 0], size: [4, 3, 4], mat: 'cone' },
          { origin: [-1.5, 42, 1], size: [3, 3, 3], mat: 'cone' },
          { origin: [-1, 45, 2], size: [2, 2, 2], mat: 'cone' },
          { origin: [-2, 26, 5], size: [4, 21, 0], mat: 'veil' },
        ],
      }],
    },
    materials: {
      cone: { base: '#f0a0c0', layers: [mottle(0.06), region('#e8b830', ({ j, fh, face }) => face !== 'top' && face !== 'bottom' && j === fh - 1)] },
      veil: '#fbeff4',
    },
  },
};

/** Armour sets: Knight's Plate (about diamond) and Squire's Mail (about iron). */
export const ARMOUR_SETS = {
  knights_plate: { A: '#3a3e48', B: '#c8ced8', V: '#e8b830', T: '#2a48a8', durability: [363, 528, 495, 429], protection: [3, 8, 6, 3], toughness: 2, repair: 'iron_ingot', enchant: 10 },
  squires_mail: { A: '#3a3c40', B: '#8a8e96', V: '#6a4426', T: '#7a1c22', durability: [165, 240, 225, 195], protection: [2, 6, 5, 2], toughness: 0, repair: 'iron_ingot', enchant: 12 },
};
const ARMOUR_PIECES = [
  ['helmet', 'slot.armor.head', 'armor_head', 'Helmet'],
  ['chestplate', 'slot.armor.chest', 'armor_torso', 'Chestplate'],
  ['leggings', 'slot.armor.legs', 'armor_legs', 'Leggings'],
  ['boots', 'slot.armor.feet', 'armor_feet', 'Boots'],
];
const SET_NAMES = { knights_plate: 'Knight’s Plate', squires_mail: 'Squire’s Mail' };

const sword = (id, name, icon) => ({ id, name, kind: 'sword', category: 'equipment', stack: 1, sword: SWORDS[id], icon });

export const items = [
  sword('longsword', 'Longsword', swordIcon({ len: 9 })),
  sword('knights_sword', 'Knight’s Sword', swordIcon({ blade: '#e8f4ff', guard: '#e8b830', grip: '#2a48a8', len: 10 })),
  sword('great_sword', 'Great Sword', swordIcon({ blade: '#b8bec8', guard: '#5a5e68', grip: '#2a1a10', len: 10, wide: true })),
  sword('dragonslayer', 'Dragonslayer', swordIcon({ blade: '#f0e0d0', guard: '#b0201a', grip: '#2a1a10', len: 10, wide: true })),
  { id: 'lance', name: 'Lance', kind: 'lance', category: 'equipment', stack: 1, lance: LANCE, icon: pixelIcon(...ICONS.lance) },
  { id: 'longbow', name: 'Longbow', kind: 'bow', category: 'equipment', stack: 1, bow: LONGBOW, icon: pixelIcon(...ICONS.longbow) },
  { id: 'fire_arrow', name: 'Fire Arrow', kind: 'arrow', category: 'equipment', stack: 64, arrow: FIRE_ARROW, icon: pixelIcon(...ICONS.fire_arrow) },
  ...Object.entries(ARMOUR_SETS).flatMap(([set, s]) => ARMOUR_PIECES.map(([piece, slot, enchant, suffix], k) => ({
    id: `${set}_${piece}`,
    kind: 'armor',
    name: `${SET_NAMES[set]} ${suffix}`,
    category: 'equipment',
    stack: 1,
    armor: { set, piece, slot, enchant, protection: s.protection[k], durability: s.durability[k], toughness: s.toughness, repair: s.repair, enchantValue: s.enchant },
    icon: pixelIcon(ARMOUR_SHAPES[piece], { A: s.A, B: s.B, V: s.V, T: s.T }),
  }))),
  ...Object.entries(HELMETS).map(([id, h]) => ({
    id, kind: 'helmet', category: 'equipment', stack: 1, helmet: h, icon: pixelIcon(...ICONS[id]),
    name: { black_knight_helm: 'Black Knight’s Helm', crown: 'Crown', hennin: 'Hennin' }[id],
  })),
  { id: 'warhorse_barding', name: 'Warhorse Barding', kind: 'barding', category: 'equipment', stack: 1, icon: pixelIcon(...ICONS.warhorse_barding) },
  { id: 'royal_reward', name: 'Royal Reward', kind: 'present', category: 'items', stack: 16, icon: pixelIcon(...ICONS.royal_reward) },
  { id: 'trebuchet', name: 'Trebuchet', kind: 'engine', category: 'equipment', stack: 1, icon: pixelIcon(...ICONS.trebuchet) },
  { id: 'catapult', name: 'Catapult', kind: 'engine', category: 'equipment', stack: 1, icon: pixelIcon(...ICONS.catapult) },
  { id: 'fire_pot', name: 'Fire Pot', kind: 'basic', category: 'equipment', stack: 16, icon: pixelIcon(...ICONS.fire_pot) },
  { id: 'dragon_scale', name: 'Dragon Scale', kind: 'basic', category: 'items', stack: 64, icon: pixelIcon(...ICONS.dragon_scale) },
  { id: 'castle_kit', name: 'Castle Tower Kit', kind: 'kit', category: 'items', stack: 16, icon: pixelIcon(...ICONS.castle_kit) },
];

export const itemById = Object.fromEntries(items.map((i) => [i.id, i]));

// ---------------------------------------------------------------- recipes

const ref = (name) => (name.includes(':') ? name : `minecraft:${name}`);
const own = (id) => `${NS}:${id}`;

const shaped = (id, pattern, key, { result = own(id), count = 1, name = id } = {}) => ({
  'minecraft:recipe_shaped': {
    description: { identifier: `${NS}:${name}` },
    tags: ['crafting_table'],
    pattern,
    key: Object.fromEntries(Object.entries(key).map(([k, v]) => [k, { item: ref(v) }])),
    result: { item: result, count },
  },
});

const shapeless = (id, ingredients, { result = own(id), count = 1, name = id } = {}) => ({
  'minecraft:recipe_shapeless': {
    description: { identifier: `${NS}:${name}` },
    tags: ['crafting_table'],
    ingredients: ingredients.map((i) => ({ item: ref(i) })),
    result: { item: result, count },
  },
});

export const recipes = [
  shaped('longsword', [' I ', ' I ', 'GSG'], { I: 'iron_ingot', G: 'gold_nugget', S: 'stick' }),
  shaped('knights_sword', [' D ', ' D ', 'GSG'], { D: 'diamond', G: 'gold_ingot', S: 'stick' }),
  shaped('great_sword', [' I ', ' B ', 'ISI'], { I: 'iron_ingot', B: 'iron_block', S: 'stick' }),
  shaped('dragonslayer', [' S ', 'SKS', ' S '], { S: own('dragon_scale'), K: own('knights_sword') }),
  shaped('lance', ['  I', ' S ', 'W  '], { I: 'iron_ingot', S: 'stick', W: 'blue_wool' }),
  shapeless('longbow', ['bow', 'string', 'stick', 'stick']),
  shaped('fire_arrow', ['C', 'A'], { C: 'coal', A: 'arrow' }, { count: 4 }),
  shaped('fire_arrow', ['C', 'A'], { C: 'charcoal', A: 'arrow' }, { count: 4, name: 'fire_arrow_charcoal' }),
  shaped('knights_plate_helmet', ['IGI', 'I I'], { I: 'iron_ingot', G: 'gold_ingot' }),
  shaped('knights_plate_chestplate', ['I I', 'IBI', 'III'], { I: 'iron_ingot', B: 'blue_wool' }),
  shaped('knights_plate_leggings', ['IGI', 'I I', 'I I'], { I: 'iron_ingot', G: 'gold_ingot' }),
  shaped('knights_plate_boots', ['G G', 'I I'], { I: 'iron_ingot', G: 'gold_ingot' }),
  shaped('squires_mail_helmet', ['CCC', 'C C'], { C: 'chain' }),
  shaped('squires_mail_chestplate', ['C C', 'CRC', 'CCC'], { C: 'chain', R: 'red_wool' }),
  shaped('squires_mail_leggings', ['CCC', 'C C', 'C C'], { C: 'chain' }),
  shaped('squires_mail_boots', ['C C', 'C C'], { C: 'chain' }),
  shaped('crown', ['G G', 'GEG'], { G: 'gold_ingot', E: 'emerald' }),
  shaped('hennin', [' P ', 'PWP'], { P: 'pink_wool', W: 'white_wool' }),
  shaped('warhorse_barding', ['  I', 'BBB', 'GBG'], { I: 'iron_ingot', B: 'blue_wool', G: 'gold_ingot' }),
  shaped('trebuchet', ['LLR', ' L ', 'PCP'], { L: 'oak_log', R: 'lead', P: 'oak_planks', C: 'cobblestone' }),
  shaped('catapult', ['  S', 'PLP', 'W W'], { S: 'string', L: 'oak_log', P: 'oak_planks', W: 'oak_slab' }),
  shaped('fire_pot', [' C ', 'BFB', ' B '], { C: 'coal', B: 'brick', F: 'fire_charge' }, { count: 2 }),
  shaped('castle_kit', ['SSS', 'SDS', 'SSS'], { S: own('castle_stone'), D: 'wooden_door' }),
  shaped('castle_stone', ['SS', 'SS'], { S: 'stone_bricks' }, { count: 4 }),
  shaped('castle_flagstones', ['SS'], { S: own('castle_stone') }, { count: 2 }),
  shaped('portcullis', ['I I', 'III', 'I I'], { I: 'iron_bars' }, { count: 2 }),
  shaped('throne', ['G  ', 'PRP', 'P P'], { G: 'gold_ingot', P: 'dark_oak_planks', R: 'red_wool' }),
  shaped('heraldic_shield', ['BGB', 'BBB', ' B '], { B: 'blue_wool', G: 'gold_ingot' }),
];

// ---------------------------------------------------------------- Bedrock

/** Bedrock item JSON. */
export function buildItem(item) {
  const c = {
    'minecraft:icon': `${NS}_${item.id}`,
    'minecraft:display_name': { value: `item.${NS}:${item.id}.name` },
    'minecraft:max_stack_size': item.stack ?? 64,
  };
  if (item.kind === 'sword' || item.kind === 'lance') {
    const w = item.sword ?? item.lance;
    c['minecraft:hand_equipped'] = { value: true };
    c['minecraft:damage'] = { value: w.damage - 1 };
    c['minecraft:durability'] = { max_durability: w.durability };
    c['minecraft:enchantable'] = { slot: 'sword', value: w.tier === 'diamond' ? 10 : 14 };
    c['minecraft:repairable'] = { repair_items: [{ items: [w.tier === 'diamond' ? 'minecraft:diamond' : 'minecraft:iron_ingot'], repair_amount: Math.round(w.durability / 4) }] };
    c['minecraft:can_destroy_in_creative'] = { value: false };
  }
  if (item.kind === 'bow') {
    c['minecraft:hand_equipped'] = { value: true };
    c['minecraft:durability'] = { max_durability: item.bow.durability };
    c['minecraft:enchantable'] = { slot: 'bow', value: 1 };
    c['minecraft:use_animation'] = 'bow';
    c['minecraft:use_modifiers'] = { use_duration: 3600, movement_modifier: 0.35 };
    c['minecraft:shooter'] = {
      ammunition: [
        { item: `${NS}:fire_arrow`, use_offhand: true, search_inventory: true, use_in_creative: true },
        { item: 'minecraft:arrow', use_offhand: true, search_inventory: true, use_in_creative: true },
      ],
      max_draw_duration: 1.0,
      scale_power_by_draw_duration: true,
      charge_on_draw: false,
    };
  }
  if (item.kind === 'arrow') {
    c['minecraft:projectile'] = { projectile_entity: `${NS}:fire_arrow`, minimum_critical_power: 1.25 };
  }
  if (item.kind === 'present' || item.kind === 'kit') {
    // Opened (reward) or built (kit) by the script when used.
    c['minecraft:cooldown'] = { category: `${NS}_${item.id}`, duration: 0.5 };
  }
  if (item.kind === 'barding') {
    // Put on a tame warhorse by using it on the horse (scripts/warhorse.js).
    c['minecraft:cooldown'] = { category: `${NS}_barding`, duration: 0.5 };
  }
  if (item.kind === 'helmet') {
    c['minecraft:wearable'] = { slot: 'slot.armor.head', protection: item.helmet.armor };
  }
  if (item.kind === 'armor') {
    const a = item.armor;
    c['minecraft:wearable'] = { slot: a.slot, protection: a.protection };
    c['minecraft:durability'] = { max_durability: a.durability };
    c['minecraft:repairable'] = { repair_items: [{ items: [ref(a.repair)], repair_amount: Math.round(a.durability / 4) }] };
    c['minecraft:enchantable'] = { slot: a.enchant, value: a.enchantValue };
  }
  if (item.kind === 'engine') {
    c['minecraft:entity_placer'] = { entity: `${NS}:${item.id}` };
  }
  return {
    format_version: '1.21.90',
    'minecraft:item': {
      description: { identifier: `${NS}:${item.id}`, menu_category: { category: item.category ?? 'items' } },
      components: c,
    },
  };
}

/**
 * Armour textures in the vanilla humanoid layout (64x32): layer 1 for helmet,
 * chestplate and boots, layer 2 for leggings. Knight's Plate is polished steel with a
 * royal-blue tabard and a golden cross; Squire's Mail is grey chain with a red surcoat.
 */
export function armorTexture(set, layer) {
  const png = new PNG({ width: 64, height: 32 });
  png.data.fill(0);
  const s = ARMOUR_SETS[set];
  const put = (x, y, c) => png.data.set(hex(c), (y * 64 + x) * 4);
  const box = (u, v, w, h, d, paint) => {
    // Box UV: top/bottom, then right, front, left, back.
    for (let x = 0; x < 2 * (w + d); x++)
      for (let y = 0; y < d + h; y++) {
        const top = y < d;
        if (top && (x < d || x >= d + 2 * w)) continue;
        let face, i, j;
        if (top) {
          face = x < d + w ? 'top' : 'bottom';
          i = (x - d) % w;
          j = y;
        } else {
          j = y - d;
          if (x < d) [face, i] = ['right', x];
          else if (x < d + w) [face, i] = ['front', x - d];
          else if (x < 2 * d + w) [face, i] = ['left', x - d - w];
          else [face, i] = ['back', x - 2 * d - w];
        }
        const c = paint(face, i, j, w, h);
        if (c) put(u + x, v + y, c);
      }
  };
  const mail = set === 'squires_mail';
  const metal = (face, i, j) => (mail
    ? css(shade(hex(s.B), (i + j) % 2 ? 0.82 : 1.05))
    : css(shade(hex(s.B), 0.94 + (((i * 7 + j * 13) % 5) / 40) + (face === 'front' ? 0.06 : 0))));
  const tabard = (face, i, j, w) => {
    if (face !== 'front' && face !== 'back') return null;
    if (!mail && (i === w / 2 - 1 || i === w / 2 || j === 4)) return s.V;
    return css(shade(hex(s.T), 0.95 + ((i + j) % 3) / 30));
  };
  if (layer === 1) {
    box(0, 0, 8, 8, 8, (face, i, j) => {
      if (face === 'front' && !mail && j === 3 && i >= 1 && i <= 6) return '#101012';
      if (face === 'front' && !mail && j >= 4 && i >= 3 && i <= 4) return '#101012';
      if (face === 'front' && mail && j >= 2 && i >= 1 && i <= 6) return null;
      return metal(face, i, j);
    });
    box(16, 16, 8, 12, 4, (face, i, j, w) => (j >= 2 && j < 11 ? tabard(face, i, j, w) ?? metal(face, i, j) : j === 11 ? s.A : metal(face, i, j)));
    box(40, 16, 4, 12, 4, (face, i, j) => (j === 3 ? s.A : j < 9 ? metal(face, i, j) : null));
    box(0, 16, 4, 12, 4, (face, i, j) => (j >= 8 ? (j === 8 ? s.A : metal(face, i, j)) : null));
  } else {
    box(0, 16, 4, 12, 4, (face, i, j) => (j < 9 ? (j === 4 ? s.A : metal(face, i, j)) : null));
    box(16, 16, 8, 12, 4, (face, i, j) => (j >= 8 ? (j === 8 ? s.A : metal(face, i, j)) : null));
  }
  return PNG.sync.write(png);
}

export const ARMOUR_SET_IDS = Object.keys(ARMOUR_SETS);

/** Bedrock attachable that draws a worn armour piece with the vanilla armour geometry. */
export function armorAttachable(item) {
  const part = { 'slot.armor.head': ['helmet', 'helmet'], 'slot.armor.chest': ['chestplate', 'chest'], 'slot.armor.legs': ['leggings', 'leg'], 'slot.armor.feet': ['boots', 'boot'] }[item.armor.slot];
  const layer = item.armor.slot === 'slot.armor.legs' ? 2 : 1;
  return {
    format_version: '1.10.0',
    'minecraft:attachable': {
      description: {
        identifier: `${NS}:${item.id}`,
        materials: { default: 'armor', enchanted: 'armor_enchanted' },
        textures: { default: `textures/models/armor/${NS}_${item.armor.set}_${layer}`, enchanted: 'textures/misc/enchanted_item_glint' },
        geometry: { default: `geometry.humanoid.armor.${part[0]}` },
        scripts: { parent_setup: `variable.${part[1]}_layer_visible = 0.0;` },
        render_controllers: ['controller.render.armor'],
      },
    },
  };
}
