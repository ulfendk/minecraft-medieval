// Riding to war (the same rules as the Java edition's Warhorse.java, LanceItem.java and
// LongbowItem.java):
//  - Use Warhorse Barding on your tame warhorse to put it on (it takes much less damage);
//    it drops the barding when it dies.
//  - A galloping warhorse knocks aside and hurts whatever is in front of it.
//  - A lance hits harder the faster you ride.
//  - Arrows from a longbow hit harder.
import { ItemStack, system, world } from '@minecraft/server';
import { BEINGS, LANCE, LONGBOW } from './data.js';
import { consumeHeld, isLiving, mainHand, NS, particles, safely, sound, tell } from './util.js';

const HORSE = `${NS}:warhorse`;
const BARDED = `${NS}:barded`;
const RIDE = BEINGS[HORSE].ride;
/** Charge cooldowns: target id -> tick it can be hit again. */
const struck = new Map();
let bonusHit = false;

export const isBarded = (horse) => !!safely(() => horse.getProperty(BARDED));
const isTame = (e) => !!safely(() => e.getComponent('minecraft:is_tamed'));

/** Put barding on a tame warhorse. Returns true if it now wears it. */
export function bard(horse, player) {
  if (!isTame(horse) || isBarded(horse)) return false;
  horse.setProperty(BARDED, true);
  if (player) {
    consumeHeld(player);
    tell(player, 'barded');
  }
  sound(horse.dimension, 'mob.horse.armor', horse.location, 1, 1);
  return true;
}

/** What a rider is riding, if anything. */
const mountOf = (e) => safely(() => e.getComponent('minecraft:riding')?.entityRidingOn);
const speedOf = (e) => {
  const v = safely(() => e.getVelocity()) ?? { x: 0, z: 0 };
  return Math.hypot(v.x, v.z);
};

/** The extra damage a lance does from the back of a mount going `speed` blocks per tick. */
export const lanceBonus = (speed) => Math.min(LANCE.maxBonus, Math.round(speed * LANCE.perSpeed));

/** A galloping horse runs down what is in front of it. Returns how many it struck. */
export function charge(horse, rider) {
  const c = RIDE.charge;
  const speed = speedOf(horse);
  if (speed < c.speed) return 0;
  const v = horse.getVelocity();
  const ahead = { x: horse.location.x + (v.x / speed) * 1.4, y: horse.location.y + 0.8, z: horse.location.z + (v.z / speed) * 1.4 };
  const now = system.currentTick;
  let n = 0;
  for (const e of safely(() => horse.dimension.getEntities({ location: ahead, maxDistance: 1.6 })) ?? []) {
    if (e === horse || e === rider || !isLiving(e) || e.typeId === 'minecraft:player' && e.id === rider?.id) continue;
    if (safely(() => e.getComponent('minecraft:tameable')?.tamedToPlayerId) === rider?.id) continue;
    if ((struck.get(e.id) ?? 0) > now) continue;
    struck.set(e.id, now + c.cooldown);
    safely(() => e.applyDamage(c.damage, { cause: 'entityAttack', damagingEntity: rider ?? horse }));
    safely(() => e.applyKnockback({ x: (v.x / speed) * c.knockback, z: (v.z / speed) * c.knockback }, 0.4));
    n++;
  }
  if (n) sound(horse.dimension, 'mob.horse.angry', horse.location, 1, 0.8);
  return n;
}

export function setupKnights() {
  world.afterEvents.playerInteractWithEntity.subscribe(({ player, target, itemStack }) => {
    if (target?.typeId !== HORSE || itemStack?.typeId !== `${NS}:warhorse_barding`) return;
    safely(() => bard(target, player));
  });

  world.afterEvents.entityDie.subscribe(({ deadEntity: e }) => {
    if (e?.typeId !== HORSE) return;
    safely(() => {
      if (isBarded(e)) e.dimension.spawnItem(new ItemStack(`${NS}:warhorse_barding`, 1), e.location);
    });
  });

  // Every other tick: riders on galloping warhorses charge.
  system.runInterval(() => {
    for (const player of world.getPlayers()) {
      const horse = mountOf(player);
      if (horse?.typeId === HORSE) safely(() => charge(horse, player));
    }
    if (struck.size > 200) struck.clear();
  }, 2);

  // The lance on horseback, and the longbow's harder arrows.
  world.afterEvents.entityHurt.subscribe(({ hurtEntity, damageSource }) => {
    if (bonusHit || !hurtEntity?.isValid) return;
    const source = damageSource.damagingEntity;
    if (source?.typeId !== 'minecraft:player') return;
    let bonus = 0;
    const held = mainHand(source)?.typeId;
    if (damageSource.cause === 'entityAttack' && held === `${NS}:lance`) {
      const mount = mountOf(source);
      if (mount) bonus = lanceBonus(speedOf(mount));
    } else if (damageSource.cause === 'projectile' && held === `${NS}:longbow`) {
      bonus = Math.round(LONGBOW.damageBonus * 2);
    }
    if (bonus <= 0) return;
    bonusHit = true;
    try {
      hurtEntity.applyDamage(bonus, { cause: 'entityAttack', damagingEntity: source });
      particles(hurtEntity.dimension, 'minecraft:critical_hit_emitter', { x: hurtEntity.location.x, y: hurtEntity.location.y + 1, z: hurtEntity.location.z }, 1, 0);
    } catch {
      // gone already
    } finally {
      bonusHit = false;
    }
  });
}
