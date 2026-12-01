// Being spec -> Bedrock behavior-pack files (entity, spawn rules, loot table),
// plus the siege engines, their missiles and the fire arrow.
//
// A being's `kind` decides how it gets on with you:
//   hostile   - hunts players, villagers and iron golems (family `monster`)
//   neutral   - fights back when hurt; some also hunt (`hunts`: families)
//   passive   - never fights
//   companion - tame it with its `tame.items`; then it follows, sits and defends you
//               (the warhorse: you ride it instead)
// The rest is in the Script API (scripts/): gifts' messages, the warhorse's barding and
// charge, the lance, the siege engines, fire, the castle's residents.
import { NS } from './constants.mjs';

/** Prefix vanilla items with minecraft: and our own with the namespace. */
export const itemId = (name) => (name.includes(':') ? name : `minecraft:${name}`);

const fam = (value, subject = 'other') => ({ test: 'is_family', subject, value });
const group = (name) => `${NS}:${name}`;

/** Biome groups used in the specs -> Bedrock biome tags. */
export const BEDROCK_BIOMES = {
  forest: ['forest'],
  plains: ['plains'],
  meadow: ['meadow'],
  savanna: ['savanna'],
  taiga: ['taiga'],
  overworld: ['monster'],
};

function movement(m) {
  return {
    'minecraft:movement.basic': {},
    'minecraft:jump.static': {},
    'minecraft:navigation.walk': { can_path_over_water: true, avoid_water: true, avoid_damage_blocks: true, can_open_doors: m.kind !== 'companion' || !m.ride },
    'minecraft:behavior.float': { priority: 0 },
    'minecraft:behavior.random_stroll': { priority: 8, speed_multiplier: 0.8 },
  };
}

/** No fall damage (some), armour (knights: less damage), barding (the warhorse). */
function damageSensor(m) {
  const triggers = [];
  if (m.traits.noFall) triggers.push({ cause: 'fall', deals_damage: 'no' });
  if (m.barding) {
    triggers.push({ on_damage: { filters: { test: 'bool_property', domain: `${NS}:barded` } }, cause: 'all', damage_multiplier: Math.max(0.2, 1 - m.barding.armor * 0.04) });
  }
  if (m.armor) triggers.push({ cause: 'all', damage_multiplier: Math.max(0.2, 1 - m.armor * 0.04) });
  return triggers.length ? { 'minecraft:damage_sensor': { triggers } } : {};
}

/** A sword: melee. A bow: fire arrows from a distance. Breath: bursts of fireballs (the dragon). No attack: nothing. */
function attack(m) {
  if (m.weapon?.type === 'breath') {
    const w = m.weapon;
    return {
      'minecraft:shooter': { def: 'minecraft:small_fireball' },
      'minecraft:behavior.ranged_attack': {
        priority: 3, attack_interval_min: w.interval[0], attack_interval_max: w.interval[1], attack_radius: w.range, speed_multiplier: 1.0,
        burst_shots: w.burst, burst_interval: 0.3,
      },
    };
  }
  if (m.weapon?.type === 'bow') {
    const w = m.weapon;
    return {
      'minecraft:shooter': { def: `${NS}:fire_arrow` },
      'minecraft:behavior.ranged_attack': { priority: 3, attack_interval_min: w.interval[0], attack_interval_max: w.interval[1], attack_radius: w.range, speed_multiplier: 1.0 },
    };
  }
  if (!m.attack) return {};
  return { 'minecraft:behavior.melee_box_attack': { priority: 3, speed_multiplier: 1.25, track_target: true } };
}

const notPeaceful = { test: 'is_difficulty', operator: '!=', value: 'peaceful' };

/** Who a being goes after unprovoked. */
function targets(m) {
  const within = m.followRange ?? 16;
  let types = [];
  if (m.kind === 'hostile') {
    types = [
      { filters: { all_of: [fam('player'), notPeaceful] }, max_dist: within },
      { filters: { any_of: [fam('villager'), fam('wandering_trader'), fam('irongolem')] }, max_dist: 16 },
      // The Black Knights and their raiders fight the castle's knights and archers.
      { filters: { all_of: [fam(`${NS}_defender`)] }, max_dist: within },
    ];
  } else if (m.hunts) {
    types = [{ filters: { all_of: [{ any_of: m.hunts.map((f) => fam(f)) }, { test: 'is_family', subject: 'other', operator: '!=', value: 'creeper' }] }, max_dist: within }];
  }
  if (!types.length) return {};
  return {
    'minecraft:behavior.nearest_attackable_target': { priority: 2, must_see: true, reselect_targets: true, within_radius: within, entity_types: types },
  };
}

/** Components only a tamed (or wild) companion has. */
function companionGroups(m) {
  const tame = m.ride
    ? {
      // A tame warhorse is yours to ride: get on with an empty hand, steer like a horse.
      'minecraft:is_tamed': {},
      'minecraft:leashable': {},
      'minecraft:rideable': {
        seat_count: 1, controlling_seat: 0, crouching_skip_interact: true, pull_in_entities: false, family_types: ['player'],
        interact_text: `action.interact.${NS}.ride`,
        seats: [{ position: m.ride.seat, min_rider_count: 0, max_rider_count: 1, lock_rider_rotation: 0 }],
      },
      'minecraft:input_ground_controlled': {},
      'minecraft:can_power_jump': {},
      'minecraft:horse.jump_strength': { value: { range_min: 0.7, range_max: 0.9 } },
      'minecraft:movement': { value: m.ride.speed },
      'minecraft:behavior.follow_owner': { priority: 6, speed_multiplier: 1.0, start_distance: 12, stop_distance: 4 },
    }
    : {
      'minecraft:is_tamed': {},
      'minecraft:sittable': {},
      'minecraft:leashable': {},
      'minecraft:behavior.stay_while_sitting': { priority: 1 },
      'minecraft:behavior.follow_owner': { priority: 5, speed_multiplier: 1.1, start_distance: 10, stop_distance: 3 },
      ...(m.attack ? {
        'minecraft:behavior.owner_hurt_by_target': { priority: 1 },
        'minecraft:behavior.owner_hurt_target': { priority: 2 },
      } : {}),
    };
  return {
    [group('wild')]: {
      'minecraft:tameable': {
        probability: m.tame.chance,
        tame_items: m.tame.items.map(itemId),
        tame_event: { event: group('on_tame'), target: 'self' },
      },
    },
    [group('tame')]: tame,
  };
}

/** The King and the Princess give a gift for what they want (at most once every `gift.cooldown` seconds). */
function giftGroups(m) {
  const wants = m.gift.wants.map((w) => ({ test: 'has_equipment', domain: 'hand', subject: 'other', value: itemId(w) }));
  return {
    [group('ungifted')]: {
      'minecraft:interact': {
        interactions: [{
          ...(m.gift.cooldown ? { cooldown: m.gift.cooldown } : {}),
          on_interact: {
            filters: { all_of: [fam('player'), wants.length === 1 ? wants[0] : { any_of: wants }] },
            event: group('gift'),
            target: 'self',
          },
          use_item: true,
          spawn_items: { table: `loot_tables/entities/${NS}_${m.id}_gift.json` },
          play_sounds: 'random.orb',
          interact_text: `action.interact.${NS}.${m.gift.message}`,
        }],
      },
    },
  };
}

export function buildEntity(m) {
  const t = m.traits;
  const hostile = m.kind === 'hostile';
  // Defenders: the knights, the castle archers, the royal family and the warhorses (the raiders go for them).
  const families = [m.id, NS, ...(hostile ? ['monster', `${NS}_raider`] : [`${NS}_defender`]), 'mob'];
  const groups = {};
  const events = {};
  const spawned = [];
  if (m.kind === 'companion') {
    Object.assign(groups, companionGroups(m));
    events[group('on_tame')] = { remove: { component_groups: [group('wild'), group('wanderer')] }, add: { component_groups: [group('tame')] } };
    events[group('spawn_tame')] = { remove: { component_groups: [group('wild'), group('wanderer')] }, add: { component_groups: [group('tame')] } };
    spawned.push(group('wild'));
  }
  if (m.gift) {
    Object.assign(groups, giftGroups(m));
    events[group('gift')] = {};
    spawned.push(group('ungifted'));
  }
  // Wanderers despawn; residents of a castle (the script that calls them up fires `settle`) stay put.
  if (m.kind !== 'hostile' || m.resident) {
    groups[group('wanderer')] = { 'minecraft:despawn': { despawn_from_distance: {} } };
    events[group('settle')] = { remove: { component_groups: [group('wanderer')] } };
    if (m.spawn.length) spawned.push(group('wanderer'));
  }
  if (spawned.length) events['minecraft:entity_spawned'] = { add: { component_groups: spawned } };

  const components = {
    'minecraft:type_family': { family: families },
    'minecraft:collision_box': { width: m.size[0], height: m.size[1] },
    'minecraft:health': { value: m.health, max: m.health },
    'minecraft:movement': { value: m.speed },
    ...(m.attack ? { 'minecraft:attack': { damage: m.attack } } : {}),
    'minecraft:knockback_resistance': { value: m.knockbackResistance ?? 0 },
    'minecraft:follow_range': { value: m.followRange ?? 16, max: m.followRange ?? 16 },
    'minecraft:experience_reward': { on_death: `query.last_hit_by_player ? ${m.xp} : 0` },
    'minecraft:loot': { table: `loot_tables/entities/${NS}_${m.id}.json` },
    'minecraft:nameable': {},
    'minecraft:physics': {},
    'minecraft:is_hidden_when_invisible': {},
    'minecraft:breathable': { total_supply: 15, suffocate_time: 0 },
    'minecraft:pushable': { is_pushable: true, is_pushable_by_piston: true },
    ...(hostile && !m.resident ? { 'minecraft:despawn': { despawn_from_distance: {} } } : {}),
    // A guard (the dragon) keeps to where it was put: its lair.
    ...(m.guard ? { 'minecraft:home': { restriction_radius: m.guard, restriction_type: 'random_movement' }, 'minecraft:behavior.go_home': { priority: 4, interval: 60, speed_multiplier: 1.0, goal_radius: 4 } } : {}),
    ...(m.traits.fireImmune ? { 'minecraft:fire_immune': {} } : {}),
    'minecraft:conditional_bandwidth_optimization': {},
    'minecraft:hurt_on_condition': { damage_conditions: [{ filters: { test: 'in_lava', subject: 'self' }, cause: 'lava', damage_per_tick: 4 }] },
    ...(m.ride ? { 'minecraft:variable_max_auto_step': { base_value: 1.0625, jump_prevented_value: 1.0625 } } : {}),
    ...damageSensor(m),
    ...movement(m),
    ...attack(m),
    ...targets(m),
    ...(m.kind === 'passive' || (m.kind === 'companion' && !m.attack) ? { 'minecraft:behavior.panic': { priority: 1, speed_multiplier: 1.3 } } : {}),
    'minecraft:ambient_sound_interval': { event_name: 'ambient', range: 16, value: m.sounds.interval },
    ...(m.attack ? { 'minecraft:behavior.hurt_by_target': { priority: 1, alert_same_type: true } } : {}),
    'minecraft:behavior.look_at_player': { priority: 9, look_distance: 8, probability: 0.02 },
    'minecraft:behavior.random_look_around': { priority: 10 },
  };

  return {
    format_version: '1.21.90',
    'minecraft:entity': {
      description: {
        identifier: `${NS}:${m.id}`, spawn_category: hostile ? 'monster' : 'creature', is_spawnable: true, is_summonable: true,
        // The warhorse's barding (scripts/warhorse.js puts it on; the client shows its bones).
        ...(m.barding ? { properties: { [`${NS}:barded`]: { type: 'bool', default: false, client_sync: true } } } : {}),
      },
      ...(Object.keys(groups).length ? { component_groups: groups } : {}),
      components,
      ...(Object.keys(events).length ? { events } : {}),
    },
  };
}

// ---------------------------------------------------------------- spawning

function spawnCondition(m, s) {
  const tags = s.biomes.flatMap((b) => {
    if (!BEDROCK_BIOMES[b]) throw new Error(`${m.id}: unknown biome group "${b}"`);
    return BEDROCK_BIOMES[b];
  });
  const tests = tags.map((value) => ({ test: 'has_biome_tag', operator: '==', value }));
  const where = {
    night: { 'minecraft:spawns_on_surface': {}, 'minecraft:brightness_filter': { min: 0, max: 7, adjust_for_weather: true } },
    day: { 'minecraft:spawns_on_surface': {}, 'minecraft:brightness_filter': { min: 8, max: 15, adjust_for_weather: false } },
    any: { 'minecraft:spawns_on_surface': {} },
    underground: { 'minecraft:spawns_underground': {}, 'minecraft:brightness_filter': { min: 0, max: 7, adjust_for_weather: true }, 'minecraft:height_filter': { min: -63, max: 20 } },
  }[s.placement];
  if (!where) throw new Error(`${m.id}: unknown placement "${s.placement}"`);
  return {
    ...where,
    ...(m.kind === 'hostile' ? { 'minecraft:difficulty_filter': { min: 'easy', max: 'hard' } } : {}),
    'minecraft:weight': { default: s.weight },
    'minecraft:herd': { min_size: s.group[0], max_size: s.group[1] },
    'minecraft:density_limit': { surface: 2, underground: 2 },
    'minecraft:biome_filter': tests.length === 1 ? tests[0] : { any_of: tests },
  };
}

export function buildSpawnRules(m) {
  if (!m.spawn.length) return null;
  return {
    format_version: '1.8.0',
    'minecraft:spawn_rules': {
      description: { identifier: `${NS}:${m.id}`, population_control: m.kind === 'hostile' ? 'monster' : 'animal' },
      conditions: m.spawn.map((s) => spawnCondition(m, s)),
    },
  };
}

// ---------------------------------------------------------------- loot

export function buildLoot(pools) {
  return {
    pools: pools.map((l) => ({
      rolls: 1,
      ...(l.chance ? { conditions: [{ condition: 'random_chance_with_looting', chance: l.chance, looting_multiplier: l.chance / 2 }] } : {}),
      entries: [{
        type: 'item', name: itemId(l.item), weight: 1,
        functions: [{ function: 'set_count', count: { min: l.min, max: l.max } }, ...(l.chance ? [] : [{ function: 'looting_enchant', count: { min: 0, max: 1 } }])],
      }],
    })),
  };
}

// ---------------------------------------------------------------- the siege engines

/**
 * A trebuchet or a catapult: it stands where it is put and can't be pushed. Using it
 * (scripts/siege.js) loads it or fires it; its `loaded` property shows the stone in
 * the sling. Only players can break it (sneak and hit it to pick it up).
 */
export function buildEngine(e) {
  const no = (cause) => ({ cause, deals_damage: 'no' });
  return {
    format_version: '1.21.90',
    'minecraft:entity': {
      description: {
        identifier: `${NS}:${e.id}`, is_spawnable: false, is_summonable: true,
        properties: { [`${NS}:loaded`]: { type: 'int', range: [0, 2], default: 0, client_sync: true } },
      },
      components: {
        'minecraft:type_family': { family: [e.id, 'siege_engine', NS, 'inanimate'] },
        'minecraft:collision_box': { width: e.size[0], height: e.size[1] },
        'minecraft:health': { value: e.health, max: e.health },
        'minecraft:physics': {},
        'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
        'minecraft:knockback_resistance': { value: 1 },
        'minecraft:interact': {
          interactions: [{ on_interact: { filters: fam('player') }, interact_text: `action.interact.${NS}.siege` }],
        },
        'minecraft:breathable': { total_supply: 15, suffocate_time: 0, breathes_water: true, breathes_air: true },
        'minecraft:damage_sensor': {
          triggers: [
            no('fall'), no('suffocation'), no('drowning'),
            { on_damage: { filters: { test: 'is_family', subject: 'other', operator: '!=', value: 'player' } }, deals_damage: 'no' },
          ],
        },
        'minecraft:loot': { table: `loot_tables/entities/${NS}_${e.id}.json` },
        'minecraft:nameable': {},
        'minecraft:persistent': {},
      },
    },
  };
}

/**
 * A boulder or a fire pot in flight. It has no physics of its own: scripts/siege.js flies it,
 * tick by tick, with src/machines.mjs FLIGHT (the same as the Java edition's projectiles), and
 * decides what happens where it lands.
 */
export function buildMissile(m) {
  return {
    format_version: '1.21.90',
    'minecraft:entity': {
      description: { identifier: `${NS}:${m.id}`, is_spawnable: false, is_summonable: true },
      components: {
        'minecraft:type_family': { family: [m.id, 'siege_missile', NS, 'inanimate'] },
        'minecraft:collision_box': { width: m.size[0], height: m.size[1] },
        'minecraft:physics': { has_gravity: false, has_collision: false },
        'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
        'minecraft:damage_sensor': { triggers: [{ cause: 'all', deals_damage: 'no' }] },
        'minecraft:health': { value: 1, max: 1 },
        'minecraft:fire_immune': {},
        'minecraft:breathable': { total_supply: 15, suffocate_time: 0, breathes_water: true, breathes_air: true },
        'minecraft:conditional_bandwidth_optimization': { default_values: { max_optimized_distance: 0, max_dropped_ticks: 0, use_motion_prediction_hints: true } },
      },
    },
  };
}

/** The fire arrow: an arrow that burns what it hits and sets fire where it lands. */
export function buildFireArrow(a) {
  return {
    format_version: '1.21.90',
    'minecraft:entity': {
      description: { identifier: `${NS}:fire_arrow`, is_spawnable: false, is_summonable: true, runtime_identifier: 'minecraft:arrow' },
      component_groups: { [group('gone')]: { 'minecraft:instant_despawn': {} } },
      components: {
        'minecraft:type_family': { family: ['arrow', 'fire_arrow', NS] },
        'minecraft:collision_box': { width: 0.25, height: 0.25 },
        'minecraft:projectile': {
          on_hit: {
            impact_damage: { damage: a.damage, knockback: true, semi_random_diff_damage: false, destroy_on_hit: false, catch_fire: true },
            catch_fire: { fire_affected_by_griefing: true },
            stick_in_ground: { shake_time: 0.35 },
          },
          hit_sound: 'bow.hit', power: 1.6, gravity: 0.05, uncertainty_base: 16, uncertainty_multiplier: 4, anchor: 1, offset: [0, -0.1, 0], should_bounce: true,
        },
        'minecraft:physics': {},
        'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
        'minecraft:timer': { looping: false, time: 30, time_down_event: { event: group('gone') } },
        'minecraft:conditional_bandwidth_optimization': { default_values: { max_optimized_distance: 80, max_dropped_ticks: 7, use_motion_prediction_hints: true } },
      },
      events: { [group('gone')]: { add: { component_groups: [group('gone')] } } },
    },
  };
}
