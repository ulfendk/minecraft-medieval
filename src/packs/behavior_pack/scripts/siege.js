// The trebuchet and the catapult (the same rules as the Java edition's SiegeEngine.java,
// Missile.java):
//  - Use it holding its ammunition (cobblestone; the catapult also takes fire pots) to load it.
//  - Use it again, looking at what you want to hit: it turns, the arm swings and the missile
//    flies on an arc that lands where you looked (within its range).
//  - A boulder hurts what it hits and what is near, and knocks a crater into ordinary blocks
//    if the mobGriefing rule is on; a fire pot sets fire round where it lands.
//  - It reloads for a few seconds after each shot. Sneak and hit it to pick it up.
// The missiles have no physics of their own: this script flies them, tick by tick, with
// FLIGHT's gravity and drag (as Java's projectiles move), so both editions land alike.
import { GameMode, ItemStack, system, world } from '@minecraft/server';
import { ENGINES, FLIGHT, MISSILES } from './data.js';
import { consumeHeld, isLiving, NS, particles, safely, sound, tell } from './util.js';

const LOADED = `${NS}:loaded`;
const AMMO = `${NS}:ammo`;
const READY = `${NS}:ready_at`;
/** Missile entity id -> { entity, kind, owner, pos, v, age }. */
const flying = new Map();
/** The last missile to land (for the self test): { kind, broke, lit, tick }. */
export const lastImpact = { kind: undefined, broke: 0, lit: 0, tick: 0, at: undefined };

/** Blocks a boulder never breaks (hard, unbreakable or special). */
const TOUGH = /obsidian|bedrock|barrier|command_block|structure_block|structure_void|jigsaw|end_portal|end_gateway|reinforced_deepslate|netherite_block|ancient_debris|respawn_anchor|enchanting_table|anvil|ender_chest|light_block|border_block|allow|deny|portal|spawner|vault|trial_spawner|beacon/;

/** Speed for a shot of `distance` blocks rising `rise` at `angle` degrees (src/machines.mjs siegeShot). */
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

const isCreative = (p) => safely(() => p.getGameMode()) === GameMode.Creative;

/** Load an engine with the held item. Returns the missile it will throw, or undefined. */
export function load(engine, player, itemId) {
  const spec = ENGINES[engine.typeId];
  const missile = spec?.ammo[itemId];
  if (!missile || engine.getDynamicProperty(AMMO)) return undefined;
  engine.setProperty(LOADED, missile.endsWith('fire_pot') ? 2 : 1);
  engine.setDynamicProperty(AMMO, missile);
  if (player && !isCreative(player)) consumeHeld(player);
  sound(engine.dimension, 'random.click', engine.location, 0.8, 0.7);
  if (player) tell(player, 'loaded');
  return missile;
}

/** Where a player is aiming: the block they look at, or the furthest point in range along their view. */
export function aimPoint(player, range) {
  const hit = safely(() => player.getBlockFromViewDirection({ maxDistance: range, includeLiquidBlocks: true }));
  if (hit) return { x: hit.block.location.x + 0.5, y: hit.block.location.y + 1, z: hit.block.location.z + 0.5 };
  const d = player.getViewDirection();
  const h = Math.hypot(d.x, d.z) || 1;
  return { x: player.location.x + (d.x / h) * range, y: player.location.y, z: player.location.z + (d.z / h) * range };
}

/**
 * Fire a loaded engine at `target`. Returns the missile entity, or a reason it didn't
 * fire: 'empty', 'reloading', 'too_close'.
 */
export function fire(engine, target, owner) {
  const spec = ENGINES[engine.typeId];
  const missile = engine.getDynamicProperty(AMMO);
  if (!missile) return 'empty';
  if (system.currentTick < (engine.getDynamicProperty(READY) ?? 0)) return 'reloading';
  const from = { x: engine.location.x, y: engine.location.y + spec.launch, z: engine.location.z };
  const dx = target.x - from.x, dz = target.z - from.z;
  let distance = Math.hypot(dx, dz);
  if (distance < spec.range[0]) return 'too_close';
  distance = Math.min(distance, spec.range[1]);
  const v = siegeShot(distance, target.y - from.y, spec.angle);
  const a = (spec.angle * Math.PI) / 180;
  const h = Math.hypot(dx, dz) || 1;
  const velocity = { x: (dx / h) * v * Math.cos(a), y: v * Math.sin(a), z: (dz / h) * v * Math.cos(a) };
  // Turn to face the target (yaw 0 is south, +z).
  engine.setRotation({ x: 0, y: (Math.atan2(-dx, dz) * 180) / Math.PI });
  const m = engine.dimension.spawnEntity(missile, from);
  flying.set(m.id, { entity: m, kind: missile, owner, pos: { ...from }, v: velocity, age: 0 });
  engine.setProperty(LOADED, 0);
  engine.setDynamicProperty(AMMO, undefined);
  engine.setDynamicProperty(READY, system.currentTick + Math.round(spec.reload * 20));
  safely(() => engine.playAnimation(`animation.${NS}.${spec.id}.fire`));
  sound(engine.dimension, 'random.bow', engine.location, 1, 0.5);
  sound(engine.dimension, 'mob.irongolem.throw', engine.location, 1, 0.6);
  return m;
}

/**
 * A missile lands at `at`: damage round it, a crater (boulders, if mobGriefing is on) or
 * fire (fire pots). Returns how many blocks it broke and how many fires it lit.
 */
export function impact(dim, at, kind, { owner, hit } = {}) {
  const m = MISSILES[kind];
  if (!m) return { broke: 0, lit: 0 };
  sound(dim, kind.endsWith('fire_pot') ? 'mob.blaze.shoot' : 'random.explode', at, 1.4, kind.endsWith('fire_pot') ? 1 : 1.3);
  particles(dim, kind.endsWith('fire_pot') ? 'minecraft:large_explosion' : 'minecraft:huge_explosion_emitter', at, 1, 0);
  const options = owner?.isValid ? { cause: 'entityAttack', damagingEntity: owner } : { cause: 'entityExplosion' };
  if (hit && isLiving(hit)) safely(() => hit.applyDamage(m.damage, options));
  for (const e of safely(() => dim.getEntities({ location: at, maxDistance: m.radius })) ?? []) {
    if (e === hit || !isLiving(e) || e.typeId.startsWith(`${NS}:trebuchet`) || e.typeId.startsWith(`${NS}:catapult`)) continue;
    const d = Math.hypot(e.location.x - at.x, e.location.y - at.y, e.location.z - at.z);
    safely(() => e.applyDamage(Math.max(1, Math.round(m.splash * (1 - d / m.radius))), options));
    if (m.fire) safely(() => e.setOnFire(6, true));
  }
  const griefing = safely(() => world.gameRules.mobGriefing) !== false;
  let broke = 0, lit = 0;
  if (griefing && m.crater > 0) {
    const r = Math.ceil(m.crater);
    for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) {
      if (Math.hypot(x, y, z) > m.crater) continue;
      const b = safely(() => dim.getBlock({ x: Math.floor(at.x) + x, y: Math.floor(at.y) + y, z: Math.floor(at.z) + z }));
      if (!b || b.isAir || b.isLiquid || TOUGH.test(b.typeId)) continue;
      // A few blocks drop as items, like an explosion; the rest are smashed.
      if (Math.random() < 0.3) safely(() => dim.runCommand(`setblock ${b.location.x} ${b.location.y} ${b.location.z} air destroy`));
      else safely(() => b.setType('minecraft:air'));
      broke++;
    }
  }
  if (griefing && m.fire > 0) {
    const r = Math.ceil(m.fire);
    for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) for (let y = -1; y <= 2; y++) {
      if (Math.hypot(x, z) > m.fire || Math.random() < 0.35) continue;
      const b = safely(() => dim.getBlock({ x: Math.floor(at.x) + x, y: Math.floor(at.y) + y, z: Math.floor(at.z) + z }));
      const below = safely(() => b?.below());
      if (b?.isAir && below && !below.isAir && !below.isLiquid) {
        safely(() => b.setType('minecraft:fire'));
        lit++;
      }
    }
  }
  return { broke, lit };
}

/** One tick of a missile's flight. */
function step(id, f) {
  const dim = f.entity.dimension;
  f.v.y = (f.v.y - FLIGHT.gravity) * FLIGHT.drag;
  f.v.x *= FLIGHT.drag;
  f.v.z *= FLIGHT.drag;
  const len = Math.hypot(f.v.x, f.v.y, f.v.z);
  const dir = { x: f.v.x / len, y: f.v.y / len, z: f.v.z / len };
  const next = { x: f.pos.x + f.v.x, y: f.pos.y + f.v.y, z: f.pos.z + f.v.z };
  const land = (at, hit) => {
    flying.delete(id);
    safely(() => f.entity.remove());
    Object.assign(lastImpact, { kind: f.kind, ...impact(dim, at, f.kind, { owner: f.owner, hit }), tick: system.currentTick, at });
  };
  // A block in the way?
  const ray = safely(() => dim.getBlockFromRay(f.pos, dir, { maxDistance: len, includeLiquidBlocks: false, includePassableBlocks: false }));
  if (ray) {
    const b = ray.block.location;
    return land({ x: b.x + ray.faceLocation.x, y: b.y + ray.faceLocation.y, z: b.z + ray.faceLocation.z });
  }
  // A creature in the way?
  const near = safely(() => dim.getEntities({ location: next, maxDistance: 1.3 })) ?? [];
  const hit = near.find((e) => isLiving(e) && e.id !== f.owner?.id && !ENGINES[e.typeId] && !MISSILES[e.typeId]);
  if (hit && f.age > 2) return land(next, hit);
  if (++f.age > 600 || next.y < -70) {
    flying.delete(id);
    return safely(() => f.entity.remove());
  }
  f.pos = next;
  f.entity.teleport(next, { rotation: { x: 0, y: (Math.atan2(-f.v.x, f.v.z) * 180) / Math.PI } });
}

function use(player, engine, itemStack) {
  const spec = ENGINES[engine.typeId];
  const loaded = !!engine.getDynamicProperty(AMMO);
  if (!loaded) {
    if (itemStack && spec.ammo[itemStack.typeId]) return load(engine, player, itemStack.typeId);
    const names = Object.keys(spec.ammo).map((id) => id.split(':')[1].replace('_', ' ')).join(' / ');
    return safely(() => player.onScreenDisplay.setActionBar({ translate: `${NS}.need_ammo`, with: [names] }));
  }
  const out = fire(engine, aimPoint(player, spec.range[1]), player);
  if (out === 'reloading') tell(player, 'reloading');
  else if (out === 'too_close') tell(player, 'too_close');
  else if (typeof out !== 'string') tell(player, 'fired');
}

export function setupSiege() {
  world.afterEvents.playerInteractWithEntity.subscribe(({ player, target, itemStack }) => {
    if (!ENGINES[target?.typeId]) return;
    safely(() => use(player, target, itemStack));
  });

  // Fly the missiles: gravity, drag, then move; stop at the first block or creature in the way.
  system.runInterval(() => {
    for (const [id, f] of flying) {
      if (!f.entity.isValid) {
        flying.delete(id);
        continue;
      }
      safely(() => step(id, f));
    }
  }, 1);

  // A player who hits an engine while sneaking picks it up again (and gets its load back).
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity: player, hitEntity: engine }) => {
    if (player?.typeId !== 'minecraft:player' || !ENGINES[engine?.typeId] || !player.isSneaking) return;
    safely(() => {
      const at = engine.location;
      const type = engine.typeId;
      const ammo = engine.getDynamicProperty(AMMO);
      const back = ammo && Object.entries(ENGINES[type].ammo).find(([, m]) => m === ammo)?.[0];
      engine.remove();
      player.dimension.spawnItem(new ItemStack(type, 1), at);
      if (back) player.dimension.spawnItem(new ItemStack(back, 1), at);
    });
  });
}
