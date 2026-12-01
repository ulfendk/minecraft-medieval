import { ItemStack, system, world } from '@minecraft/server';
import { BEINGS, ENGINES, ITEMS, MARKERS, TOWER } from './data.js';
import { buildTower, callResidents, setupCastle, togglePortcullis, unwrap } from './castle.js';
import { aimPoint, fire, lastImpact, load, setupSiege, siegeShot } from './siege.js';
import { bard, isBarded, lanceBonus, setupKnights } from './knights.js';
import { LOG, NS, safely } from './util.js';

setupCastle();
setupSiege();
setupKnights();

// ---------------------------------------------------------------- self test

/**
 * Used by tools/bds-test.sh (`scriptevent medieval:selftest`), after it has summoned one of
 * every entity:
 *  - every being and engine can be spawned, and every item and block exists
 *  - a Royal Reward holds something; the siege aim is sane; a lance hits harder at a gallop
 *  - a tame warhorse takes its barding
 *  - a portcullis raises and lowers all its blocks together
 */
function selfTest() {
  const problems = [];
  const dim = world.getDimension('overworld');
  const at = { x: 0.5, y: -60, z: 20.5 };
  const spawned = {};
  for (const type of [...Object.keys(BEINGS), ...Object.keys(ENGINES)]) {
    const e = safely(() => dim.spawnEntity(type, at));
    if (!e?.isValid) problems.push(`could not spawn ${type}`);
    else spawned[type] = e;
  }
  for (const id of ITEMS) {
    try {
      new ItemStack(id, 1);
    } catch {
      problems.push(`missing item ${id}`);
    }
  }
  for (let k = 0; k < 20; k++) if (!unwrap()?.amount) problems.push('an empty royal reward');
  const v60 = siegeShot(60, 0, 45);
  if (!(v60 > 1.8 && v60 < 2.3)) problems.push(`a 60-block shot needs speed ${v60}`);
  if (!(lanceBonus(0.4) > lanceBonus(0.1) && lanceBonus(0) === 0)) problems.push('the lance does not hit harder at speed');

  // A warhorse, tamed (events take effect on the next tick), then barded.
  const horse = safely(() => dim.spawnEntity(`${NS}:warhorse`, { x: 10.5, y: -60, z: 20.5 }));
  safely(() => horse.triggerEvent(`${NS}:spawn_tame`));
  system.runTimeout(() => {
    const p = [];
    if (!safely(() => bard(horse))) p.push('the warhorse would not take its barding');
    if (!safely(() => horse.getComponent('minecraft:rideable'))) p.push('a tame warhorse cannot be ridden');
    system.runTimeout(() => {
      if (!isBarded(horse)) p.push('the barding did not stay on');
      safely(() => horse.remove());
      console.log(p.length ? `${LOG} warhorse FAIL: ${p.join('; ')}` : `${LOG} warhorse PASS`);
    }, 5);
  }, 10);
  const player = world.getPlayers()[0];
  if (player && !Number.isFinite(aimPoint(player, 50).x)) problems.push('aiming is broken');

  // A portcullis three wide and two high.
  const gate = [];
  safely(() => {
    for (let x = 0; x < 3; x++) for (let y = 0; y < 2; y++) {
      const b = dim.getBlock({ x: 30 + x, y: -60 + y, z: 30 });
      b.setType(`${NS}:portcullis`);
      gate.push(b);
    }
  });
  if (gate.length !== 6) problems.push('could not place a portcullis');
  else {
    const n = safely(() => togglePortcullis(gate[0]));
    const open = gate.every((b) => safely(() => dim.getBlock(b.location).permutation.getState(`${NS}:open`)) === true);
    if (n !== 6 || !open) problems.push(`the portcullis did not rise (${n} moved)`);
    safely(() => togglePortcullis(dim.getBlock(gate[4].location)));
    if (gate.some((b) => safely(() => dim.getBlock(b.location).permutation.getState(`${NS}:open`)) !== false)) problems.push('the portcullis did not come down');
  }

  for (const e of Object.values(spawned)) safely(() => e.remove());
  console.log(problems.length ? `${LOG} selftest FAIL: ${problems.join('; ')}` : `${LOG} selftest PASS`);
}

/** Repeat `check` every second until it returns no problems (or 30 tries), then log the result. */
function waitFor(name, check) {
  let tries = 0;
  const run = system.runInterval(() => {
    const problems = safely(check) ?? ['the check failed'];
    if (problems.length && ++tries < 30) return;
    system.clearRun(run);
    console.log(problems.length ? `${LOG} ${name} FAIL: ${problems.join('; ')}` : `${LOG} ${name} PASS after ${tries + 1} s`);
  }, 20);
}

/**
 * `scriptevent medieval:castletest`: puts a castle down and checks that the King, the Princess and
 * the archers come; builds a kit tower and checks its archer comes; loads a trebuchet and fires it
 * at a wall, and checks the boulder broke some of it.
 */
function castleTest() {
  const dim = world.getDimension('overworld');
  const corner = { x: -60, y: -64, z: 30 };
  const castle = world.structureManager.get(`${NS}:castle`);
  if (!castle) console.log(`${LOG} castle FAIL: no castle structure`);
  else {
    world.structureManager.place(castle, dim, corner);
    const near = { location: { x: corner.x + 15.5, y: corner.y + 8, z: corner.z + 15.5 }, maxDistance: 40 };
    const want = Object.entries(MARKERS).find(([id]) => id.endsWith('castle_heart'))[1].residents;
    waitFor('castle', () => {
      const problems = [];
      for (const type of [...new Set(want.map((r) => r.type))]) {
        const n = dim.getEntities({ ...near, type }).length;
        const expected = want.filter((r) => r.type === type).length;
        if (n < expected) problems.push(`${n} ${type}, expected ${expected}`);
      }
      return problems;
    });
  }

  // The dragon's lair: the dragon comes and lies on its hoard.
  const lair = world.structureManager.get(`${NS}:dragon_lair`);
  if (!lair) console.log(`${LOG} lair FAIL: no dragon_lair structure`);
  else {
    const at = { x: 30, y: -64, z: 30 };
    world.structureManager.place(lair, dim, at);
    waitFor('lair', () => {
      const dragons = dim.getEntities({ type: `${NS}:dragon`, location: { x: at.x + 12.5, y: at.y + 4, z: at.z + 12.5 }, maxDistance: 16 }).length;
      return dragons === 1 ? [] : [`${dragons} dragons in the lair, expected 1`];
    });
  }

  const tower = safely(() => buildTower(dim, { x: 20, y: -60, z: -40 }, { check: false }));
  if (!tower) console.log(`${LOG} tower FAIL: could not build the tower`);
  else {
    waitFor('tower', () => {
      const heart = { x: tower.x + TOWER.heart[0], y: tower.y + TOWER.heart[1], z: tower.z + TOWER.heart[2] };
      const archers = dim.getEntities({ type: `${NS}:castle_archer`, location: heart, maxDistance: 16 }).length;
      const floor = dim.getBlock(heart)?.typeId;
      return [...(archers ? [] : ['no archer on the tower']), ...(floor === `${NS}:castle_flagstones` ? [] : [`the marker is ${floor}`])];
    });
  }

  // A wall of cobblestone 40 blocks east of a trebuchet.
  const wall = [];
  safely(() => {
    for (let z = -2; z <= 2; z++) for (let y = 0; y < 4; y++) {
      const b = dim.getBlock({ x: 40, y: -60 + y, z: -80 + z });
      b.setType('minecraft:cobblestone');
      wall.push(b.location);
    }
  });
  const engine = safely(() => dim.spawnEntity(`${NS}:trebuchet`, { x: 0.5, y: -60, z: -79.5 }));
  system.runTimeout(() => {
    if (!engine?.isValid) return console.log(`${LOG} siege FAIL: no trebuchet`);
    if (!safely(() => load(engine, undefined, 'minecraft:cobblestone'))) return console.log(`${LOG} siege FAIL: could not load it`);
    const shot = safely(() => fire(engine, { x: 40.5, y: -58, z: -79.5 }));
    if (!shot || typeof shot === 'string') return console.log(`${LOG} siege FAIL: did not fire (${shot})`);
    const fired = system.currentTick;
    waitFor('siege', () => {
      const gone = wall.filter((p) => dim.getBlock(p)?.isAir).length;
      if (lastImpact.tick < fired) return ['the boulder has not landed'];
      const a = lastImpact.at;
      return gone ? [] : [`the boulder landed at ${a && [a.x, a.y, a.z].map((v) => v.toFixed(1)).join(' ')} (${lastImpact.broke} broken) but the wall stands`];
    });
  }, 40);
}

system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id === `${NS}:selftest`) selfTest();
  if (event.id === `${NS}:castletest`) castleTest();
});

world.afterEvents.worldLoad.subscribe(() => console.log(`${LOG} loaded`));

export { callResidents };
