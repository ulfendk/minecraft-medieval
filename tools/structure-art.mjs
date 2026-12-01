// Pictures of the castle and the kit tower for the website: each visible block of
// the layout becomes a 4-pixel cube of a model, painted in the block's colours, and
// drawn with the same renderer as the beings.
import { buildGeometry } from '../src/lib/model.mjs';
import { mottle, paintTexture, region, stripes } from '../src/lib/texture.mjs';
import { STRUCTURES } from './structure.mjs';
import { render } from './render.mjs';

const stone = (c) => ({ base: c, layers: [mottle(0.12), region('#6e6a62', ({ j }) => j === 3)] });
const MATERIALS = {
  dirt: { base: '#7a5a3a', layers: [mottle(0.15)] },
  grass: { base: '#5a9a3a', layers: [mottle(0.15)] },
  stone: stone('#b0aa9e'),
  bricks: stone('#8e8c88'),
  mossy: { base: '#7e8a6a', layers: [mottle(0.2)] },
  cracked: stone('#848280'),
  cobble: { base: '#7a7a7a', layers: [mottle(0.25, { scale: 2 })] },
  flag: { base: '#9a968c', layers: [mottle(0.08)] },
  path: { base: '#8a8478', layers: [mottle(0.25, { scale: 2 })] },
  planks: { base: '#7a5634', layers: [stripes('#5e4024', { axis: 1, period: 2, width: 0.25, warp: 0 })] },
  log: { base: '#4a3420', layers: [stripes('#3a2614', { axis: 0, period: 3, width: 0.3, warp: 1 })] },
  table: '#a8885a',
  fence: '#6a4a2c',
  slab: '#7a5634',
  hay: { base: '#d8b040', layers: [stripes('#a88a20', { axis: 1, period: 2, width: 0.3, warp: 0 })] },
  water: '#3a6ad8',
  grass_plant: '#5a9a3a',
  gold: '#e8b830',
  pink: '#f0a0c0',
  carpet: '#c41c26',
  lantern: { base: '#ffd070', glow: true, shading: 0 },
  chest: { base: '#a8743a', layers: [region('#3a2a1a', ({ j, fh }) => j === Math.floor(fh / 2))] },
  ladder: '#8a6a40',
  ladder_east: '#8a6a40',
  ladder_west: '#8a6a40',
  ladder_south: '#8a6a40',
  throne: '#a01828',
  shield: '#2a48a8',
  portcullis: { base: '#3a3c42', layers: [region('#5a5c62', ({ i, j }) => i % 2 === 0 || j % 2 === 0)] },
  stone_rock: { base: '#8a8a8a', layers: [mottle(0.15)] },
  andesite: { base: '#8a8a86', layers: [mottle(0.2, { scale: 2 })] },
  mossy_cobble: { base: '#6a7a5a', layers: [mottle(0.25, { scale: 2 })] },
  raw_gold: { base: '#d8a040', layers: [mottle(0.2)] },
  bone: '#e8e0c8',
  magma: { base: '#e05a1a', glow: true, shading: 0 },
  cobweb: '#e8e8e8',
  lair_heart: '#7a7a7a',
  castle_heart: '#9a968c',
  tower_heart: '#9a968c',
};

/** The structure (above its foundation) as a model of cubes, one per visible block. */
/** Rock and earth of the dragon's lair, cut away at the front so the hoard shows. */
const ROCK = new Set(['stone_rock', 'andesite', 'mossy_cobble', 'grass', 'dirt', 'cobweb']);

export function structureModel(name, B = 2) {
  const st = STRUCTURES[name];
  const full = st.layout();
  const cut = name === 'dragon_lair';
  const l = cut ? { ...full, at: (x, y, z) => (y >= st.spec.skirt && z > 13 && ROCK.has(full.at(x, y, z)) ? 'air' : full.at(x, y, z)) } : full;
  const [sx, sy, sz] = l.size;
  const skirt = st.spec.skirt;
  const solid = (x, y, z) => {
    if (x < 0 || z < 0 || x >= sx || z >= sz || y >= sy) return false;
    if (y < skirt - 1) return true;
    const k = l.at(x, y, z);
    return !!k && k !== 'air';
  };
  const cubes = [];
  for (let x = 0; x < sx; x++)
    for (let y = skirt - 1; y < sy; y++)
      for (let z = 0; z < sz; z++) {
        const kind = l.at(x, y, z);
        if (!kind || kind === 'air') continue;
        const hidden = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].every(([dx, dy, dz]) => solid(x + dx, y + dy, z + dz));
        if (hidden) continue;
        // Model space faces -z; the door (south, +z) should face the viewer, so mirror z.
        const small = ['carpet', 'lantern', 'grass_plant', 'fence', 'ladder', 'ladder_east', 'ladder_west', 'ladder_south', 'shield'].includes(kind);
        const inset = small ? B / 4 : 0, s = small ? B / 2 : B;
        cubes.push({
          origin: [(x - sx / 2) * B + inset, (y - skirt + 1) * B, (sz / 2 - z - 1) * B + inset],
          size: [s, kind === 'carpet' ? 1 : s, s],
          mat: MATERIALS[kind] ? kind : 'planks',
        });
      }
  return { bones: [{ name: 'root', pivot: [0, 0, 0], cubes }] };
}

/** A PNG of a structure, seen from the front left and a little above. */
export function structurePicture(name, { size = 640, yaw = 30, pitch = 28 } = {}) {
  const geo = buildGeometry(`geometry.art.${name}`, structureModel(name));
  return render(geo.geometry, paintTexture(geo, MATERIALS, { shading: 0.1 }), { size, yaw, pitch });
}
