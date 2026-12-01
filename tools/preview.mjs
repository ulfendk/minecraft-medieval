// Renders every being and siege engine (rest pose from several sides, walking, attacking) into
// build/preview/<id>.png, plus build/preview/sheet.png with all of them side by
// side at the same scale.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from './build.mjs';
import { render, sheet } from './render.mjs';
import { NS } from '../src/lib/constants.mjs';
import { ENGINES } from '../src/machines.mjs';

const OUT = 'build/preview';
const { creatures, models } = await build({ quiet: true });
await mkdir(OUT, { recursive: true });

for (const m of [...creatures, ...ENGINES]) {
  const { geo, texture, animations } = models[m.id];
  const get = (n) => animations.animations[`animation.${NS}.${m.id}.${n}`];
  const views = [
    render(geo.geometry, texture, { yaw: 35 }),
    render(geo.geometry, texture, { yaw: 215 }),
    render(geo.geometry, texture, { yaw: 90, pitch: 5 }),
    render(geo.geometry, texture, { yaw: 35, anim: get('walk') ?? get('fire'), time: 0.3 }),
    render(geo.geometry, texture, { yaw: 35, anim: get('attack') ?? get('fire'), time: 0.45 }),
    render(geo.geometry, texture, { yaw: 0, pitch: 10, anim: get(m.anims.roar ? 'roar' : m.anims.cast ? 'cast' : 'idle'), time: 0.4 }),
  ];
  await writeFile(join(OUT, `${m.id}.png`), sheet(views, { cols: 3 }));
}

// All at the same scale, standing on the ground: 3 screen pixels per model pixel.
const scale = 3;
const cell = Math.ceil(3 * 16 * scale * 1.15);
const side = (id) => render(models[id].geo.geometry, models[id].texture, { size: cell, scale, floor: true, yaw: 35 });
await writeFile(join(OUT, 'sheet.png'), sheet([...creatures.map((m) => m.id), ...ENGINES.map((e) => e.id)].map(side), { cols: 4, cell }));
console.log(`Wrote previews to ${OUT}/`);
