// Every being in the add-on, in the order they appear in the creative menu and on the website.
import { blackKnight, castleArcher, dragon, king, knight, princess, raiderArcher, warhorse } from './medieval.mjs';

export const CREATURES = [knight, blackKnight, castleArcher, raiderArcher, king, princess, warhorse, dragon];

export const KINDS = ['hostile', 'neutral', 'passive', 'companion'];
for (const c of CREATURES) {
  if (!KINDS.includes(c.kind)) throw new Error(`${c.id}: unknown kind ${c.kind}`);
  if (c.kind === 'companion' && !c.tame) throw new Error(`${c.id}: companions need tame items`);
}
