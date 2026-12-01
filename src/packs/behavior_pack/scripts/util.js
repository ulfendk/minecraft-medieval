// Small helpers shared by the scripts.
import { EquipmentSlot, GameMode, world } from '@minecraft/server';

export const NS = 'medieval';
export const LOG = '[Knights & Castles]';
export const DIMENSIONS = ['overworld', 'nether', 'the_end'];
export const NOT_PLAYING = [GameMode.Creative, GameMode.Spectator];

export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const scale = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
export const length = (a) => Math.hypot(a.x, a.y, a.z);
export const norm = (a) => {
  const l = length(a) || 1;
  return scale(a, 1 / l);
};
/** Horizontal direction (for knockback), `k` long. */
export const flat = (v, k = 1) => {
  const d = Math.hypot(v.x, v.z) || 1;
  return { x: (v.x / d) * k, z: (v.z / d) * k };
};
export const centre = (e) => ({ x: e.location.x, y: e.location.y + 0.9, z: e.location.z });

/** Run fn, ignoring entities that have unloaded or died in the meantime. */
export function safely(fn) {
  try {
    return fn();
  } catch {
    return undefined;
  }
}

export function forEachDimension(fn) {
  for (const name of DIMENSIONS) {
    let dim;
    try {
      dim = world.getDimension(name);
    } catch {
      continue;
    }
    fn(dim);
  }
}

/** The item in an entity's main hand, if it has hands. */
export function mainHand(entity) {
  return safely(() => entity.getComponent('minecraft:equippable')?.getEquipment(EquipmentSlot.Mainhand));
}

export function setMainHand(entity, stack) {
  safely(() => entity.getComponent('minecraft:equippable')?.setEquipment(EquipmentSlot.Mainhand, stack));
}

export const isLiving = (e) => e.isValid && e.typeId !== 'minecraft:item' && e.typeId !== 'minecraft:xp_orb' && !!safely(() => e.getComponent('minecraft:health'));

export const isPlaying = (e) => e.typeId !== 'minecraft:player' || !NOT_PLAYING.includes(safely(() => e.getGameMode()));

export function particles(dim, type, at, n = 1, spread = 0.3) {
  for (let k = 0; k < n; k++) {
    safely(() => dim.spawnParticle(type, { x: at.x + (Math.random() - 0.5) * spread, y: at.y + (Math.random() - 0.5) * spread, z: at.z + (Math.random() - 0.5) * spread }));
  }
}

/** A line of particles from a to b. */
export function line(dim, type, a, b, step = 0.5) {
  const d = sub(b, a);
  const n = Math.max(1, Math.ceil(length(d) / step));
  for (let k = 0; k <= n; k++) safely(() => dim.spawnParticle(type, add(a, scale(d, k / n))));
}

/** A player's inventory container, if they have one. */
export const inventoryOf = (player) => safely(() => player.getComponent('minecraft:inventory')?.container);

/** Everyone riding an entity. */
export const ridersOf = (entity) => safely(() => entity.getComponent('minecraft:rideable')?.getRiders()) ?? [];

/** Message on a player's action bar (a translation key from texts/*.lang). */
export function tell(player, key) {
  safely(() => player.onScreenDisplay.setActionBar({ translate: `${NS}.${key}` }));
}

export function sound(dim, id, location, volume = 1, pitch = 1) {
  safely(() => dim.playSound(id, location, { volume, pitch }));
}

/** Give a player an item (or drop it at their feet if their pockets are full). */
export function give(player, stack) {
  const left = safely(() => inventoryOf(player)?.addItem(stack));
  if (left) safely(() => player.dimension.spawnItem(left, player.location));
}

/** Use up one of the item a player holds (not in creative). */
export function consumeHeld(player) {
  if (safely(() => player.getGameMode()) === GameMode.Creative) return;
  const inv = inventoryOf(player);
  const slot = player.selectedSlotIndex;
  const stack = safely(() => inv.getItem(slot));
  if (!stack) return;
  if (stack.amount > 1) {
    stack.amount -= 1;
    safely(() => inv.setItem(slot, stack));
  } else {
    safely(() => inv.setItem(slot, undefined));
  }
}

/** A random entry of a weighted list ({ weight }). */
export function weighted(list) {
  const total = list.reduce((s, e) => s + (e.weight ?? 1), 0);
  let r = Math.random() * total;
  for (const e of list) if ((r -= e.weight ?? 1) < 0) return e;
  return list[list.length - 1];
}

export const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
