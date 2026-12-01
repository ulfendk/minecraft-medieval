// The folk of the castles: knights in shining armour and the Black Knights who
// raid at night, the archers on the walls and the raiders' archers with their
// fire arrows, the King on his throne, the Princess in her tower, the great
// warhorses the knights ride – and the dragons on their hoards of gold.
import { beingAnims, monsterAnims, quadAnims } from '../lib/anim.mjs';
import { addCubes, giant, helm, hold, horn, humanoid, shield } from '../lib/giant.mjs';
import { eyes, frontEyes, legs4 } from '../lib/parts.mjs';
import { fur, gradient, mottle, region, spots, stripes, underside } from '../lib/texture.mjs';

/** Something that glows (the Black Knight's eyes behind his visor). */
export const glow = (color) => ({ base: color, glow: true, shading: 0 });

const SKIN = '#e8bc98';
const STEEL = '#b8bec8';
const GOLD = '#e8b830';
const ROYAL = '#2a48a8';
const DARK_STEEL = '#2a2c32';


/** Polished plate: light steel with a soft shine running down it. */
const steel = (base = STEEL) => ({ base, layers: [mottle(0.05), gradient('#eef2f8', { axis: 1, from: 30, to: 14 })] });
/** Wood of bows and staves. */
const WOOD = { base: '#7a5230', layers: [stripes('#5a3a20', { axis: 2, period: 3, width: 0.25, warp: 0.5 })] };

/** A cross on a tabard or a shield: true for texels in the bars. */
const cross = (cx, cy, arm = 1) => ({ p, face }) => face !== 'top' && face !== 'bottom' && (Math.abs(p[0] - cx) < arm || Math.abs(p[1] - cy) < arm);

// ---------------------------------------------------------------- knights

/** A knight in full plate: a great helm with a plume, a tabard, a shield and a sword. */
function knightModel({ great = false, plume = true } = {}) {
  const m = humanoid({ scale: 1.05, headMarks: frontEyes(8, { gap: 2, down: 3, color: '#2a2a3a' }) });
  helm(m, { plume, slit: great ? '#ff3a1a' : '#101012', glow: great });
  const { hipY, bodyTop, chestTop } = m.at;
  // The tabard over the plate: hanging down front and back below the belt.
  addCubes(m, 'body', [
    { origin: [-4.5, hipY - 7, -2.6], size: [9, 7, 1], mat: 'tabard' },
    { origin: [-4.5, hipY - 7, 1.6], size: [9, 7, 1], mat: 'tabard' },
    { origin: [-4.5, hipY - 1, -2.5], size: [9, 1, 5], mat: 'belt' },
  ]);
  addCubes(m, 'chest', [{ origin: [-4.5, bodyTop - 2, -2.6], size: [9, chestTop - bodyTop + 2, 1], mat: 'tabard' }]);
  // Pauldrons on the shoulders.
  for (const side of ['l', 'r']) {
    const arm = m.bones.find((b) => b.name === `arm_${side}`);
    const c = arm.cubes[0];
    arm.cubes.push({ origin: [c.origin[0] - 0.5, c.origin[1] + c.size[1] - 4, c.origin[2] - 0.5], size: [c.size[0] + 1, 3, c.size[2] + 1], mat: 'plate' });
  }
  hold(m, 'sword', { length: great ? 16 : 12, wide: great });
  if (!great) shield(m);
  return m;
}

const knightMaterials = ({ tabard, trim, plate, helmColor, plume }) => ({
  head: SKIN,
  helm: steel(helmColor),
  plume: { base: plume, layers: [fur(0.12)] },
  body: steel(plate),
  plate: steel(plate),
  limb: steel(plate),
  hand: { base: '#4a3a2a', layers: [mottle(0.1)] },
  foot: steel(plate),
  tabard: { base: tabard, layers: [mottle(0.06, { scale: 2 }), region(trim, cross(0, 18.5, 1)), region(trim, ({ j, fh, face }) => face !== 'top' && j === fh - 1)] },
  belt: { base: '#4a2e1a', layers: [region(GOLD, ({ p }) => Math.abs(p[0]) < 1)] },
  grip: '#3a2414',
  guard: { base: GOLD, layers: [mottle(0.08)] },
  blade: { base: '#d8dee8', layers: [gradient('#ffffff', { axis: 2, from: -20, to: -40 })] },
  shield: { base: tabard, layers: [region(trim, ({ p, face }) => (face === 'left' || face === 'right') && (Math.abs(p[2]) < 1 || Math.abs(p[1] - 14) < 1)), region('#d8dee8', ({ i, j, fw, fh, face }) => (face === 'left' || face === 'right') && (i === 0 || i === fw - 1 || j === 0))] },
});

const knightBody = knightModel();
export const knight = {
  id: 'knight',
  name: 'Knight',
  kind: 'companion',
  size: [0.7, 2.0],
  health: 40,
  speed: 0.25,
  attack: 7,
  armor: 10,
  knockbackResistance: 0.4,
  followRange: 20,
  xp: 8,
  // Pay a knight in gold and he serves you: he follows you, sits when told to and fights for you.
  tame: { items: ['gold_ingot'], chance: 0.34 },
  hunts: ['monster'],
  resident: true,
  traits: {},
  spawn: [{ biomes: ['plains', 'meadow'], placement: 'day', weight: 2, group: [1, 2] }],
  loot: [{ item: 'iron_ingot', min: 0, max: 2 }, { item: 'medieval:longsword', min: 1, max: 1, chance: 0.08 }],
  sounds: { ambient: 'mob.vindicator.idle', hurt: 'mob.irongolem.hit', death: 'mob.vindicator.death', step: 'step.stone', pitch: [0.9, 1.0], interval: 18 },
  egg: [STEEL, ROYAL],
  model: knightBody,
  materials: knightMaterials({ tabard: ROYAL, trim: GOLD, plate: STEEL, helmColor: STEEL, plume: '#3a6ae8' }),
  anims: beingAnims(knightBody, { hold: true, slash: true, swing: 22, walkLength: 1.1, runLength: 0.7 }),
};

// The Black Knight: black plate from head to foot, a blood-red plume, red eyes glowing
// behind the visor and a great two-handed sword. He rides out at night with his raiders.
const blackBody = knightModel({ great: true });
export const blackKnight = {
  id: 'black_knight',
  name: 'Black Knight',
  kind: 'hostile',
  size: [0.7, 2.0],
  health: 50,
  speed: 0.24,
  attack: 9,
  armor: 14,
  knockbackResistance: 0.6,
  followRange: 24,
  xp: 15,
  traits: {},
  spawn: [{ biomes: ['plains', 'forest', 'meadow', 'savanna'], placement: 'night', weight: 4, group: [1, 2] }],
  loot: [
    { item: 'iron_ingot', min: 1, max: 3 },
    { item: 'medieval:great_sword', min: 1, max: 1, chance: 0.06 },
    { item: 'medieval:black_knight_helm', min: 1, max: 1, chance: 0.08 },
    { item: 'medieval:knights_plate_chestplate', min: 1, max: 1, chance: 0.04 },
  ],
  sounds: { ambient: 'mob.vindicator.idle', hurt: 'mob.irongolem.hit', death: 'mob.vindicator.death', step: 'step.stone', pitch: [0.6, 0.7], interval: 14 },
  egg: [DARK_STEEL, '#c01818'],
  model: blackBody,
  materials: {
    ...knightMaterials({ tabard: '#1a1a1e', trim: '#a01818', plate: DARK_STEEL, helmColor: DARK_STEEL, plume: '#b01414' }),
    helm: { base: DARK_STEEL, layers: [mottle(0.06), gradient('#4a4e58', { axis: 1, from: 30, to: 20 })] },
    blade: { base: '#9aa0aa', layers: [gradient('#d0d4dc', { axis: 2, from: -20, to: -44 })] },
    guard: '#5a5e68',
  },
  anims: beingAnims(blackBody, { hold: true, slash: true, swing: 20, walkLength: 1.2, runLength: 0.75 }),
};

// ---------------------------------------------------------------- archers

/** An archer in a hood and a jerkin with a quiver on the back, bow raised. */
function archerModel({ masked = false } = {}) {
  const m = humanoid({
    headMarks: [
      ...frontEyes(8, { gap: 2, down: 3, color: masked ? '#ff6a1a' : '#3a2a1a', glow: masked }),
      ...(masked ? [{ face: 'front', x: 1, y: 5, w: 6, h: 3, color: '#1e1e22' }] : [{ face: 'front', x: 3, y: 5, w: 2, h: 1, color: '#a8705a' }]),
    ],
  });
  const { headBottom, headFront, headTop, bodyTop, hipY } = m.at;
  addCubes(m, 'head', [
    // The hood, open at the face, with a point at the back.
    { origin: [-4.5, headTop - 1.5, headFront - 0.5], size: [9, 2, 9], mat: 'hood' },
    { origin: [-4.5, headBottom, headFront + 1], size: [1, 7, 7], mat: 'hood' },
    { origin: [3.5, headBottom, headFront + 1], size: [1, 7, 7], mat: 'hood' },
    { origin: [-4.5, headBottom - 1, headFront + 7.5], size: [9, 8, 1], mat: 'hood' },
    { origin: [-1.5, headTop - 1, headFront + 8], size: [3, 2, 3], mat: 'hood' },
  ]);
  addCubes(m, 'chest', [
    // A quiver of arrows across the back.
    { origin: [-3, bodyTop, 2], size: [3, 8, 2], mat: 'quiver' },
    { origin: [-2.5, bodyTop + 8, 2.5], size: [2, 2, 1], mat: 'fletch' },
  ]);
  addCubes(m, 'body', [{ origin: [-4.5, hipY - 4, -2.5], size: [9, 4, 5], mat: 'jerkin' }]);
  hold(m, 'bow');
  return m;
}

const archerMaterials = ({ hood, jerkin, leg }) => ({
  head: SKIN,
  hood: { base: hood, layers: [mottle(0.1, { scale: 2 }), fur(0.05)] },
  body: { base: jerkin, layers: [mottle(0.1, { scale: 2 }), region('#3a2414', ({ p }) => Math.abs(p[1] - 14) < 0.6)] },
  jerkin: { base: jerkin, layers: [mottle(0.1, { scale: 2 })] },
  limb: { base: leg, layers: [mottle(0.08, { scale: 2 }), region(jerkin, ({ p }) => p[1] > 13)] },
  hand: { base: '#6a4a2a', layers: [mottle(0.1)] },
  foot: '#3a2414',
  quiver: { base: '#6a4426', layers: [stripes('#4a2e1a', { axis: 1, period: 3, width: 0.2, warp: 0 })] },
  fletch: '#e8e0d0',
  bow: WOOD,
  string: '#e8e0c8',
});

const archerBody = archerModel();
export const castleArcher = {
  id: 'castle_archer',
  name: 'Castle Archer',
  kind: 'neutral',
  size: [0.6, 1.9],
  health: 24,
  speed: 0.25,
  attack: 3,
  followRange: 24,
  xp: 5,
  // Shoots fire arrows at monsters and raiders from the castle walls.
  weapon: { type: 'bow', interval: [1.6, 2.6], range: 20 },
  hunts: ['monster'],
  resident: true,
  traits: {},
  spawn: [],
  loot: [{ item: 'arrow', min: 1, max: 4 }, { item: 'medieval:fire_arrow', min: 0, max: 2 }],
  sounds: { ambient: 'mob.villager.idle', hurt: 'mob.villager.hit', death: 'mob.villager.death', step: 'step.cloth', pitch: [0.9, 1.05], interval: 20 },
  egg: ['#2e5a2a', '#7a5230'],
  model: archerBody,
  materials: archerMaterials({ hood: '#2e5a2a', jerkin: '#4a6a2a', leg: '#5a4a32' }),
  anims: beingAnims(archerBody, { hold: true, shoot: true, swing: 26 }),
};

const raiderBody = archerModel({ masked: true });
export const raiderArcher = {
  id: 'raider_archer',
  name: 'Raider Archer',
  kind: 'hostile',
  size: [0.6, 1.9],
  health: 22,
  speed: 0.27,
  attack: 3,
  followRange: 24,
  xp: 7,
  weapon: { type: 'bow', interval: [1.8, 3.0], range: 18 },
  traits: {},
  spawn: [{ biomes: ['plains', 'forest', 'meadow', 'savanna'], placement: 'night', weight: 5, group: [1, 3] }],
  loot: [{ item: 'arrow', min: 0, max: 3 }, { item: 'medieval:fire_arrow', min: 1, max: 3 }, { item: 'medieval:longbow', min: 1, max: 1, chance: 0.06 }],
  sounds: { ambient: 'mob.pillager.idle', hurt: 'mob.pillager.hurt', death: 'mob.pillager.death', step: 'step.cloth', pitch: [0.9, 1.0], interval: 14 },
  egg: ['#2a2428', '#e05a1a'],
  model: raiderBody,
  materials: archerMaterials({ hood: '#26222a', jerkin: '#3a2a2e', leg: '#2a2424' }),
  anims: beingAnims(raiderBody, { hold: true, shoot: true, swing: 26 }),
};

// ---------------------------------------------------------------- the royal family

// The Princess: long golden hair, a rose-pink gown with a golden girdle, and a tall
// pointed hennin with a veil streaming from its tip. Bring her flowers and she gives you
// a golden apple – and golden apples win the heart of a warhorse.
const princessBody = humanoid({
  scale: 0.95,
  headMarks: [
    ...frontEyes(8, { gap: 2, down: 3, color: '#3a6ab8' }),
    { face: 'front', x: 1, y: 5, w: 1, h: 1, color: '#f0a0a0' },
    { face: 'front', x: 6, y: 5, w: 1, h: 1, color: '#f0a0a0' },
    { face: 'front', x: 3, y: 6, w: 2, h: 1, color: '#d06a7a' },
  ],
});
{
  const { headBottom, headFront, headTop, hipY, bodyTop } = princessBody.at;
  addCubes(princessBody, 'head', [
    // Long hair down the back and the sides.
    { origin: [-4.5, headBottom - 6, headFront + 6], size: [9, 14, 2], mat: 'hair' },
    { origin: [-4.5, headBottom + 2, headFront], size: [1, 6, 7], mat: 'hair' },
    { origin: [3.5, headBottom + 2, headFront], size: [1, 6, 7], mat: 'hair' },
    { origin: [-4, headTop - 1, headFront], size: [8, 1, 8], mat: 'hair' },
    // The hennin: a tall cone leaning back, with a veil from its tip.
    { origin: [-4, headTop, headFront + 1], size: [8, 2, 7], mat: 'hennin' },
    { origin: [-3, headTop + 2, headFront + 2], size: [6, 3, 6], mat: 'hennin' },
    { origin: [-2.5, headTop + 5, headFront + 3], size: [5, 3, 5], mat: 'hennin' },
    { origin: [-2, headTop + 8, headFront + 4], size: [4, 3, 4], mat: 'hennin' },
    { origin: [-1.5, headTop + 11, headFront + 5], size: [3, 3, 3], mat: 'hennin' },
    { origin: [-1, headTop + 14, headFront + 6], size: [2, 2, 2], mat: 'hennin' },
    { origin: [-0.5, headTop + 13, headFront + 8], size: [1, 1, 3], mat: 'veil' },
    { origin: [-2, headBottom - 2, headFront + 10.5], size: [4, headTop - headBottom + 15, 0], mat: 'veil' },
  ]);
  // The gown: a bodice and a wide skirt to the ground.
  addCubes(princessBody, 'body', [
    { origin: [-5, 0.5, -4], size: [10, hipY - 5, 8], mat: 'skirt' },
    { origin: [-4.5, hipY - 5, -3.5], size: [9, 5, 7], mat: 'skirt' },
    { origin: [-4.5, hipY - 1, -2.5], size: [9, 1, 5], mat: 'girdle' },
  ]);
  addCubes(princessBody, 'chest', [{ origin: [-4.2, bodyTop - 2, -2.2], size: [8, 3, 1], mat: 'girdle' }]);
}

export const princess = {
  id: 'princess',
  name: 'Princess',
  kind: 'passive',
  size: [0.6, 2.3],
  health: 30,
  speed: 0.22,
  attack: 0,
  followRange: 16,
  xp: 5,
  power: 'gift',
  resident: true,
  // Flowers for a golden apple, at most once a minute.
  gift: { wants: ['poppy', 'dandelion', 'cornflower', 'oxeye_daisy', 'azure_bluet', 'allium', 'lily_of_the_valley', 'blue_orchid', 'red_tulip', 'pink_tulip', 'white_tulip', 'orange_tulip', 'rose_bush', 'peony', 'lilac', 'sunflower'], gives: 'golden_apple', cooldown: 60, message: 'gift_princess' },
  traits: { noFall: true },
  spawn: [],
  loot: [{ item: 'golden_apple', min: 0, max: 1 }],
  sounds: { ambient: 'mob.villager.idle', hurt: 'mob.villager.hit', death: 'mob.villager.death', step: 'step.cloth', pitch: [1.4, 1.55], interval: 16 },
  egg: ['#e88aa8', GOLD],
  model: princessBody,
  materials: {
    head: SKIN,
    hair: { base: '#f0c850', layers: [stripes('#d0a030', { axis: 0, period: 2, width: 0.35, warp: 0.5 })] },
    hennin: { base: '#f0a0c0', layers: [mottle(0.06), region(GOLD, ({ j, fh, face }) => face !== 'top' && face !== 'bottom' && j === fh - 1)] },
    veil: { base: '#fbeff4', layers: [mottle(0.04)] },
    skirt: { base: '#e87aa0', layers: [mottle(0.06, { scale: 2 }), stripes('#d0608a', { axis: 0, period: 3, width: 0.2, warp: 0.3 }), region(GOLD, ({ p }) => p[1] < 1.5)] },
    girdle: { base: GOLD, layers: [region('#d02060', ({ p }) => Math.abs(p[0]) < 0.6)] },
    body: { base: '#e87aa0', layers: [mottle(0.06, { scale: 2 })] },
    limb: { base: '#f4a8c4', layers: [mottle(0.05), region(SKIN, ({ p }) => p[1] < 10)] },
    hand: SKIN,
    foot: '#d02060',
  },
  anims: beingAnims(princessBody, { swing: 12, walkLength: 1.0, runLength: 0.65 }),
};

// The King: a grey beard, a golden crown set with jewels, a long red robe trimmed with
// ermine and a golden sceptre. Bring him gold and he rewards your service.
const kingBody = humanoid({
  scale: 1.05,
  headMarks: [...frontEyes(8, { gap: 2, down: 3, color: '#3a2a2a' })],
});
{
  const { headBottom, headFront, headTop, hipY, bodyTop, chestTop } = kingBody.at;
  addCubes(kingBody, 'head', [
    // Beard and moustache.
    { origin: [-4, headBottom - 3, headFront - 1], size: [8, 7, 2], mat: 'beard' },
    { origin: [-3, headBottom - 5, headFront - 1], size: [6, 2, 2], mat: 'beard' },
    { origin: [-4.5, headBottom + 2, headFront + 1], size: [1, 5, 7], mat: 'beard' },
    { origin: [3.5, headBottom + 2, headFront + 1], size: [1, 5, 7], mat: 'beard' },
    { origin: [-4.5, headBottom + 1, headFront + 7], size: [9, 6, 1], mat: 'beard' },
    // The crown: a golden band with points and a red cap inside.
    { origin: [-4.5, headTop - 1, headFront - 0.5], size: [9, 3, 9], mat: 'crown' },
    { origin: [-3.5, headTop + 1, headFront + 0.5], size: [7, 2, 7], mat: 'velvet' },
    { origin: [-4.5, headTop + 2, headFront - 0.5], size: [1, 2, 1], mat: 'crown' },
    { origin: [3.5, headTop + 2, headFront - 0.5], size: [1, 2, 1], mat: 'crown' },
    { origin: [-0.5, headTop + 2, headFront - 0.5], size: [1, 2, 1], mat: 'crown' },
    { origin: [-4.5, headTop + 2, headFront + 7.5], size: [1, 2, 1], mat: 'crown' },
    { origin: [3.5, headTop + 2, headFront + 7.5], size: [1, 2, 1], mat: 'crown' },
    { origin: [-0.5, headTop + 3, headFront + 3.5], size: [1, 2, 1], mat: 'crown' },
  ]);
  addCubes(kingBody, 'body', [
    // The robe to the ground, open a little at the front, and its ermine hem.
    { origin: [-5, 1, -3.5], size: [10, hipY - 2, 7], mat: 'robe' },
    { origin: [-5.5, 0.2, -4], size: [11, 2, 8], mat: 'ermine' },
    { origin: [-4.5, hipY - 1, -2.6], size: [9, 1, 5], mat: 'girdle' },
  ]);
  addCubes(kingBody, 'chest', [
    // An ermine cape over the shoulders.
    { origin: [-5, chestTop - 3, -2.8], size: [10, 3, 6], mat: 'ermine' },
    { origin: [-4.5, bodyTop - 2, 2], size: [9, chestTop - bodyTop - 1, 1], mat: 'robe' },
  ]);
  hold(kingBody, 'staff', { length: 14 });
}

export const king = {
  id: 'king',
  name: 'King',
  kind: 'passive',
  size: [0.7, 2.0],
  health: 40,
  speed: 0.2,
  attack: 0,
  followRange: 16,
  xp: 10,
  power: 'gift',
  resident: true,
  // A gold ingot for a Royal Reward (once a minute).
  gift: { wants: ['gold_ingot'], gives: 'medieval:royal_reward', cooldown: 60, message: 'gift_king' },
  traits: { noFall: true },
  spawn: [],
  loot: [{ item: 'gold_ingot', min: 1, max: 4 }, { item: 'medieval:crown', min: 1, max: 1, chance: 0.5 }],
  sounds: { ambient: 'mob.villager.idle', hurt: 'mob.villager.hit', death: 'mob.villager.death', step: 'step.cloth', pitch: [0.7, 0.8], interval: 18 },
  egg: ['#b01c26', GOLD],
  model: kingBody,
  materials: {
    head: SKIN,
    beard: { base: '#c8c4bc', layers: [fur(0.08), stripes('#a8a49c', { axis: 0, period: 2, width: 0.3, warp: 0.5 })] },
    crown: { base: GOLD, layers: [mottle(0.08), region('#d01830', ({ i, j, face }) => face === 'front' && j === 1 && i % 3 === 1), region('#2a5ad8', ({ i, j, face }) => (face === 'left' || face === 'right') && j === 1 && i % 3 === 1)] },
    velvet: '#a01020',
    robe: { base: '#b01c26', layers: [mottle(0.06, { scale: 2 }), stripes('#901620', { axis: 0, period: 3, width: 0.2, warp: 0.3 })] },
    ermine: { base: '#f6f4ee', layers: [fur(0.06), spots('#1a1a1a', { size: 3, radius: 0.12 })] },
    girdle: GOLD,
    body: { base: '#b01c26', layers: [mottle(0.06)] },
    limb: { base: '#b01c26', layers: [mottle(0.06), region('#f6f4ee', ({ p }) => p[1] > 12 && p[1] < 14)] },
    hand: SKIN,
    foot: '#4a1a1a',
    staff: { base: GOLD, layers: [mottle(0.08)] },
    tip: { base: '#d01830', glow: false, layers: [region(GOLD, ({ j }) => j === 0)] },
  },
  anims: beingAnims(kingBody, { hold: true, swing: 14, walkLength: 1.3, runLength: 0.9 }),
};

// ---------------------------------------------------------------- the warhorse

/**
 * A destrier: a big, heavy horse with feathered hooves, a long mane and tail and a
 * saddle. `barding` adds the caparison (a cloth in the knight's colours down to its
 * knees) and a steel chanfron over its face, as bones that are shown only when it wears them.
 */
export function horse() {
  const bones = [
    { name: 'root', pivot: [0, 0, 0] },
    {
      name: 'body', parent: 'root', pivot: [0, 20, 0],
      cubes: [
        { origin: [-6, 15, -12], size: [12, 11, 25], mat: 'hide' },
        // The saddle and its stirrup straps.
        { origin: [-4.5, 25.5, -4], size: [9, 2, 9], mat: 'saddle' },
        { origin: [-4.5, 28, 3], size: [9, 1, 2], mat: 'saddle' },
        { origin: [-6.4, 17, -1], size: [1, 9, 1], mat: 'strap' },
        { origin: [5.4, 17, -1], size: [1, 9, 1], mat: 'strap' },
      ],
    },
    {
      name: 'head', parent: 'body', pivot: [0, 24, -11],
      cubes: [
        // The neck rises steeply from the shoulders; the head looks forward and down.
        { origin: [-3, 21, -17], size: [6, 9, 8], mat: 'hide' },
        { origin: [-2.5, 28, -19], size: [5, 6, 6], mat: 'hide' },
        { origin: [-3, 31, -24], size: [6, 6, 7], mat: 'hide', marks: [...eyes(7, { back: 2, down: 2, color: '#120c08' })] },
        { origin: [-2.5, 29, -29], size: [5, 5, 6], mat: 'muzzle' },
        { origin: [-1.5, 36.5, -19], size: [1, 3, 1], mat: 'hide' },
        { origin: [0.5, 36.5, -19], size: [1, 3, 1], mat: 'hide' },
        // The mane down the crest of the neck.
        { origin: [-1, 29, -18], size: [2, 9, 3], mat: 'mane' },
        { origin: [-1, 23, -15], size: [2, 7, 6], mat: 'mane' },
      ],
    },
    { name: 'tail', parent: 'body', pivot: [0, 24, 13], rotation: [25, 0, 0], cubes: [{ origin: [-1.5, 12, 12], size: [3, 12, 3], mat: 'mane' }] },
    ...legs4({ x: 6, front: -11, back: 8, w: 4, d: 4, h: 16, foot: 3, mat: 'leg', footMat: 'feather', parent: 'body' }),
    // The barding: shown when the horse wears Warhorse Barding.
    {
      name: 'barding', parent: 'body', pivot: [0, 20, 0],
      cubes: [
        { origin: [-6, 10, -12], size: [12, 16, 25], mat: 'caparison', inflate: 0.6 },
        { origin: [-3, 25.8, -13], size: [6, 1, 4], mat: 'caparison' },
      ],
    },
    {
      name: 'barding_head', parent: 'head', pivot: [0, 24, -11],
      cubes: [
        { origin: [-3, 31, -24], size: [6, 6, 7], mat: 'chanfron', inflate: 0.35 },
        { origin: [-2.5, 29, -29], size: [5, 5, 6], mat: 'chanfron', inflate: 0.3 },
        { origin: [-0.5, 37.5, -23], size: [1, 3, 1], mat: 'spike' },
        { origin: [-3, 21, -17], size: [6, 9, 8], mat: 'caparison', inflate: 0.5 },
      ],
    },
  ];
  return { bones };
}

const horseModel = horse();
export const warhorse = {
  id: 'warhorse',
  name: 'Warhorse',
  kind: 'companion',
  size: [1.4, 2.1],
  health: 60,
  speed: 0.26,
  attack: 0,
  knockbackResistance: 0.6,
  followRange: 16,
  xp: 5,
  runSpeed: 5,
  // A golden apple wins its heart. Tame, it is yours to ride: use it with an empty hand.
  tame: { items: ['golden_apple', 'enchanted_golden_apple'], chance: 0.5 },
  ride: { speed: 0.38, seat: [0, 1.75, -0.05], charge: { speed: 0.25, damage: 5, knockback: 1.6, cooldown: 20 } },
  barding: { armor: 12 },
  resident: true,
  traits: { noFall: false },
  spawn: [{ biomes: ['plains', 'savanna', 'meadow'], placement: 'day', weight: 3, group: [2, 4] }],
  loot: [{ item: 'leather', min: 1, max: 3 }],
  sounds: { ambient: 'mob.horse.idle', hurt: 'mob.horse.hit', death: 'mob.horse.death', step: 'mob.horse.soft', pitch: [0.75, 0.85], interval: 16 },
  egg: ['#3a2618', '#f0ece4'],
  model: horseModel,
  materials: {
    hide: { base: '#3a2618', layers: [fur(0.1), mottle(0.08), underside('#2a1a10', { y: 16 }), gradient('#4a3220', { axis: 1, from: 18, to: 34 })] },
    muzzle: { base: '#2a1a12', layers: [mottle(0.08), region('#f0ece4', ({ face, i, fw }) => face === 'top' && Math.abs(i - fw / 2 + 0.5) < 1)] },
    mane: { base: '#14100c', layers: [stripes('#2a2018', { axis: 2, period: 2, width: 0.3, warp: 0.5 })] },
    leg: { base: '#3a2618', layers: [fur(0.1), mottle(0.08)] },
    feather: { base: '#f0ece4', layers: [fur(0.15), region('#2a2420', ({ p }) => p[1] < 0.8)] },
    saddle: { base: '#5a3418', layers: [mottle(0.08), region(GOLD, ({ j, fh }) => j === fh - 1)] },
    strap: '#3a2010',
    caparison: { base: ROYAL, layers: [mottle(0.05, { scale: 2 }), region(GOLD, ({ p }) => p[1] < 11.5 || (Math.abs(p[2]) < 1 && p[1] > 14)), region(GOLD, ({ p, face }) => (face === 'left' || face === 'right') && Math.abs(p[1] - 19) < 1)] },
    chanfron: steel(),
    spike: '#e8ecf2',
  },
  anims: quadAnims(horseModel, { swing: 24, walkLength: 1.2, runLength: 0.55 }),
};

// ---------------------------------------------------------------- the dragon

// A great red dragon (a wyvern: two legs and two wings) with a crest of ivory horns,
// a spiked tail, a golden belly and glowing yellow eyes. It lies on its hoard of gold in
// its lair and never strays far from it: whoever comes near is met with fire.
const dragonBody = giant({
  legW: 6, legGap: 4, thighH: 10, shinH: 9, footL: 9,
  pelvisW: 14, pelvisH: 9, pelvisD: 12,
  chestW: 16, chestH: 16, chestD: 14, lean: 40,
  headW: 10, headH: 9, headD: 16, headSink: -4, headFwd: 9,
  headMarks: [
    { face: 'left', x: 10, y: 2, w: 2, h: 1, color: '#ffd83a', glow: true },
    { face: 'right', x: 4, y: 2, w: 2, h: 1, color: '#ffd83a', glow: true },
    { face: 'front', x: 2, y: 5, w: 1, h: 1, color: '#2a0a08' },
    { face: 'front', x: 6, y: 5, w: 1, h: 1, color: '#2a0a08' },
  ],
  jaw: { w: 8, h: 3, d: 14, open: 10 },
  armW: 4, upperH: 10, foreH: 9, handW: 5, handH: 4, armSplay: 10,
  claws: { n: 3, len: 3 },
  tail: { w: 6, l: 30, tip: 5 },
  wings: { span: 34, h: 26 },
});
{
  const { headTop, headFront, headBottom, chestTop, bodyTop } = dragonBody.at;
  addCubes(dragonBody, 'head', [
    // Horns sweeping back from the brow, and a row of spikes down the crest.
    ...horn([3, headTop - 1, headFront + 12], 1, { segments: 3, size: 3, rise: 3, out: 0.8, back: 1.2, mat: 'horn' }),
    ...horn([-3, headTop - 1, headFront + 12], -1, { segments: 3, size: 3, rise: 3, out: 0.8, back: 1.2, mat: 'horn' }),
    { origin: [-1, headTop, headFront + 3], size: [2, 2, 2], mat: 'horn' },
    { origin: [-1, headTop, headFront + 7], size: [2, 3, 2], mat: 'horn' },
    // Nostrils smoking at the end of the snout.
    { origin: [-4, headBottom + 6, headFront - 0.5], size: [8, 2, 1], mat: 'snout' },
  ]);
  addCubes(dragonBody, 'chest', [
    // The neck up to the head, and spikes down the back.
    { origin: [-4, chestTop - 3, -10], size: [8, 8, 9], mat: 'body' },
    { origin: [-1, chestTop, 0], size: [2, 3, 3], mat: 'horn' },
    { origin: [-1, chestTop - 6, 5], size: [2, 3, 3], mat: 'horn' },
    { origin: [-1, bodyTop + 4, 6], size: [2, 3, 3], mat: 'horn' },
  ]);
}

export const dragon = {
  id: 'dragon',
  name: 'Dragon',
  kind: 'hostile',
  size: [2.6, 3.6],
  health: 200,
  speed: 0.22,
  attack: 12,
  armor: 12,
  knockbackResistance: 1,
  followRange: 32,
  xp: 150,
  // Fire: a burst of fireballs every few seconds, from up to `range` blocks.
  weapon: { type: 'breath', interval: [2.5, 4], range: 24, burst: 3 },
  // It keeps to its lair: it never wanders more than `guard` blocks from where it was put.
  guard: 14,
  resident: true,
  traits: { noFall: true, fireImmune: true },
  spawn: [],
  loot: [
    { item: 'medieval:dragon_scale', min: 4, max: 8, chance: 1 },
    { item: 'gold_ingot', min: 6, max: 16, chance: 1 },
    { item: 'diamond', min: 1, max: 3, chance: 1 },
  ],
  sounds: { ambient: 'mob.enderdragon.growl', hurt: 'mob.enderdragon.hit', death: 'mob.blaze.death', step: 'mob.irongolem.walk', pitch: [0.7, 0.8], interval: 10 },
  egg: ['#9a1c14', '#e8b830'],
  runSpeed: 3,
  model: dragonBody,
  materials: {
    head: { base: '#a01c14', layers: [mottle(0.12), spots('#7a120c', { size: 2, radius: 0.25 })] },
    snout: '#6a0e0a',
    jaw: { base: '#a01c14', layers: [region('#f0e8d0', ({ face, j }) => face !== 'bottom' && j === 0)] },
    body: { base: '#a01c14', layers: [mottle(0.12), spots('#7a120c', { size: 2, radius: 0.25 }), underside('#e8b030', { y: 26 })] },
    limb: { base: '#8a1810', layers: [mottle(0.12), spots('#6a0e0a', { size: 2, radius: 0.25 })] },
    hand: '#7a140e',
    foot: '#7a140e',
    claw: '#f0e8d0',
    horn: { base: '#e8dcc0', layers: [gradient('#a89a7a', { axis: 1, from: 50, to: 70 })] },
    tail: { base: '#a01c14', layers: [mottle(0.12), spots('#7a120c', { size: 2, radius: 0.25 })] },
    tailtip: '#e8dcc0',
    wingbone: '#7a140e',
    wing: { base: '#6a1410', layers: [mottle(0.1, { scale: 3 }), stripes('#8a1c14', { axis: 0, period: 6, width: 0.2, warp: 0 })] },
  },
  anims: null,
};
{
  const a = monsterAnims(dragonBody, { swing: 18, walkLength: 1.6, runLength: 1.0, roar: true });
  // Breathing fire: rear back, then thrust the head forward with the jaws wide.
  a.attack = {
    animation_length: 1.0,
    bones: {
      chest: { rotation: { '0.0': [0, 0, 0], '0.3': [-15, 0, 0], '0.5': [10, 0, 0], '1.0': [0, 0, 0] } },
      head: { rotation: { '0.0': [0, 0, 0], '0.3': [-20, 0, 0], '0.5': [15, 0, 0], '0.85': [15, 0, 0], '1.0': [0, 0, 0] } },
      jaw: { rotation: { '0.0': [0, 0, 0], '0.4': [35, 0, 0], '0.85': [35, 0, 0], '1.0': [0, 0, 0] } },
      wing_l: { rotation: { '0.0': [0, 0, 0], '0.3': [0, -25, -25], '1.0': [0, 0, 0] } },
      wing_r: { rotation: { '0.0': [0, 0, 0], '0.3': [0, 25, 25], '1.0': [0, 0, 0] } },
    },
  };
  dragon.anims = a;
}
