// The stone castle and the tower that the Castle Tower Kit builds, as block layouts
// that tools/structure.mjs writes for both editions. Coordinates: x east, y up, z
// south; the gate is in the south wall. Below the floor (`skirt` layers) is a
// foundation of stone and dirt so the castle sits firmly on uneven ground.
//
// The castle: a curtain wall with battlements and four corner towers, a gatehouse
// with a portcullis, a courtyard with stables and a well, and the keep: the King's
// throne room, with the Princess's tower rising from its corner. Archers stand on the
// walls, knights in the courtyard and warhorses in the stables.

export const CASTLE = {
  size: 31,
  skirt: 3,
  clear: 22, // layers above the floor (the princess's tower is the tallest part)
  wall: 6, // curtain wall height (the walkway is on top of it)
  tower: 10, // corner and gate tower height
  keep: [9, 5, 21, 15], // x0, z0, x1, z1 of the keep's walls
  keepHeight: 11,
  princessTower: [19, 1, 23, 5], // x0, z0, x1, z1
  princessHeight: 19,
  gate: [14, 16], // x range of the gate opening
  gateHeight: 4,
  stables: [3, 19, 8, 26], // x0, z0, x1, z1 (along the west wall)
  well: [24, 21],
  throne: [15, 6],
  chests: { armoury: [10, 6], treasury: [20, 14] },
  // Bedrock: one in about this many chunks of plains; Java: spacing and separation in chunks.
  bedrockChance: 420,
  javaSpacing: 40,
  javaSeparation: 16,
};

/** The heart (Bedrock marker block, under the floor) and who lives here, relative to the corner. */
function castleResidents(S) {
  const C = CASTLE;
  const w = C.wall;
  return [
    { type: 'king', pos: [C.throne[0], S, C.throne[1] + 2] },
    { type: 'princess', pos: [21, S + C.princessHeight - 4, 3] },
    { type: 'knight', pos: [13, S, 20] },
    { type: 'knight', pos: [17, S, 20] },
    { type: 'warhorse', pos: [5, S, 21] },
    { type: 'warhorse', pos: [5, S, 24] },
    { type: 'castle_archer', pos: [2, S + w, 15] },
    { type: 'castle_archer', pos: [28, S + w, 15] },
    { type: 'castle_archer', pos: [10, S + w, 28] },
    { type: 'castle_archer', pos: [20, S + w, 28] },
  ];
}

export function castleLayout() {
  const C = CASTLE;
  const N = C.size, S = C.skirt, last = N - 1;
  const [kx0, kz0, kx1, kz1] = C.keep;
  const [px0, pz0, px1, pz1] = C.princessTower;
  const [sx0, sz0, sx1, sz1] = C.stables;
  const heart = [15, S - 1, 18];
  const between = (v, a, b) => v >= a && v <= b;
  // Merlons stand on every other block along the outer edge of a wall top.
  const merlon = (x, z) => (x + z) % 2 === 0;
  const stoneAt = (x, y, z) => ((x * 7 + y * 13 + z * 5) % 11 === 0 ? 'mossy' : (x * 3 + y * 5 + z * 11) % 13 === 0 ? 'cracked' : 'bricks');

  const at = (x, y, z) => {
    const h = y - S;
    // Foundation
    if (h < 0) {
      if (x === heart[0] && z === heart[2] && y === heart[1]) return 'castle_heart';
      if (h === -1) return between(x, 1, last - 1) && between(z, 1, last - 1) ? 'flag' : 'grass';
      return h === -2 ? 'dirt' : 'stone';
    }

    // The princess's tower: a tall square tower with a room at the top.
    if (between(x, px0, px1) && between(z, pz0, pz1)) {
      const ring = x === px0 || x === px1 || z === pz0 || z === pz1;
      const top = C.princessHeight;
      const room = top - 5; // floor of her room
      if (h > top + 1) return 'air';
      if (h === top + 1) return ring && merlon(x, z) ? 'stone' : 'air';
      if (h === top) return ring ? 'stone' : 'planks';
      if (ring) {
        // Windows round her room, and a door from the keep's roof.
        if (between(h, room + 1, room + 2) && (x === px0 + 2 || z === pz0 + 2)) return 'air';
        if (h >= C.keepHeight + 1 && h <= C.keepHeight + 2 && x === px0 + 1 && z === pz1) return 'air';
        return 'stone';
      }
      if (h === room) return x === px0 + 2 && z === pz1 - 1 ? 'ladder' : 'planks';
      if (h === room + 1 && x === px0 + 1 && z === pz0 + 1) return 'lantern';
      if (h === room + 1 && x === px1 - 1 && z === pz0 + 1) return 'pink';
      if (x === px0 + 2 && z === pz1 - 1 && h > C.keepHeight && h < room) return 'ladder';
      if (h <= C.keepHeight) return 'stone';
      return 'air';
    }

    // The keep
    if (between(x, kx0, kx1) && between(z, kz0, kz1)) {
      const ring = x === kx0 || x === kx1 || z === kz0 || z === kz1;
      const H = C.keepHeight;
      if (h > H + 1) return 'air';
      if (h === H + 1) return ring && merlon(x, z) ? 'stone' : 'air';
      if (h === H) return x === kx0 + 2 && z === kz1 - 1 ? 'ladder' : 'stone';
      if (ring) {
        // The great door in the south wall, tall windows all round.
        if (z === kz1 && between(x, 14, 16) && h <= 3) return 'air';
        if (h >= 2 && h <= 4 && !(z === kz1 && between(x, 13, 17)) && (x === kx0 || x === kx1 ? z % 3 === 1 : x % 3 === 0)) return 'air';
        if (h >= 7 && h <= 8 && (x === kx0 || x === kx1 ? z % 4 === 2 : x % 4 === 1)) return 'air';
        return stoneAt(x, y, z);
      }
      // An upper floor halfway up, with a ladder up from the hall to the roof.
      if (h === 6) return x === kx0 + 2 && z === kz1 - 1 ? 'ladder' : 'planks';
      if (x === kx0 + 2 && z === kz1 - 1) return 'ladder';
      if (h === 0) {
        const [tx, tz] = C.throne;
        if (x === tx && z === tz) return 'throne';
        if ((x === tx - 1 || x === tx + 1) && z === tz) return 'gold';
        if (x === tx && z > tz && z < kz1) return 'carpet';
        if (x === C.chests.armoury[0] && z === C.chests.armoury[1]) return 'chest';
        if (x === C.chests.treasury[0] && z === C.chests.treasury[1]) return 'chest';
        if ((x === kx0 + 1 || x === kx1 - 1) && (z === kz0 + 1 || z === kz1 - 1)) return 'lantern';
        if (between(x, 11, 12) && between(z, 9, 12)) return 'table';
        if (between(x, 18, 19) && between(z, 9, 12)) return 'table';
      }
      // Heraldic shields on the wall behind the throne.
      if (h === 3 && z === kz0 + 1 && (x === 12 || x === 18 || x === 15)) return 'shield';
      return 'air';
    }

    // Corner towers (5 x 5, standing out a block from the walls).
    const corner = (x <= 4 || x >= last - 4) && (z <= 4 || z >= last - 4);
    if (corner) {
      const cx0 = x <= 4 ? 0 : last - 4, cz0 = z <= 4 ? 0 : last - 4;
      const ring = x === cx0 || x === cx0 + 4 || z === cz0 || z === cz0 + 4;
      if (h > C.tower + 1) return 'air';
      if (h === C.tower + 1) return ring && merlon(x, z) ? 'stone' : 'air';
      if (h === C.tower) return 'stone';
      if (ring && h >= 6 && h <= 7 && (x === cx0 + 2 || z === cz0 + 2)) return 'air';
      return ring || h < C.wall ? stoneAt(x, y, z) : 'air';
    }

    // The gatehouse: two towers either side of the gate, joined over the arch.
    if (z >= last - 4 && between(x, 11, 19)) {
      const inGate = between(x, C.gate[0], C.gate[1]);
      if (h > C.tower + 1) return 'air';
      if (h === C.tower + 1) return (z === last - 4 || z === last || x === 11 || x === 19) && merlon(x, z) ? 'stone' : 'air';
      if (h === C.tower) return 'stone';
      if (inGate && h < C.gateHeight) {
        if (z === last - 1) return 'portcullis';
        return 'air';
      }
      if (inGate && h === C.gateHeight && z === last - 1) return 'air';
      if (h >= 6 && h <= 7 && (x === 12 || x === 18) && z === last) return 'air';
      return stoneAt(x, y, z);
    }

    // Curtain walls: two blocks thick, a walkway on top and merlons on the outside.
    const wallX = x === 1 || x === 2 || x === last - 1 || x === last - 2;
    const wallZ = z === 1 || z === 2 || z === last - 1 || z === last - 2;
    if ((wallX && between(z, 1, last - 1)) || (wallZ && between(x, 1, last - 1))) {
      if (h < C.wall) return stoneAt(x, y, z);
      const outer = x === 1 || x === last - 1 || z === 1 || z === last - 1;
      if (h === C.wall && outer) return merlon(x, z) ? 'stone' : 'air';
      if (h === C.wall && (x === 2 || x === last - 2 || z === 2 || z === last - 2) && h === C.wall && x % 6 === 0 && z % 6 === 0) return 'lantern';
      return 'air';
    }
    if (x === 0 || x === last || z === 0 || z === last) return h === 0 ? 'air' : 'air';

    // Ladders up to the walkway inside the west and east walls.
    if ((x === 3 && z === 12) || (x === last - 3 && z === 12)) return h < C.wall ? (x === 3 ? 'ladder_east' : 'ladder_west') : 'air';

    // The stables: a timber lean-to against the west wall with hay and a fence.
    if (between(x, sx0, sx1) && between(z, sz0, sz1)) {
      if (h === 3) return 'slab';
      if (h > 3) return 'air';
      if (x === sx1 && (z === sz0 || z === sz1)) return 'log';
      if (z === sz0 || z === sz1) return 'fence';
      if (x === sx1 && h === 0 && !between(z, 21, 24)) return 'fence';
      if (x === sx0 && h === 0 && (z === sz0 + 1 || z === sz1 - 1)) return 'hay';
      return 'air';
    }

    // The well.
    const [wx, wz] = C.well;
    if (Math.abs(x - wx) <= 1 && Math.abs(z - wz) <= 1) {
      const centre = x === wx && z === wz;
      if (h === 0) return centre ? 'water' : 'cobble';
      if (h <= 2 && !centre && (x !== wx && z !== wz)) return 'fence';
      if (h === 3) return 'slab';
      return 'air';
    }

    // The courtyard: a gravel path from the gate to the keep, the rest grass.
    if (h === 0 && between(x, 14, 16) && z > kz1) return 'path';
    if (h === 0 && (x + z * 3) % 17 === 0) return 'grass_plant';
    return 'air';
  };

  return {
    size: [N, S + C.clear, N],
    at,
    heart,
    residents: castleResidents(S),
  };
}

// ---------------------------------------------------------------- the kit tower

/** A small square tower: one room, a ladder to the roof and battlements, a chest, and an archer on top. */
export const TOWER = {
  size: 9,
  skirt: 2,
  clear: 11,
  height: 8,
  door: 4,
};

export function towerLayout() {
  const T = TOWER;
  const N = T.size, S = T.skirt, last = N - 1;
  const heart = [4, S - 1, 4];
  const at = (x, y, z) => {
    const h = y - S;
    const edge = x === 0 || x === last || z === 0 || z === last;
    const ring = x === 1 || x === last - 1 || z === 1 || z === last - 1;
    if (h < 0) {
      if (x === heart[0] && y === heart[1] && z === heart[2]) return 'tower_heart';
      return h === -1 ? 'flag' : 'stone';
    }
    if (edge) return h === 0 ? null : 'air';
    if (h > T.height + 1) return 'air';
    if (h === T.height + 1) return ring && (x + z) % 2 === 0 ? 'stone' : 'air';
    if (h === T.height) return x === 2 && z === 2 ? 'ladder_south' : 'stone';
    if (ring) {
      if (z === last - 1 && x === T.door && h <= 1) return 'air';
      if (h >= 3 && h <= 4 && (x === 4 || z === 4) && !(z === last - 1)) return 'air';
      return (x * 7 + y * 13 + z * 5) % 9 === 0 ? 'mossy' : 'bricks';
    }
    if (x === 2 && z === 2) return 'ladder_south';
    if (h === 0 && x === last - 2 && z === 2) return 'chest';
    if (h === 0 && x === last - 2 && z === last - 2) return 'lantern';
    if (h === 2 && x === 4 && z === 2) return 'shield';
    return 'air';
  };
  return {
    size: [N, S + T.clear, N],
    at,
    heart,
    residents: [{ type: 'castle_archer', pos: [6, S + T.height + 1, 6] }],
  };
}
