// The castle and its gifts (the same rules as the Java edition's RewardItem.java,
// CastleKitItem.java, PortcullisBlock.java and the castle template):
//  - Castles (and kit towers) can't bring entities with them, so a marker block under the
//    floor calls up who lives there the first time it is near a player, then turns into
//    the floor around it.
//  - Using a Royal Reward opens it: one roll of REWARD (items.mjs REWARD_LOOT).
//  - The Castle Tower Kit builds a tower a few blocks in front of you, door towards you.
//  - Using a portcullis raises it, and every portcullis block joined to it; again lowers them.
//  - The King's and the Princess's thanks, and a knight's or a warhorse's when won over.
import { ItemStack, StructureRotation, system, world } from '@minecraft/server';
import { MARKERS, REWARD, TOWER } from './data.js';
import { consumeHeld, give, NS, particles, randomInt, safely, sound, tell, weighted } from './util.js';

const STRUCTURE = `${NS}:castle_tower`;
const PORTCULLIS = `${NS}:portcullis`;
const OPEN = `${NS}:open`;

/** What is in a Royal Reward: an ItemStack. */
export function unwrap() {
  const l = weighted(REWARD);
  return new ItemStack(l.item, randomInt(l.min, l.max));
}

function openReward(player) {
  consumeHeld(player);
  const stack = unwrap();
  give(player, stack);
  tell(player, 'reward');
  const at = { x: player.location.x, y: player.location.y + 1.2, z: player.location.z };
  sound(player.dimension, 'random.levelup', at, 0.6, 1.4);
  particles(player.dimension, 'minecraft:villager_happy', at, 8, 1);
  return stack;
}

/** A marker block calls up its structure's residents and becomes ordinary floor. Returns how many came. */
export function callResidents(block) {
  const m = MARKERS[block.typeId];
  if (!m) return 0;
  const { x, y, z } = block.location;
  for (const r of m.residents) {
    const e = block.dimension.spawnEntity(r.type, { x: x + r.at[0] + 0.5, y: y + r.at[1], z: z + r.at[2] + 0.5 });
    safely(() => e.triggerEvent(`${NS}:settle`));
  }
  block.setType(m.floor);
  return m.residents.length;
}

const SOFT = /^minecraft:(air|snow_layer|short_grass|tall_grass|fern|large_fern|dandelion|poppy|sweet_berry_bush|bush|leaf_litter|wildflowers|short_dry_grass|tall_dry_grass|.*_tulip|cornflower|oxeye_daisy|azure_bluet|allium)$/;

/**
 * Builds a tower with its door facing the player, a few blocks in front of them.
 * Returns the corner it was built at, or undefined if there is no room.
 */
export function buildTower(dim, around, { check = true, rotation = StructureRotation.None } = {}) {
  const [sx, sy, sz] = TOWER.size;
  const corner = { x: Math.floor(around.x) - Math.floor(sx / 2), y: Math.floor(around.y) - TOWER.skirt, z: Math.floor(around.z) - Math.floor(sz / 2) };
  if (check) {
    let solid = 0;
    for (let x = 0; x < sx; x++)
      for (let y = TOWER.skirt; y < sy; y++)
        for (let z = 0; z < sz; z++) {
          const b = safely(() => dim.getBlock({ x: corner.x + x, y: corner.y + y, z: corner.z + z }));
          if (!b) return undefined;
          if (!SOFT.test(b.typeId)) solid++;
        }
    if (solid > 6) return undefined;
  }
  world.structureManager.place(STRUCTURE, dim, corner, { rotation });
  return corner;
}

function useKit(player) {
  const d = player.getViewDirection();
  const len = Math.hypot(d.x, d.z) || 1;
  const reach = Math.ceil(TOWER.size[0] / 2) + 2;
  const at = { x: player.location.x + (d.x / len) * reach, y: player.location.y, z: player.location.z + (d.z / len) * reach };
  // The door is in the south wall: turn the tower so it faces the player.
  const rotation = Math.abs(d.x) > Math.abs(d.z)
    ? (d.x > 0 ? StructureRotation.Rotate90 : StructureRotation.Rotate270)
    : (d.z > 0 ? StructureRotation.Rotate180 : StructureRotation.None);
  if (!buildTower(player.dimension, at, { rotation })) return tell(player, 'kit_no_room');
  consumeHeld(player);
  tell(player, 'kit_built');
  sound(player.dimension, 'random.levelup', at, 0.8, 1.0);
}

/**
 * Raises (or lowers) a portcullis and every portcullis block joined to it, up to 64.
 * Returns how many moved.
 */
export function togglePortcullis(block, player) {
  const open = !block.permutation.getState(OPEN);
  const seen = new Set();
  const todo = [block.location];
  let n = 0;
  while (todo.length && n < 64) {
    const p = todo.pop();
    const key = `${p.x},${p.y},${p.z}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const b = safely(() => block.dimension.getBlock(p));
    if (b?.typeId !== PORTCULLIS) continue;
    safely(() => b.setPermutation(b.permutation.withState(OPEN, open)));
    n++;
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) todo.push({ x: p.x + dx, y: p.y + dy, z: p.z + dz });
  }
  sound(block.dimension, open ? 'random.door_open' : 'random.anvil_land', block.location, 0.8, open ? 0.6 : 1.4);
  if (player) tell(player, open ? 'portcullis_up' : 'portcullis_down');
  return n;
}

/** The player nearest to an entity, within `r` blocks. */
function nearestPlayer(e, r = 8) {
  return safely(() => e.dimension.getPlayers({ location: e.location, maxDistance: r, closest: 1 })[0]);
}

export function setupCastle() {
  system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
    // Ticks every second or two; random ticks are a fallback in case the regular tick
    // isn't scheduled for blocks a structure put down.
    const call = ({ block }) => safely(() => callResidents(block));
    for (const marker of Object.keys(MARKERS)) blockComponentRegistry.registerCustomComponent(marker, { onTick: call, onRandomTick: call });
    blockComponentRegistry.registerCustomComponent(PORTCULLIS, {
      onPlayerInteract: ({ block, player }) => safely(() => togglePortcullis(block, player)),
    });
  });

  world.afterEvents.itemUse.subscribe(({ source: player, itemStack }) => {
    if (player?.typeId !== 'minecraft:player') return;
    if (itemStack?.typeId === `${NS}:royal_reward`) safely(() => openReward(player));
    else if (itemStack?.typeId === `${NS}:castle_kit`) safely(() => useKit(player));
  });

  // Thanks from the King and the Princess; a word from a knight or a warhorse won over.
  world.afterEvents.dataDrivenEntityTrigger.subscribe(({ entity, eventId }) => {
    if (eventId === `${NS}:gift`) {
      const player = nearestPlayer(entity);
      if (player) tell(player, entity.typeId === `${NS}:king` ? 'gift_king' : 'gift_princess');
      particles(entity.dimension, 'minecraft:heart_particle', { x: entity.location.x, y: entity.location.y + 2, z: entity.location.z }, 3, 0.6);
    } else if (eventId === `${NS}:on_tame`) {
      const player = nearestPlayer(entity);
      if (player) tell(player, entity.typeId === `${NS}:warhorse` ? 'horse_tamed' : 'tamed');
    }
  });
}
