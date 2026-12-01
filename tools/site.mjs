// Builds the GitHub Pages site into build/site/.
// The latest release is looked up in the browser (GitHub API), with the version
// from package.json as the fallback, so the page stays current between deploys.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { build } from './build.mjs';
import { render, sheet } from './render.mjs';
import { items } from '../src/items.mjs';
import { blocks, TEXTURES } from '../src/blocks.mjs';
import { blockName, itemName, LANGUAGES, NAMES, STRINGS } from '../src/i18n.mjs';
import { ENGINES, trebuchet } from '../src/machines.mjs';
import { FILE_NAME as F } from '../src/lib/constants.mjs';
import { structurePicture } from './structure-art.mjs';

const OUT = 'build/site';
const RP = 'build/resource_pack';
const repo = process.env.GITHUB_REPOSITORY ?? process.env.SITE_REPO ?? 'ulfendk/minecraft-medieval';
const [owner, name] = repo.split('/');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function upscale(buf, k) {
  const src = PNG.sync.read(buf);
  const out = new PNG({ width: src.width * k, height: src.height * k });
  for (let y = 0; y < out.height; y++)
    for (let x = 0; x < out.width; x++) {
      const s = ((Math.floor(y / k) * src.width) + Math.floor(x / k)) * 4;
      out.data.set(src.data.subarray(s, s + 4), (y * out.width + x) * 4);
    }
  return PNG.sync.write(out);
}

const { creatures, models, version } = await build({ quiet: true });
await mkdir(join(OUT, 'img', 'beings'), { recursive: true });
await mkdir(join(OUT, 'img', 'items'), { recursive: true });

// Every being at the same scale, standing on the ground, the siege engines and the places.
for (const m of creatures) {
  const { geo, texture } = models[m.id];
  await writeFile(join(OUT, 'img', 'beings', `${m.id}.png`), render(geo.geometry, texture, { yaw: 35, size: 320, scale: Math.min(7, 190 / (m.size[1] * 16)), floor: true }));
}
await writeFile(join(OUT, 'img', 'engine.png'), render(models[trebuchet.id].geo.geometry, models[trebuchet.id].texture, { yaw: 125, pitch: 15, size: 640 }));
await mkdir(join(OUT, 'img', 'places'), { recursive: true });
for (const name of ['castle', 'dragon_lair', 'castle_tower']) await writeFile(join(OUT, 'img', 'places', `${name}.png`), structurePicture(name, { size: 560 }));
// All of them side by side, for the README.
const lineupCell = 240;
await writeFile(join(OUT, 'img', 'lineup.png'), sheet([...creatures.map((m) => render(models[m.id].geo.geometry, models[m.id].texture, { yaw: 35, size: lineupCell, scale: 4.5, floor: true })), ...ENGINES.map((e) => render(models[e.id].geo.geometry, models[e.id].texture, { yaw: 125, pitch: 15, size: lineupCell }))], { cols: 9, cell: lineupCell, background: [42, 56, 96, 255] }));
for (const item of items) await writeFile(join(OUT, 'img', 'items', `${item.id}.png`), upscale(item.icon, 4));
for (const b of blocks) await writeFile(join(OUT, 'img', 'items', `${b.id}.png`), upscale(TEXTURES[b.icon ?? b.tex], 4));
await copyFile(join(RP, 'pack_icon.png'), join(OUT, 'img', 'icon.png'));
await copyFile(join(RP, 'pack_icon.png'), join(OUT, 'favicon.png'));

const releases = `https://github.com/${repo}/releases`;

/** A heater shield with a golden cross beside the section headings. */
const CREST = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 4 H27 V15 C27 23 21 27 16 30 C11 27 5 23 5 15 Z" fill="#2a48a8" stroke="#e8e8ec" stroke-width="2"/><path d="M14.5 6 H17.5 V27 H14.5 Z M7 12 H25 V15 H7 Z" fill="#e8b830"/></svg>';
const dl = (file) => `${releases}/latest/download/${file}`;
const STONE_ROW = '<div class="battlements" aria-hidden="true"></div>';

const ROOT_URL = `https://${owner}.github.io/${name}/`;
// The index of all our mods, which every mod's site links back to.
const INDEX_URL = `https://${owner}.github.io/minecraft-index/`;

/** Builds the page for one language. Pages for other languages live in a subfolder. */
function page(lang) {
  const L = LANGUAGES[lang];
  const t = STRINGS[lang];
  const up = L.dir ? '../' : '';
  const link = (href) => (text) => `<a href="${href}">${esc(text)}</a>`;
  const home = `${INDEX_URL}${L.dir ? L.dir + '/' : ''}`;
  const names = NAMES[L.locale];

  const beingHtml = creatures.map((m) => {
    const [where, what] = t.beings[m.id];
    return `
      <article class="card ${m.id}">
        <div class="portrait"><img src="${up}img/beings/${m.id}.png" alt="${esc(names[m.id])}" loading="lazy" width="320" height="320"></div>
        <div class="card-body">
          <h3>${esc(names[m.id])} <span class="kind ${m.kind}">${esc(t.kinds[m.kind])}</span></h3>
          <p>${esc(what)}</p>
          <p class="meta"><b>${esc(t.whereLabel)}:</b> ${esc(where)}</p>
        </div>
      </article>`;
  }).join('');

  const itemHtml = [...items.map((i) => [i.id, itemName(L.locale, i)]), ...blocks.map((b) => [b.id, blockName(L.locale, b)])].map(([id, n]) => `
        <li><img src="${up}img/items/${id}.png" alt="" width="48" height="48"><span>${esc(n)}</span></li>`).join('');

  const placeHtml = Object.entries(t.places).map(([id, [title, text]]) => `
      <article class="place ${id}">
        <img src="${up}img/places/${id}.png" alt="${esc(title)}" loading="lazy" width="560" height="560">
        <div><h3>${esc(title)}</h3><p>${esc(text)}</p></div>
      </article>`).join('');

  const switcher = Object.entries(LANGUAGES)
    .filter(([code]) => code !== lang)
    .map(([code, other]) => `<a class="lang" href="${up}${other.dir ? other.dir + '/' : ''}" hreflang="${other.htmlLang}" lang="${other.htmlLang}">${esc(other.label)}</a>`)
    .join('');
  const alternates = Object.values(LANGUAGES)
    .map((other) => `<link rel="alternate" hreflang="${other.htmlLang}" href="${ROOT_URL}${other.dir ? other.dir + '/' : ''}">`)
    .join('\n');

const html = `<!doctype html>
<html lang="${L.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.description)}">
${alternates}
<link rel="icon" href="${up}favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@700&family=Pixelify+Sans:wght@500&display=swap" rel="stylesheet">
<style>
:root {
  --bg: #f4efe4; --surface: #fffdf7; --ink: #23201c; --muted: #655e54; --line: #ddd3c0;
  --accent: #2a48a8; --accent-ink: #fff; --green: #a01828; --gold: #c8961e; --chip: #ebe3d2;
  --sky-from: #1c2550; --sky-to: #c8607a;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #15161b; --surface: #1f2128; --ink: #efe8da; --muted: #b0a896; --line: #33353e;
    --accent: #8aa4ff; --accent-ink: #0c1230; --green: #ff7a8a; --gold: #f2c25a; --chip: #2a2c35;
    --sky-from: #0a0e24; --sky-to: #5a2a4a;
  }
}
:root[data-theme="dark"] {
  --bg: #15161b; --surface: #1f2128; --ink: #efe8da; --muted: #b0a896; --line: #33353e;
  --accent: #8aa4ff; --accent-ink: #0c1230; --green: #ff7a8a; --gold: #f2c25a; --chip: #2a2c35;
  --sky-from: #0a0e24; --sky-to: #5a2a4a;
}
* { box-sizing: border-box; }
html { overflow-x: hidden; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; overflow-x: hidden;
  background-image: radial-gradient(circle at 20% 10%, rgb(42 72 168 / .07), transparent 40%), radial-gradient(circle at 80% 60%, rgb(200 150 30 / .07), transparent 45%); background-attachment: fixed; }
img { image-rendering: pixelated; max-width: 100%; height: auto; }
a { color: var(--accent); }
h1, h2 { font-family: "Cinzel Decorative", Georgia, serif; font-weight: 700; line-height: 1.1; letter-spacing: .01em; }
h3 { font-family: "Pixelify Sans", system-ui, sans-serif; font-weight: 500; }
.wrap { max-width: 1100px; margin: 0 auto; padding: 0 16px; }

/* The hero: a sunset sky over a stone wall with battlements. */
header.hero { position: relative; color: #fff8ec; background: radial-gradient(ellipse at 75% 85%, rgb(255 214 120 / .45), transparent 45%), linear-gradient(180deg, var(--sky-from), var(--sky-to)); padding: 56px 0 110px; overflow: hidden; }
header.hero::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 70px;
  background: linear-gradient(var(--bg), var(--bg)) bottom / 100% 44px no-repeat, linear-gradient(90deg, var(--bg) 50%, transparent 50%) top / 64px 26px repeat-x; }
.hero .wrap { position: relative; z-index: 1; display: grid; grid-template-columns: auto 1fr; gap: 32px; align-items: center; }
.hero img.icon { width: 168px; height: 168px; border-radius: 16px; border: 4px solid #fff3df; box-shadow: 0 0 0 4px #c8961e, 0 10px 40px rgb(0 0 0 / .45); }
.hero h1 { font-size: clamp(2.4rem, 7vw, 4.4rem); margin: 0 0 8px; color: #fff; text-shadow: 0 3px 0 #2a48a8, 0 6px 24px rgb(0 0 0 / .5); }
.hero p { margin: 0 0 20px; font-size: 1.12rem; max-width: 56ch; color: #e8eefc; }
.actions { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.btn { display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px; border-radius: 12px; font-weight: 700; text-decoration: none; background: #2a48a8; color: #fff; box-shadow: 0 4px 0 #16285e, 0 0 0 2px rgb(255 255 255 / .25) inset; }
.btn.green { background: #a01828; box-shadow: 0 4px 0 #5e0e18, 0 0 0 2px rgb(255 255 255 / .25) inset; }
.btn:hover { transform: translateY(-1px); filter: brightness(1.06); }
.btn.ghost { background: transparent; color: #fff3df; box-shadow: inset 0 0 0 2px rgb(255 243 223 / .6); }
.version { font-size: .95rem; color: #dfe6f7; }
.version strong { color: #fff; }
.which { margin: 16px 0 6px; background: rgb(255 255 255 / .08); border: 1px dashed rgb(255 243 223 / .45); border-radius: 12px; padding: 10px 14px; max-width: 64ch; font-size: .95rem; color: #fff3df; }
.which b { color: #fff; }
.hero .langs { position: relative; z-index: 2; display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: -20px; margin-bottom: 16px; align-items: center; }
.hero .langs a { color: #fff3df; font: 600 .9rem system-ui, sans-serif; text-decoration: none; padding: 4px 12px; border-radius: 999px; box-shadow: inset 0 0 0 1.5px rgb(255 243 223 / .55); background: transparent; cursor: pointer; }
.hero .langs a:hover, .hero .langs button:hover { background: rgb(255 255 255 / .12); }
.langs span { display: inline-flex; gap: 8px; align-items: center; }
.reload { display: inline-grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: #fff3df; box-shadow: inset 0 0 0 1.5px currentColor; cursor: pointer; }
.reload svg { width: 16px; height: 16px; }

main section { padding: 48px 0 8px; }
h2 { font-size: clamp(2.1rem, 5vw, 2.8rem); margin: 0 0 6px; color: var(--accent); display: flex; align-items: center; gap: 10px; }
h2 svg { width: 34px; height: 34px; flex: none; }
.lede { color: var(--muted); margin: 0 0 24px; max-width: 70ch; font-size: 1.05rem; }
.steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; padding: 0; list-style: none; counter-reset: s; }
.steps li { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 16px 16px 16px 58px; position: relative; box-shadow: 0 2px 0 var(--line); }
.steps li::before { counter-increment: s; content: counter(s); position: absolute; left: 16px; top: 14px; width: 30px; height: 30px; border-radius: 50%; background: var(--accent); color: var(--accent-ink); display: grid; place-items: center; font-weight: 700; box-shadow: 0 0 0 3px var(--gold); }
.note { color: var(--muted); font-size: .92rem; }
h3.edition { margin: 22px 0 10px; font: 700 1.15rem/1.2 system-ui, -apple-system, "Segoe UI", sans-serif; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; }
/* Gift-tag cards with a ribbon across the top. */
.card { position: relative; background: var(--surface); border: 1px solid var(--line); border-radius: 16px; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 6px 18px rgb(60 30 10 / .08); }
.card::before { content: ""; position: absolute; top: 0; left: 0; right: 0; height: 8px; background: linear-gradient(90deg, #2a48a8 50%, #c8961e 50%) 0 0 / 24px 8px repeat-x; z-index: 1; pointer-events: none; }
.portrait { aspect-ratio: 1; display: grid; place-items: center; background: linear-gradient(180deg, #6a8ad0 0, #c8d8f0 66%, #6ab04a 66%, #4a8e36 100%); }\n.black_knight .portrait, .raider_archer .portrait { background: linear-gradient(180deg, #0a0e24 0, #2a2a5a 66%, #3a5a2a 66%, #2a4420 100%); }
.portrait img { width: 100%; height: auto; }
.card-body { padding: 14px 16px 16px; position: relative; z-index: 2; background: var(--surface); }
.card h3 { margin: 0 0 6px; font-size: 1.35rem; }
.card p { margin: 0 0 10px; }
.card .meta { color: var(--muted); font-size: .95rem; }
.kind { font: 600 .72rem/1 system-ui, sans-serif; padding: 4px 8px; border-radius: 999px; vertical-align: middle; background: var(--chip); color: var(--muted); }
.kind.hostile { background: #3a2a20; color: #ffb48a; }
.kind.companion { background: var(--green); color: #fff; }
.places { display: grid; gap: 20px; }
.place { display: grid; grid-template-columns: minmax(0, 280px) 1fr; gap: 20px; align-items: center; background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 16px; box-shadow: 0 6px 18px rgb(60 30 10 / .08); }
.place img { border-radius: 12px; background: linear-gradient(180deg, #8aa8e0, #e8d8c0); }
.place h3 { margin: 0 0 6px; font-size: 1.4rem; color: var(--green); }
.place p { margin: 0; }
.engine { display: block; margin: 0 auto 16px; max-width: 560px; width: 100%; filter: drop-shadow(0 12px 18px rgb(0 0 0 / .2)); }
.features { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
.feature { background: var(--surface); border: 1px solid var(--line); border-left: 6px solid var(--green); border-radius: 14px; padding: 18px; }
.feature:nth-child(2n) { border-left-color: var(--accent); }
.feature h3 { margin: 0 0 6px; font-size: 1.15rem; }
.feature p { margin: 0; color: var(--muted); }
.items { display: flex; flex-wrap: wrap; gap: 12px; list-style: none; padding: 0; }
.items li { display: flex; align-items: center; gap: 10px; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 8px 14px 8px 8px; }
footer { margin-top: 56px; padding: 28px 0 40px; border-top: 4px double var(--line); color: var(--muted); font-size: .9rem; }
@media (max-width: 640px) {
  .hero .wrap { grid-template-columns: 1fr; text-align: center; justify-items: center; }
  .hero img.icon { width: 120px; height: 120px; }
  .actions { justify-content: center; }
  .place { grid-template-columns: 1fr; }
}
</style>
</head>
<body>
<header class="hero">
  <nav class="langs wrap"><a class="home" href="${home}">← ${esc(t.allMods)}</a><span>${switcher}<button class="reload" type="button" aria-label="${lang === 'da' ? 'Genindlæs' : 'Reload'}" title="${lang === 'da' ? 'Genindlæs' : 'Reload'}" onclick="location.replace(location.pathname + '?r=' + Date.now() + location.hash)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg></button></span></nav>
  <div class="wrap">
    <img class="icon" src="${up}img/icon.png" alt="" width="160" height="160">
    <div>
      <h1>${esc(t.name)}</h1>
      <p>${esc(t.tagline)}</p>
      <div class="actions">
        <a class="btn" id="download" href="${dl(`${F}.mcaddon`)}">⬇ ${esc(t.download)}</a>
        <a class="btn green" href="${dl(`${F}-fabric.jar`)}">⬇ ${esc(t.downloadJava)}</a>
        <a class="btn ghost" href="${releases}">${esc(t.allVersions)}</a>
      </div>
      <p class="which">${t.which}</p>
      <p class="version" id="version">${esc(t.latestVersion)}: <strong>${esc(version)}</strong></p>
    </div>
  </div>
</header>
<main class="wrap">
  <section id="install">
    <h2>${CREST}${esc(t.install)}</h2>
    <h3 class="edition">${esc(t.bedrockTitle)}</h3>
    <ol class="steps">
${t.steps(`<a href="${dl(`${F}.mcaddon`)}">${F}.mcaddon</a>`).map((step) => `      <li>${step}</li>`).join('\n')}
    </ol>
    <p class="note">${t.serverNote(link(dl(`${F}_BP.mcpack`)), link(dl(`${F}_RP.mcpack`)))}</p>
    <h3 class="edition">${esc(t.javaTitle)}</h3>
    <ol class="steps">
${t.javaSteps(
    `<a href="${dl(`${F}-fabric.jar`)}">${F}-fabric.jar</a>`,
    '<a href="https://fabricmc.net/use/installer/">Fabric Loader</a>',
    '<a href="https://modrinth.com/mod/fabric-api">Fabric API</a>',
    '<a href="https://modrinth.com/mod/geckolib">GeckoLib</a>',
  ).map((step) => `      <li>${step}</li>`).join('\n')}
    </ol>
    <h3 class="edition">${esc(t.upgradeTitle)}</h3>
    <ol class="steps">
${t.upgradeSteps.map((step) => `      <li>${step}</li>`).join('\n')}
    </ol>
    <p class="note">${t.upgradeServer}</p>
    <p>${t.upgradeJava}</p>
  </section>

  <section id="beings">
    <h2>${CREST}${esc(t.beingsTitle)}</h2>
    <p class="lede">${esc(t.beingsLede)}</p>
    <div class="grid">${beingHtml}
    </div>
  </section>

  <section id="places">
    <h2>${CREST}${esc(t.placesTitle)}</h2>
    <p class="lede">${esc(t.placesLede)}</p>
    <div class="places">${placeHtml}
    </div>
  </section>

  <section id="gear">
    <h2>${CREST}${esc(t.gearTitle)}</h2>
    <p class="lede">${esc(t.gearLede)}</p>
    <img class="engine" src="${up}img/engine.png" alt="${esc(t.engineAlt)}" width="560" height="560" loading="lazy">
    <div class="features">
${t.gear.map(([title, text]) => `      <div class="feature"><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`).join('\n')}
    </div>
  </section>

  <section id="items">
    <h2>${CREST}${esc(t.itemsTitle)}</h2>
    <p class="lede">${esc(t.itemsLede)}</p>
    <ul class="items">${itemHtml}
    </ul>
  </section>
</main>
<footer>
  <div class="wrap">
    <p>${t.footerSource(link(`https://github.com/${repo}`), link(`https://github.com/${repo}/issues`))}</p>
    <p>${esc(t.footerLegal)}</p>
    <p>${lang === 'da' ? 'Kan du lide vores mods? Støt os på' : 'Enjoy our mods? Support us on'} ${link('https://github.com/sponsors/ulfendk')('GitHub Sponsors')} · ${link('https://buymeacoffee.com/ulfendk')('Buy Me a Coffee')}</p>
    <p>${link(home)(`← ${t.allMods}`)}</p>
  </div>
</footer>
<script>
// Latest release from GitHub
fetch('https://api.github.com/repos/${owner}/${name}/releases/latest')
  .then((r) => (r.ok ? r.json() : null))
  .then((rel) => {
    if (!rel || !rel.tag_name) return;
    const date = new Date(rel.published_at).toLocaleDateString('${L.dateLocale}', { year: 'numeric', month: 'long', day: 'numeric' });
    document.getElementById('version').innerHTML = '${t.latestVersion}: <strong>' + rel.tag_name.replace(/^v/, '') + '</strong> · ${t.released} ' + date;
  })
  .catch(() => {});

// Reload when a new release has been published. The site is redeployed with every release
// and writes version.json; compare it with the version this page was built with.
const PAGE_VERSION = '${version}';
let reloading = false;
function checkForUpdate() {
  if (reloading || document.hidden) return;
  fetch('${up}version.json?t=' + Date.now(), { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((v) => {
      if (!v || !v.version || v.version === PAGE_VERSION) return;
      // Reload once per new version: if the cached page is still the old one, don't loop.
      let tried = null;
      try { tried = sessionStorage.getItem('medieval-reloaded-for'); } catch {}
      if (tried === v.version) return;
      try { sessionStorage.setItem('medieval-reloaded-for', v.version); } catch {}
      reloading = true;
      location.reload();
    })
    .catch(() => {});
}
setInterval(checkForUpdate, 10 * 60 * 1000);
checkForUpdate();
document.addEventListener('visibilitychange', checkForUpdate);

</script>
</body>
</html>
`;
  return html;
}

for (const [lang, L] of Object.entries(LANGUAGES)) {
  const dir = join(OUT, L.dir);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), page(lang));
}
await writeFile(join(OUT, '.nojekyll'), '');
await writeFile(join(OUT, 'version.json'), JSON.stringify({ version }) + '\n');
console.log(`Site written to ${OUT}/ (${Object.keys(LANGUAGES).join(' + ')}, repo ${repo})`);
