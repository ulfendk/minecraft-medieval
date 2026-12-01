// Being spec -> Bedrock resource-pack files: client entity, render controller,
// animation controllers and sound mappings. One geometry, texture and animation
// file per being. The material entity_emissive_alpha makes texels with alpha
// below 255 glow (the Black Knight's visor, the raiders' eyes; see GLOW_ALPHA in texture.mjs).
import { NS } from './constants.mjs';

const anim = (m, name) => `animation.${NS}.${m.id}.${name}`;

/** Locomotion state machine; states listed by priority. */
function moveController(names, runSpeed) {
  const has = (n) => names.includes(n);
  const candidates = [
    { name: 'running', anim: 'run', cond: `query.ground_speed > ${runSpeed}` },
    { name: 'walking', anim: 'walk', cond: 'query.ground_speed > 0.4' },
  ].filter((s) => has(s.anim));
  const states = {
    default: { animations: has('idle') ? ['idle'] : [], transitions: candidates.map((s) => ({ [s.name]: s.cond })), blend_transition: 0.2 },
  };
  candidates.forEach((s, i) => {
    states[s.name] = {
      animations: [s.anim],
      transitions: [...candidates.slice(0, i).map((o) => ({ [o.name]: o.cond })), { default: `!(${s.cond})` }],
      blend_transition: 0.2,
    };
  });
  return { initial_state: 'default', states };
}

const attackController = {
  initial_state: 'default',
  states: {
    default: { transitions: [{ attacking: 'variable.attack_time > 0' }] },
    attacking: { animations: ['attack'], transitions: [{ default: 'query.all_animations_finished' }] },
  },
};

export function buildAnimationControllers(m) {
  return {
    format_version: '1.10.0',
    animation_controllers: {
      [`controller.animation.${NS}.${m.id}.move`]: moveController(Object.keys(m.anims), m.runSpeed ?? 4),
      [`controller.animation.${NS}.${m.id}.attack`]: attackController,
    },
  };
}

export function buildClientEntity(m) {
  const animations = { look_at_target: `animation.${NS}.common.look_at_target` };
  for (const name of Object.keys(m.anims)) animations[name] = anim(m, name);
  animations.move_controller = `controller.animation.${NS}.${m.id}.move`;
  animations.attack_controller = `controller.animation.${NS}.${m.id}.attack`;
  return {
    format_version: '1.10.0',
    'minecraft:client_entity': {
      description: {
        identifier: `${NS}:${m.id}`,
        materials: { default: 'entity_emissive_alpha' },
        textures: { default: `textures/entity/${NS}/${m.id}` },
        geometry: { default: `geometry.${NS}.${m.id}` },
        animations,
        scripts: { animate: ['move_controller', 'attack_controller', 'look_at_target'] },
        // The warhorse shows its barding only while it wears it.
        render_controllers: [m.barding ? `controller.render.${NS}.warhorse` : `controller.render.${NS}.being`],
        spawn_egg: { base_color: m.egg[0], overlay_color: m.egg[1] },
        enable_attachables: false,
      },
    },
  };
}

/**
 * One render controller shared by every being, plus the warhorse's (its barding bones
 * only while it wears barding) and the siege engines' (the stone in the sling only while loaded).
 */
export function buildRenderController() {
  const base = { geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }], textures: ['Texture.default'] };
  return {
    format_version: '1.8.0',
    render_controllers: {
      [`controller.render.${NS}.being`]: base,
      [`controller.render.${NS}.warhorse`]: {
        ...base,
        part_visibility: [{ '*': true }, { barding: `q.property('${NS}:barded')` }, { barding_head: `q.property('${NS}:barded')` }],
      },
      [`controller.render.${NS}.engine`]: {
        ...base,
        part_visibility: [{ '*': true }, { load: `q.property('${NS}:loaded') > 0` }],
      },
    },
  };
}

/** Entity sound events mapped onto vanilla sounds. */
export function buildEntitySounds(m) {
  const s = m.sounds;
  return { volume: 1.0, pitch: s.pitch, events: { ambient: s.ambient, hurt: s.hurt, death: s.death, step: s.step } };
}

/**
 * Client entity for a machine (a siege engine, a missile): its animations, and which of them
 * play (`animate`: names, or { name: molang condition }).
 */
export function buildMachineClient(id, anims, animate, controller = 'being') {
  const animations = {};
  for (const name of Object.keys(anims)) animations[name] = anim({ id }, name);
  return {
    format_version: '1.10.0',
    'minecraft:client_entity': {
      description: {
        identifier: `${NS}:${id}`,
        materials: { default: 'entity_emissive_alpha' },
        textures: { default: `textures/entity/${NS}/${id}` },
        geometry: { default: `geometry.${NS}.${id}` },
        animations,
        scripts: { animate },
        render_controllers: [`controller.render.${NS}.${controller}`],
      },
    },
  };
}
