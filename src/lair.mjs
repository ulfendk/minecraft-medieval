// The dragon's lair: a rocky hill in the forests, taigas and windswept hills with a dark
// cave mouth in its south side. Inside, on a heap of gold, lies the dragon, with chests of
// treasure round its hoard, the bones of those who came before, cobwebs in the corners and
// magma glowing in the floor. Written by tools/structure.mjs for both editions, like the
// castle (src/castle.mjs). Coordinates: x east, y up, z south.

export const LAIR = {
  size: 25,
  skirt: 3,
  clear: 13,
  hill: [12, 12], // horizontal and vertical radius of the hill
  cave: [8, 8], // of the cave inside it
  mouth: [11, 13], // x range of the cave mouth
  mouthHeight: 5,
  hoard: [12, 9], // x, z of the top of the heap of gold
  chests: [[8, 7], [16, 7], [12, 4]],
  // Bedrock: one in about this many chunks; Java: spacing and separation in chunks.
  bedrockChance: 320,
  javaSpacing: 34,
  javaSeparation: 12,
};

export function lairLayout() {
  const L = LAIR;
  const N = L.size, S = L.skirt, c = (N - 1) / 2;
  const [hr, hh] = L.hill;
  const [cr, ch] = L.cave;
  const heart = [12, S - 1, 15];
  // Inside the hill / the cave: ellipsoids round the floor's centre, a little lumpy.
  const lump = (x, y, z) => ((x * 7 + y * 3 + z * 5) % 5) / 10;
  const inHill = (x, y, z) => ((x - c) ** 2 + (z - c) ** 2) / hr ** 2 + (y * y) / hh ** 2 <= 1 - lump(x, y, z) * 0.15;
  const inCave = (x, y, z) => ((x - c) ** 2 + (z - c + 1) ** 2) / cr ** 2 + (y * y) / ch ** 2 < 1;
  const [hx, hz] = L.hoard;
  const at = (x, y, z) => {
    const h = y - S;
    if (h < 0) {
      if (x === heart[0] && z === heart[2] && y === heart[1]) return 'lair_heart';
      if (h === -1) return inHill(x, 0, z) ? (inCave(x, 0, z) ? 'cobble' : 'stone_rock') : 'grass';
      return h === -2 ? 'dirt' : 'stone_rock';
    }
    if (!inHill(x, h, z)) return h === 0 && ((x - c) ** 2 + (z - c) ** 2) <= (hr + 1) ** 2 ? 'air' : null;
    // The cave mouth, a passage south from the cave to the open air.
    if (x >= L.mouth[0] && x <= L.mouth[1] && z > c && h < L.mouthHeight - (x === L.mouth[0] || x === L.mouth[1] ? 1 : 0)) return 'air';
    if (inCave(x, h, z)) {
      // The hoard: a heap of gold blocks, gold on top, chests round its foot.
      const d = Math.max(Math.abs(x - hx), Math.abs(z - hz));
      if (h === 0 && d <= 3) return d === 3 ? ((x + z) % 3 ? 'raw_gold' : 'air') : 'gold';
      if (h === 1 && d <= 2) return d === 2 ? ((x + z) % 2 ? 'raw_gold' : 'air') : 'gold';
      if (h === 2 && d === 0) return 'gold';
      if (h === 0 && L.chests.some(([cx, cz]) => cx === x && cz === z)) return 'chest';
      // Bones on the floor, magma glowing between them, cobwebs high up at the edges.
      if (h === 0 && (x * 5 + z * 3) % 13 === 0 && d > 3) return 'bone';
      if (h === 0 && (x * 3 + z * 7) % 17 === 0 && d > 3) return 'magma';
      if (h >= ch - 3 && !inCave(x, h + 1, z) && (x + z) % 3 === 0) return 'cobweb';
      return 'air';
    }
    // The rock of the hill, grassed over on top.
    if (!inHill(x, h + 1, z)) return (x + z) % 7 === 0 ? 'mossy_cobble' : 'grass';
    if (!inHill(x, h + 2, z)) return 'dirt';
    return (x * 3 + h * 5 + z * 7) % 6 === 0 ? 'andesite' : (x + h * 2 + z) % 9 === 0 ? 'mossy_cobble' : 'stone_rock';
  };
  return {
    size: [N, S + L.clear, N],
    at,
    heart,
    residents: [{ type: 'dragon', pos: [12, S, 14] }],
  };
}
