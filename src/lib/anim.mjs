// Keyframed animation templates. Everything is plain keyframes (no Molang), so
// GeckoLib on the Java edition reads the same files.
//
// Rotation convention (Bedrock): +x pitches a bone's front (-z) downwards and
// swings a hanging leg backwards; +z rolls towards the animal's right.

import { NS } from './constants.mjs';

const r = (n) => Math.round(n * 100) / 100;
const TAU = Math.PI * 2;

/** Sample f(phase in [0,1)) into n keyframes over `length` seconds (looping). */
function cycle(length, n, f) {
  const out = {};
  for (let k = 0; k <= n; k++) {
    const t = (k / n) * length;
    out[r(t).toFixed(2)] = f((k % n) / n).map(r);
  }
  return out;
}

const sin = (phase, offset = 0) => Math.sin((phase + offset) * TAU);

/** Merge bone channels (later wins per channel). */
function bones(...parts) {
  const out = {};
  for (const p of parts) {
    for (const [bone, channels] of Object.entries(p)) {
      if (!bone || bone === 'undefined') continue;
      out[bone] = { ...(out[bone] ?? {}), ...channels };
    }
  }
  return out;
}

const loop = (length, b) => ({ loop: true, animation_length: length, bones: b });
const once = (length, b) => ({ animation_length: length, bones: b });
const hold = (b) => ({ loop: true, bones: b });

// ---------------------------------------------------------------- body plans

/**
 * Upright two-legged walkers (every monster built with giant.mjs): legs
 * (leg -> shin -> foot), long arms (arm -> forearm), a leaning chest, head, jaw and tail.
 * Arms swing opposite to the leg on the same side. Angles add to the model's rest pose.
 */
export function biped(o = {}) {
  const B = {
    body: 'body', chest: 'chest', head: 'head', jaw: 'jaw',
    legL: 'leg_l', legR: 'leg_r', shinL: 'shin_l', shinR: 'shin_r', footL: 'foot_l', footR: 'foot_r',
    armL: 'arm_l', armR: 'arm_r', foreL: 'forearm_l', foreR: 'forearm_r',
    tail: 'tail', tail2: 'tail2', earL: 'ear_l', earR: 'ear_r',
    ...(o.bones ?? {}),
  };
  const n = 8;
  const swing = o.swing ?? 28;

  const stride = (len, amp, lean = 0) => bones(
    { [B.legL]: { rotation: cycle(len, n, (p) => [amp * sin(p), 0, 0]) } },
    { [B.legR]: { rotation: cycle(len, n, (p) => [amp * sin(p, 0.5), 0, 0]) } },
    // The knee bends while the leg comes forward, and the foot stays flat-ish.
    { [B.shinL]: { rotation: cycle(len, n, (p) => [amp * 0.9 * Math.max(0, sin(p, 0.25)), 0, 0]) } },
    { [B.shinR]: { rotation: cycle(len, n, (p) => [amp * 0.9 * Math.max(0, sin(p, 0.75)), 0, 0]) } },
    { [B.footL]: { rotation: cycle(len, n, (p) => [-amp * 0.5 * sin(p), 0, 0]) } },
    { [B.footR]: { rotation: cycle(len, n, (p) => [-amp * 0.5 * sin(p, 0.5), 0, 0]) } },
    { [B.armL]: { rotation: cycle(len, n, (p) => [-amp * 0.8 * sin(p), 0, 0]) } },
    { [B.armR]: { rotation: cycle(len, n, (p) => [-amp * 0.8 * sin(p, 0.5), 0, 0]) } },
    { [B.foreL]: { rotation: cycle(len, n, (p) => [-10 - 10 * Math.max(0, -sin(p)), 0, 0]) } },
    { [B.foreR]: { rotation: cycle(len, n, (p) => [-10 - 10 * Math.max(0, -sin(p, 0.5)), 0, 0]) } },
    { [B.body]: { position: cycle(len, n, (p) => [0, -0.8 * Math.abs(sin(p)), 0]), rotation: cycle(len, n, (p) => [0, 4 * sin(p), 0]) } },
    { [B.chest]: { rotation: cycle(len, n, (p) => [lean + 2 * sin(p * 2), -3 * sin(p), 0]) } },
    { [B.tail]: { rotation: cycle(len, n, (p) => [0, 10 * sin(p), 0]) } },
  );

  const walkLen = o.walkLength ?? 1.1;
  const runLen = o.runLength ?? 0.6;
  return {
    walk: loop(walkLen, stride(walkLen, swing)),
    run: loop(runLen, stride(runLen, swing * 1.5, 12)),
    idle: loop(3, bones(
      // Heavy breathing and a slow sway of the arms and tail.
      { [B.chest]: { rotation: cycle(3, n, (p) => [2 * sin(p), 0, 0]), scale: cycle(3, n, (p) => [1 + 0.02 * sin(p), 1, 1 + 0.03 * sin(p)]) } },
      { [B.armL]: { rotation: cycle(3, n, (p) => [3 * sin(p, 0.2), 0, -2 - 2 * sin(p)]) } },
      { [B.armR]: { rotation: cycle(3, n, (p) => [3 * sin(p, 0.7), 0, 2 + 2 * sin(p)]) } },
      { [B.tail]: { rotation: cycle(3, n, (p) => [0, 12 * sin(p), 0]) } },
      { [B.tail2]: { rotation: cycle(3, n, (p) => [0, 10 * sin(p, -0.2), 0]) } },
      { [B.earL]: { rotation: cycle(3, n, (p) => [0, 0, 6 * Math.max(0, sin(p * 2, 0.1))]) } },
      { [B.jaw]: { rotation: cycle(3, n, (p) => [4 + 4 * Math.max(0, sin(p)), 0, 0]) } },
    )),
    // Raise both clawed arms, then rake them down.
    attack: once(0.6, bones({
      [B.armL]: { rotation: { '0.0': [0, 0, 0], '0.2': [-120, 0, -15], '0.35': [10, 0, 0], '0.6': [0, 0, 0] } },
      [B.armR]: { rotation: { '0.0': [0, 0, 0], '0.25': [-120, 0, 15], '0.4': [10, 0, 0], '0.6': [0, 0, 0] } },
      [B.chest]: { rotation: { '0.0': [0, 0, 0], '0.2': [-10, 0, 0], '0.38': [15, 0, 0], '0.6': [0, 0, 0] } },
      [B.jaw]: { rotation: { '0.0': [0, 0, 0], '0.2': [30, 0, 0], '0.45': [30, 0, 0], '0.6': [0, 0, 0] } },
    })),
    // Straighten up, throw the head back and howl at the moon.
    howl: once(3.0, bones({
      [B.chest]: { rotation: { '0.0': [0, 0, 0], '0.5': [-25, 0, 0], '2.5': [-25, 0, 0], '3.0': [0, 0, 0] } },
      [B.head]: { rotation: { '0.0': [0, 0, 0], '0.5': [-45, 0, 0], '2.5': [-50, 0, 0], '3.0': [0, 0, 0] } },
      [B.jaw]: { rotation: { '0.0': [0, 0, 0], '0.5': [35, 0, 0], '2.5': [35, 0, 0], '3.0': [0, 0, 0] } },
      [B.armL]: { rotation: { '0.0': [0, 0, 0], '0.5': [10, 0, -25], '2.5': [10, 0, -25], '3.0': [0, 0, 0] } },
      [B.armR]: { rotation: { '0.0': [0, 0, 0], '0.5': [10, 0, 25], '2.5': [10, 0, 25], '3.0': [0, 0, 0] } },
    })),
  };
}
/**
 * The animation set for a monster built with giant(): the biped walk, run, idle
 * and attack, plus wing flaps, a swaying trail for floating bodies, and the
 * extra actions a monster asks for (slam, roar, cast, summon, swell). Channels for bones the
 * model does not have are dropped, so the same file works in GeckoLib too.
 */
export function monsterAnims(model, o = {}) {
  const names = new Set(model.bones.map((b) => b.name));
  const trail = model.bones.filter((b) => b.name.startsWith('trail')).map((b) => b.name);
  const base = biped(o);
  const n = 8;
  const out = { idle: base.idle, walk: base.walk, run: base.run, attack: base.attack };

  // Floating bodies bob, and their trail sways behind them.
  if (trail.length) {
    const sway = (len, amp) => bones(
      ...trail.map((t, k) => ({ [t]: { rotation: cycle(len, n, (p) => [amp * (0.6 + k * 0.4) + 4 * sin(p, -k * 0.15), 0, amp * 0.5 * sin(p, -k * 0.2)]) } })),
      { body: { position: cycle(len, n, (p) => [0, 1.5 * sin(p), 0]) } },
    );
    out.idle = loop(3, bones(out.idle.bones, sway(3, 4)));
    out.walk = loop(o.walkLength ?? 1.1, bones(out.walk.bones, sway(o.walkLength ?? 1.1, 14)));
    out.run = loop(o.runLength ?? 0.6, bones(out.run.bones, sway(o.runLength ?? 0.6, 26)));
  }

  // Wings beat slowly when still and faster when moving.
  if (names.has('wing_l')) {
    const flap = (len, amp) => ({
      wing_l: { rotation: cycle(len, n, (p) => [0, -amp * sin(p), -amp * 0.6 * sin(p)]) },
      wing_r: { rotation: cycle(len, n, (p) => [0, amp * sin(p), amp * 0.6 * sin(p)]) },
    });
    out.idle = loop(out.idle.animation_length, bones(out.idle.bones, flap(out.idle.animation_length, 10)));
    out.walk = loop(out.walk.animation_length, bones(out.walk.bones, flap(out.walk.animation_length, 18)));
    out.run = loop(out.run.animation_length, bones(out.run.bones, flap(out.run.animation_length, 30)));
  }

  // Both fists raised overhead and brought down onto the ground.
  if (o.slam) {
    out.attack = once(0.8, bones({
      arm_l: { rotation: { '0.0': [0, 0, 0], '0.3': [-160, 0, 10], '0.45': [-20, 0, 0], '0.8': [0, 0, 0] } },
      arm_r: { rotation: { '0.0': [0, 0, 0], '0.3': [-160, 0, -10], '0.45': [-20, 0, 0], '0.8': [0, 0, 0] } },
      chest: { rotation: { '0.0': [0, 0, 0], '0.3': [-15, 0, 0], '0.45': [25, 0, 0], '0.8': [0, 0, 0] } },
      body: { position: { '0.0': [0, 0, 0], '0.45': [0, -2, 0], '0.8': [0, 0, 0] } },
    }));
  }
  // Rear up, spread the arms and roar.
  if (o.roar) {
    out.roar = once(1.6, bones({
      chest: { rotation: { '0.0': [0, 0, 0], '0.3': [-25, 0, 0], '1.3': [-25, 0, 0], '1.6': [0, 0, 0] } },
      head: { rotation: { '0.0': [0, 0, 0], '0.3': [-30, 0, 0], '1.3': [-30, 0, 0], '1.6': [0, 0, 0] } },
      jaw: { rotation: { '0.0': [0, 0, 0], '0.3': [35, 0, 0], '1.3': [35, 0, 0], '1.6': [0, 0, 0] } },
      arm_l: { rotation: { '0.0': [0, 0, 0], '0.3': [-30, 0, -60], '1.3': [-30, 0, -60], '1.6': [0, 0, 0] } },
      arm_r: { rotation: { '0.0': [0, 0, 0], '0.3': [-30, 0, 60], '1.3': [-30, 0, 60], '1.6': [0, 0, 0] } },
      wing_l: { rotation: { '0.0': [0, 0, 0], '0.3': [0, -30, -30], '1.3': [0, -30, -30], '1.6': [0, 0, 0] } },
      wing_r: { rotation: { '0.0': [0, 0, 0], '0.3': [0, 30, 30], '1.3': [0, 30, 30], '1.6': [0, 0, 0] } },
    }));
  }
  // Thrust one arm forward to throw something.
  if (o.cast) {
    out.attack = once(0.6, bones({
      arm_r: { rotation: { '0.0': [0, 0, 0], '0.2': [-60, 0, 0], '0.35': [-95, 0, 0], '0.6': [0, 0, 0] } },
      arm_l: { rotation: { '0.0': [0, 0, 0], '0.2': [-30, 0, -20], '0.6': [0, 0, 0] } },
      chest: { rotation: { '0.0': [0, 0, 0], '0.35': [10, 0, 0], '0.6': [0, 0, 0] } },
    }));
  }

  // Raise both arms to the sky and throw the head back: rise, my subjects!
  if (o.summon) {
    out.summon = once(1.6, bones({
      arm_l: { rotation: { '0.0': [0, 0, 0], '0.4': [-90, 0, -25], '1.2': [-90, 0, -25], '1.6': [0, 0, 0] } },
      arm_r: { rotation: { '0.0': [0, 0, 0], '0.4': [-90, 0, 25], '1.2': [-90, 0, 25], '1.6': [0, 0, 0] } },
      chest: { rotation: { '0.0': [0, 0, 0], '0.4': [-20, 0, 0], '1.2': [-20, 0, 0], '1.6': [0, 0, 0] } },
      head: { rotation: { '0.0': [0, 0, 0], '0.4': [-30, 0, 0], '1.2': [-30, 0, 0], '1.6': [0, 0, 0] } },
    }));
  }
  // Hiss and swell up, faster and faster, before the blast.
  if (o.swell) {
    const pulse = {};
    for (let k = 0; k <= 12; k++) {
      const t = (k / 12) * 1.5;
      const grow = 1 + 0.18 * (k / 12) + (k % 2 ? 0.04 : 0);
      pulse[t.toFixed(2)] = [grow, grow, grow];
    }
    out.swell = once(1.5, bones({
      chest: { scale: pulse },
      head: { scale: pulse },
      arm_l: { rotation: { '0.0': [0, 0, 0], '1.2': [-20, 0, -40], '1.5': [-20, 0, -40] } },
      arm_r: { rotation: { '0.0': [0, 0, 0], '1.2': [-20, 0, 40], '1.5': [-20, 0, 40] } },
    }));
  }

  // Drop channels for bones this model does not have.
  for (const a of Object.values(out)) {
    for (const b of Object.keys(a.bones)) if (!names.has(b)) delete a.bones[b];
  }
  return out;
}

/** Wrap one form's animations into a Bedrock animation file. */
export function animationFile(form, anims) {
  const out = {};
  for (const [name, a] of Object.entries(anims)) out[`animation.${NS}.${form}.${name}`] = a;
  return { format_version: '1.8.0', animations: out };
}

/**
 * Animations for the beings of this add-on, on top of monsterAnims():
 *  - hold: the right arm holds a weapon still (its swing is dropped from idle, walk and run)
 *  - slash: a sword stroke with the right arm instead of the two-armed rake
 *  - shoot: a short recoil of the raised bow arm
 *  - cast: a thrust of the left hand (relic powers: storm, push)
 *  - leap: crouch and spring (the Void Hunter's jet pack)
 */
export function beingAnims(model, o = {}) {
  const out = monsterAnims(model, { ...o, cast: false });
  const names = new Set(model.bones.map((b) => b.name));
  if (o.hold) {
    for (const a of ['idle', 'walk', 'run']) for (const b of ['arm_r', 'forearm_r']) delete out[a].bones[b];
  }
  if (o.slash) {
    out.attack = once(0.5, bones({
      arm_r: { rotation: { '0.0': [0, 0, 0], '0.15': [-70, 0, -30], '0.3': [40, 0, 25], '0.5': [0, 0, 0] } },
      forearm_r: { rotation: { '0.0': [0, 0, 0], '0.15': [-20, 0, 0], '0.3': [10, 0, 0], '0.5': [0, 0, 0] } },
      chest: { rotation: { '0.0': [0, 0, 0], '0.15': [0, 20, 0], '0.3': [5, -25, 0], '0.5': [0, 0, 0] } },
    }));
  }
  if (o.shoot) {
    out.attack = once(0.3, bones({
      arm_r: { rotation: { '0.0': [0, 0, 0], '0.05': [-8, 0, 0], '0.3': [0, 0, 0] } },
      chest: { rotation: { '0.0': [0, 0, 0], '0.05': [-3, 0, 0], '0.3': [0, 0, 0] } },
    }));
  }
  if (o.cast) {
    out.cast = once(0.8, bones({
      arm_l: { rotation: { '0.0': [0, 0, 0], '0.25': [-85, 0, -10], '0.6': [-85, 0, -10], '0.8': [0, 0, 0] } },
      forearm_l: { rotation: { '0.0': [0, 0, 0], '0.25': [-5, 0, 0], '0.8': [0, 0, 0] } },
      chest: { rotation: { '0.0': [0, 0, 0], '0.25': [5, -15, 0], '0.6': [5, -15, 0], '0.8': [0, 0, 0] } },
    }));
  }
  if (o.leap) {
    out.leap = once(0.8, bones({
      body: { position: { '0.0': [0, 0, 0], '0.15': [0, -2, 0], '0.3': [0, 1, 0], '0.8': [0, 0, 0] } },
      leg_l: { rotation: { '0.0': [0, 0, 0], '0.15': [-30, 0, 0], '0.3': [20, 0, 0], '0.8': [0, 0, 0] } },
      leg_r: { rotation: { '0.0': [0, 0, 0], '0.15': [-30, 0, 0], '0.3': [20, 0, 0], '0.8': [0, 0, 0] } },
      shin_l: { rotation: { '0.0': [0, 0, 0], '0.15': [50, 0, 0], '0.3': [0, 0, 0] } },
      shin_r: { rotation: { '0.0': [0, 0, 0], '0.15': [50, 0, 0], '0.3': [0, 0, 0] } },
      arm_l: { rotation: { '0.0': [0, 0, 0], '0.3': [20, 0, -40], '0.8': [0, 0, 0] } },
    }));
  }
  for (const a of Object.values(out)) for (const b of Object.keys(a.bones)) if (!names.has(b)) delete a.bones[b];
  return out;
}

/** Four-legged walkers (legs4 bone names), with a nodding head and swishing tail. */
export function quadAnims(model, o = {}) {
  const names = new Set(model.bones.map((b) => b.name));
  const n = 8;
  const amp = o.swing ?? 22;
  const gait = (len, a) => bones(
    { leg_fl: { rotation: cycle(len, n, (p) => [a * sin(p), 0, 0]) } },
    { leg_br: { rotation: cycle(len, n, (p) => [a * sin(p), 0, 0]) } },
    { leg_fr: { rotation: cycle(len, n, (p) => [a * sin(p, 0.5), 0, 0]) } },
    { leg_bl: { rotation: cycle(len, n, (p) => [a * sin(p, 0.5), 0, 0]) } },
    { head: { rotation: cycle(len, n, (p) => [3 * sin(p * 2), 0, 0]) } },
    { body: { position: cycle(len, n, (p) => [0, -0.5 * Math.abs(sin(p)), 0]) } },
    { tail: { rotation: cycle(len, n, (p) => [0, 0, 12 * sin(p)]) } },
  );
  const walkLen = o.walkLength ?? 1.4, runLen = o.runLength ?? 0.8;
  const out = {
    idle: loop(4, bones(
      { head: { rotation: cycle(4, n, (p) => [6 * Math.max(0, sin(p)), 4 * sin(p, 0.3), 0]) } },
      { tail: { rotation: cycle(4, n, (p) => [0, 0, 15 * sin(p * 2)]) } },
    )),
    walk: loop(walkLen, gait(walkLen, amp)),
    run: loop(runLen, gait(runLen, amp * 1.4)),
    attack: once(0.6, bones({
      head: { rotation: { '0.0': [0, 0, 0], '0.2': [-25, 0, 0], '0.35': [25, 0, 0], '0.6': [0, 0, 0] } },
    })),
  };
  for (const a of Object.values(out)) for (const b of Object.keys(a.bones)) if (!names.has(b)) delete a.bones[b];
  return out;
}

/** The Slug Baron: a slow wave runs down the body segments, the head sways. */
export function slugAnims(model, segments) {
  const n = 8;
  const wave = (len, amp) => bones(
    ...segments.map((s, k) => ({ [s]: { rotation: cycle(len, n, (p) => [amp * sin(p, -k * 0.2), 0, 0]) } })),
  );
  return {
    idle: loop(4, bones(wave(4, 2), {
      head: { rotation: cycle(4, n, (p) => [0, 8 * sin(p), 0]) },
      arm_l: { rotation: cycle(4, n, (p) => [10 * sin(p), 0, 0]) },
      arm_r: { rotation: cycle(4, n, (p) => [10 * sin(p, 0.5), 0, 0]) },
    })),
    walk: loop(2.5, bones(wave(2.5, 5), { head: { rotation: cycle(2.5, n, (p) => [3 * sin(p), 0, 0]) } })),
    attack: once(0.8, bones({ head: { rotation: { '0.0': [0, 0, 0], '0.3': [-20, 0, 0], '0.5': [15, 0, 0], '0.8': [0, 0, 0] } } })),
  };
}
