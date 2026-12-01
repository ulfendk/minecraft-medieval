// In-game texts (both editions) and website texts, in English and Danish.
import { NS } from './lib/constants.mjs';

export const LOCALES = ['en_US', 'da_DK'];

const GAME = {
  en_US: {
    description: 'Stone castles, knights and Black Knights, archers with fire arrows, the King and the Princess, warhorses, swords and armour, trebuchets and catapults, and dragons on their hoards.',
    egg: (name) => `${name} Spawn Egg`,
    itemGroup: 'Knights & Castles',
    gift_king: 'Arise, Sir Knight! Take this for your service.',
    gift_princess: 'What lovely flowers! Here – a golden apple for you.',
    giftKingText: 'Give gold',
    giftPrincessText: 'Give flowers',
    rideText: 'Ride',
    siegeText: 'Load or fire',
    tamed: 'The knight bows. He will serve you now!',
    horseTamed: 'The warhorse is yours. Use it with an empty hand to ride.',
    barded: 'Your warhorse wears its barding.',
    reward: 'A royal reward!',
    kitBuilt: 'A castle tower!',
    kitNoRoom: 'There is no room for the tower here.',
    loaded: 'Loaded. Look at what you want to hit and use it to fire.',
    needAmmo: 'Load it first: use it with %s.',
    reloading: 'Still being hauled back…',
    tooClose: 'Too close – aim further away.',
    fired: 'Loose!',
    portcullisUp: 'The portcullis rises.',
    portcullisDown: 'The portcullis comes down.',
  },
  da_DK: {
    description: 'Stenborge, riddere og sorte riddere, bueskytter med brandpile, kongen og prinsessen, krigsheste, sværd og rustninger, blider og katapulter og drager på deres skatte.',
    egg: (name) => `${name}-spawnæg`,
    itemGroup: 'Riddere og borge',
    gift_king: 'Rejs dig, herr ridder! Tag dette for din tjeneste.',
    gift_princess: 'Hvor er de smukke! Her – et gyldent æble til dig.',
    giftKingText: 'Giv guld',
    giftPrincessText: 'Giv blomster',
    rideText: 'Rid',
    siegeText: 'Lad eller affyr',
    tamed: 'Ridderen bukker. Nu tjener han dig!',
    horseTamed: 'Krigshesten er din. Brug den med tom hånd for at ride.',
    barded: 'Din krigshest har sit dækken på.',
    reward: 'En kongelig belønning!',
    kitBuilt: 'Et borgtårn!',
    kitNoRoom: 'Der er ikke plads til tårnet her.',
    loaded: 'Ladt. Kig på det, du vil ramme, og brug den for at affyre.',
    needAmmo: 'Lad den først: brug den med %s.',
    reloading: 'Den bliver stadig trukket tilbage …',
    tooClose: 'For tæt på – sigt længere væk.',
    fired: 'Fyr!',
    portcullisUp: 'Faldgitteret hejses op.',
    portcullisDown: 'Faldgitteret går ned.',
  },
};

const DA_ITEMS = {
  longsword: 'Langsværd',
  knights_sword: 'Riddersværd',
  great_sword: 'Tohåndssværd',
  lance: 'Lanse',
  longbow: 'Langbue',
  fire_arrow: 'Brandpil',
  knights_plate_helmet: 'Ridderhjelm',
  knights_plate_chestplate: 'Ridderbrynje',
  knights_plate_leggings: 'Ridderbenskinner',
  knights_plate_boots: 'Ridderstøvler',
  squires_mail_helmet: 'Væbnerhjelm',
  squires_mail_chestplate: 'Væbnerringbrynje',
  squires_mail_leggings: 'Væbnerbenbrynje',
  squires_mail_boots: 'Væbnerstøvler',
  black_knight_helm: 'Den Sorte Ridders hjelm',
  crown: 'Krone',
  hennin: 'Prinsessehat',
  warhorse_barding: 'Hestedækken',
  royal_reward: 'Kongelig belønning',
  trebuchet: 'Blide',
  catapult: 'Katapult',
  fire_pot: 'Brandkrukke',
  castle_kit: 'Borgtårn-byggesæt',
  dragonslayer: 'Dragedræber',
  dragon_scale: 'Drageskæl',
};

const DA_BLOCKS = {
  castle_stone: 'Borgsten',
  castle_flagstones: 'Borgfliser',
  portcullis: 'Faldgitter',
  throne: 'Trone',
  heraldic_shield: 'Våbenskjold',
};

/** Item name in a locale (English names live in src/items.mjs). */
export function itemName(locale, item) {
  if (locale === 'en_US') return item.name;
  if (DA_ITEMS[item.id]) return DA_ITEMS[item.id];
  throw new Error(`No Danish name for ${item.id}`);
}

/** Block name in a locale (English names live in src/blocks.mjs). */
export function blockName(locale, block) {
  if (locale === 'en_US') return block.name;
  if (DA_BLOCKS[block.id]) return DA_BLOCKS[block.id];
  throw new Error(`No Danish name for ${block.id}`);
}

/** Names of the beings, the engines and the missiles, per locale (the website uses the same). */
export const NAMES = {
  en_US: {
    knight: 'Knight', black_knight: 'Black Knight', castle_archer: 'Castle Archer', raider_archer: 'Raider Archer',
    king: 'King', princess: 'Princess', warhorse: 'Warhorse', dragon: 'Dragon',
    trebuchet: 'Trebuchet', catapult: 'Catapult', boulder: 'Boulder', fire_pot: 'Fire Pot', fire_arrow: 'Fire Arrow',
  },
  da_DK: {
    knight: 'Ridder', black_knight: 'Sort ridder', castle_archer: 'Borgbueskytte', raider_archer: 'Røverbueskytte',
    king: 'Konge', princess: 'Prinsesse', warhorse: 'Krigshest', dragon: 'Drage',
    trebuchet: 'Blide', catapult: 'Katapult', boulder: 'Kampesten', fire_pot: 'Brandkrukke', fire_arrow: 'Brandpil',
  },
};

const snake = (k) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/** Bedrock .lang entries as [key, value] pairs (tools/java.mjs converts them for Java). */
export function langEntries(locale, { creatures, items, blocks, version }) {
  const g = GAME[locale];
  const n = NAMES[locale];
  return [
    ['pack.description', `${g.description} v${version}`],
    ...creatures.flatMap((m) => [
      [`entity.${NS}:${m.id}.name`, n[m.id]],
      [`item.spawn_egg.entity.${NS}:${m.id}.name`, g.egg(n[m.id])],
    ]),
    ...['trebuchet', 'catapult', 'boulder', 'fire_pot', 'fire_arrow'].map((id) => [`entity.${NS}:${id}.name`, n[id]]),
    ...items.map((i) => [`item.${NS}:${i.id}.name`, itemName(locale, i)]),
    ...blocks.map((b) => [`tile.${NS}:${b.id}.name`, blockName(locale, b)]),
    ...['gift_king', 'gift_princess', 'tamed', 'horseTamed', 'barded', 'reward', 'kitBuilt', 'kitNoRoom', 'loaded', 'needAmmo', 'reloading', 'tooClose', 'fired', 'portcullisUp', 'portcullisDown']
      .map((k) => [`${NS}.${snake(k)}`, g[k]]),
    [`action.interact.${NS}.gift_king`, g.giftKingText],
    [`action.interact.${NS}.gift_princess`, g.giftPrincessText],
    [`action.interact.${NS}.ride`, g.rideText],
    [`action.interact.${NS}.siege`, g.siegeText],
    [`itemGroup.${NS}`, g.itemGroup],
  ];
}

// ---------------------------------------------------------------- website

export const LANGUAGES = {
  en: { label: 'English', dir: '', htmlLang: 'en', dateLocale: 'en-GB', locale: 'en_US' },
  da: { label: 'Dansk', dir: 'da', htmlLang: 'da', dateLocale: 'da-DK', locale: 'da_DK' },
};

const en = {
  allMods: 'All our mods',
  name: 'Knights & Castles',
  title: 'Knights & Castles – Minecraft add-on and mod',
  description: 'Medieval battles for Minecraft Bedrock and Java Edition: stone castles with a King and a Princess, knights in shining armour and Black Knights, archers with fire arrows, warhorses and lances, swords and plate armour, trebuchets and catapults that hurl boulders at the walls, and dragons guarding their hoards of gold. Free download.',
  tagline: 'Stone castles stand on the plains, banners on the walls and archers on the battlements. The King sits on his throne, the Princess waits in her tower, and the knights ride out on their great warhorses. But at night the Black Knights come with their raiders and their fire arrows – so wheel up the trebuchet and bring the walls down! And deep in the hills, dragons lie on their hoards of gold.',
  download: 'iPad, phone, console & Windows: Bedrock',
  downloadJava: 'Mac & PC: Java Edition',
  which: '<b>Which one do I need?</b> Playing on an <b>iPad</b>, iPhone, Android, Xbox, PlayStation, Switch or Minecraft for Windows? That is <b>Bedrock Edition</b> – take the first download. Playing on a computer with the Minecraft <b>Java Edition</b> launcher (Mac, Windows or Linux)? Take the Java download. Not sure? If you bought Minecraft in the App Store or Google Play, it is Bedrock.',
  bedrockTitle: 'Install on iPad, phone, console or Windows (Bedrock)',
  javaTitle: 'Install on Mac or PC (Java Edition)',
  steps: (link) => [
    `<strong>Download</strong> ${link} on your Windows PC, Android phone or tablet, or iPhone or iPad.`,
    '<strong>Open the file.</strong> Minecraft starts and imports both packs.',
    '<strong>Create or edit a world.</strong> Under <em>Behavior Packs</em>, turn on <em>Knights &amp; Castles</em>. The resource pack is added automatically.',
    '<strong>Ride out onto the plains</strong> – the castles, knights and warhorses are on plains, meadows and savannas – or use the spawn eggs from the creative inventory.',
  ],
  javaSteps: (jar, fabric, api, gecko) => [
    `<strong>Install</strong> ${fabric} for Minecraft 26.3.`,
    `<strong>Download</strong> ${jar}, plus ${api} and ${gecko}.`,
    '<strong>Put all three files</strong> in your <em>mods</em> folder and start Minecraft with the Fabric profile.',
    '<strong>Ride out onto the plains</strong>, or find everything in the <em>Knights &amp; Castles</em> creative tab.',
  ],
  serverNote: (bp, rp) => `Running a server? Use the separate ${bp('behavior pack')} and ${rp('resource pack')}. Xbox, PlayStation and Switch can’t import add-ons from files, but you can join a world or Realm that has the add-on.`,
  upgradeTitle: 'Upgrading to a new version',
  upgradeSteps: [
    '<strong>Download the new version</strong> and open the file. A newer version replaces the one you have, and your worlds use it the next time you load them.',
    '<strong>Still running the old version?</strong> (or Minecraft says it is already installed): go to <em>Settings → Storage</em>, delete Knights &amp; Castles under both <em>Resource Packs</em> and <em>Behavior Packs</em>, then open the new file again.',
    '<strong>Check the world:</strong> in the world’s <em>Edit</em> screen, under <em>Behavior Packs</em> and <em>Resource Packs</em>, make sure Knights &amp; Castles is active. A world you imported or downloaded can carry its own old copy: deactivate it there, save, and activate the new one.',
  ],
  upgradeServer: 'On a server, replace the add-on’s folders in <em>behavior_packs</em> and <em>resource_packs</em> with the new ones and restart it.',
  upgradeJava: 'Delete the old Knights &amp; Castles jar from your <em>mods</em> folder and put the new one in its place. Keep only one version in the folder. If the new version needs a newer Fabric API or GeckoLib, update those too.',
  allVersions: 'All versions',
  latestVersion: 'Latest version',
  released: 'released',
  install: 'Install',
  beingsTitle: 'Who lives here',
  beingsLede: 'The castle folk and their warhorses, the Black Knights who ride against them at night – and the dragons.',
  kinds: { hostile: 'Hostile', neutral: 'Guard', passive: 'Peaceful', companion: 'Can be won over' },
  whereLabel: 'Where',
  whatLabel: 'What it does',
  beings: {
    knight: ['Plains and meadows (rare), and in the castles.', 'A knight in shining plate with a blue tabard, a shield and a longsword. Knights fight monsters and raiders wherever they meet them. Pay one in gold ingots and he serves you: he follows you, sits when told to and fights at your side.'],
    black_knight: ['Plains, meadows, forests and savannas at night, with his raiders.', 'Black plate from head to foot, a red plume, eyes glowing behind the visor and a great two-handed sword. He goes for players, villagers and the castle folk. Beat him and he may drop his helm, his sword or a piece of plate.'],
    castle_archer: ['On the castle walls and on top of the towers from the Castle Tower Kit.', 'A green-hooded archer who shoots fire arrows at monsters and raiders from the battlements. Leave them be and they leave you be.'],
    raider_archer: ['With the Black Knights at night.', 'A masked raider with a longbow and a quiver of fire arrows. Its arrows set you – and the grass, and wooden houses – on fire.'],
    king: ['On his throne in the castle’s keep.', 'The King in his crown and ermine-trimmed robe. Bring him a gold ingot and he rewards your service with a Royal Reward: emeralds, gold, golden apples, fire arrows, a sword, a lance, a piece of plate, barding – once in a while his own crown. At most once a minute.'],
    princess: ['At the top of her tower in the castle.', 'The Princess in her rose-pink gown and tall hennin with a veil. Bring her a flower and she gives you a golden apple (at most once a minute) – and golden apples are what wins a warhorse.'],
    dragon: ['In its lair: a rocky hill in the forests, taigas and windswept hills.', 'A great red dragon with ivory horns, a spiked tail and glowing yellow eyes, lying on its hoard of gold. It never strays far from its treasure, and meets whoever comes near with bursts of fire. Slay it for its scales, gold and diamonds – and the chests of its hoard.'],
    warhorse: ['Plains, meadows and savannas, in small herds, and in the castle stables.', 'A great black destrier with a white blaze and feathered hooves, already saddled. Give it a golden apple and it is yours: use it with an empty hand to ride. Faster and tougher than a horse; at a gallop it knocks aside whatever is in its way. Put Warhorse Barding on it for a blue-and-gold caparison and a steel chanfron – and much less damage.'],
  },
  placesTitle: 'Places to find',
  placesLede: 'Out on the plains, look for the banners. In the hills, look for the dark caves.',
  places: {
    castle: ['The stone castle', 'Rare, on plains and meadows: a curtain wall with battlements and a tower at each corner, a gatehouse with a portcullis (use it to raise it), a courtyard with stables and a well, and the keep – with the King on his throne, the treasury and the armoury, and the Princess at the top of her tower. Knights guard the courtyard and archers the walls. On Java, /locate structure medieval:castle shows the way.'],
    dragon_lair: ['The dragon’s lair', 'A rocky hill in the forests, taigas and windswept hills, grassed over, with a dark cave mouth on one side. Inside, on a heap of gold blocks, lies the dragon, with chests of treasure round its hoard, the bones of those who came before and magma glowing in the floor. On Java, /locate structure medieval:dragon_lair shows the way.'],
    castle_tower: ['The Castle Tower Kit', 'Eight castle stones and a door make a kit that builds a stone tower in front of you, its door turned towards you: a room with a chest, a ladder to the battlements and an archer keeping watch on top.'],
  },
  gearTitle: 'To arms!',
  gearLede: 'Most of it can be crafted. The best you win from the King.',
  engineAlt: 'A trebuchet, loaded',
  gear: [
    ['The trebuchet', 'Oak logs, planks, a lead and cobblestone. Put it down, load it with cobblestone, then look at what you want to hit – up to 96 blocks away – and use it: the counterweight drops, the arm swings over and a boulder flies. Where it lands it knocks a crater into the walls (unless the mobGriefing rule is off). Sneak and hit it to pick it up.'],
    ['The catapult', 'A wheeled mangonel: shorter range (56 blocks), but it reloads twice as fast – and it throws fire pots as well as stones. A fire pot bursts into flames where it lands.'],
    ['Swords', 'The Longsword (iron), the Knight’s Sword (diamond) and the Great Sword – slow, but it hits like a hammer. And the Dragonslayer, forged from a Knight’s Sword and four Dragon Scales.'],
    ['The lance', 'Not much on foot. On a galloping warhorse, the faster you ride the harder it hits.'],
    ['Longbow and fire arrows', 'The longbow shoots harder than a bow. Fire arrows (an arrow and coal) set what they hit on fire, and the grass and wood where they land. On Java a bow and a crossbow shoot them too.'],
    ['Armour', 'Knight’s Plate (about diamond) with a blue tabard and a golden cross, and Squire’s Mail (about iron) with a red surcoat. The Black Knight’s Helm, a crown and a hennin are 3D when worn.'],
    ['Castle blocks', 'Castle stone and flagstones, a portcullis that raises and lowers (use it; on Java, redstone too), the King’s throne and a heraldic shield for the walls.'],
  ],
  itemsTitle: 'All the items and blocks',
  itemsLede: 'Weapons, armour, the siege engines and everything to build a castle with.',
  footerSource: (src, issues) => `Knights &amp; Castles is free and open source. ${src('Source code on GitHub')} · ${issues('Report a problem')}`,
  footerLegal: 'Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.',
};

const da = {
  allMods: 'Alle vores mods',
  name: 'Riddere og borge',
  title: 'Riddere og borge – tilføjelse og mod til Minecraft',
  description: 'Middelalderslag til Minecraft Bedrock og Java Edition: stenborge med en konge og en prinsesse, riddere i skinnende rustning og sorte riddere, bueskytter med brandpile, krigsheste og lanser, sværd og pladerustninger blider og katapulter, der kaster kampesten mod murene, og drager, der vogter deres guldskatte. Gratis download.',
  tagline: 'Stenborgene står på sletterne med skjolde på murene og bueskytter på brystværnet. Kongen sidder på sin trone, prinsessen venter i sit tårn, og ridderne rider ud på deres store krigsheste. Men om natten kommer de sorte riddere med deres røvere og brandpile – så kør bliden frem, og skyd murene ned! Og dybt inde i bakkerne ligger dragerne på deres guldskatte.',
  download: 'iPad, telefon, konsol & Windows: Bedrock',
  downloadJava: 'Mac & pc: Java Edition',
  which: '<b>Hvilken skal jeg bruge?</b> Spiller du på <b>iPad</b>, iPhone, Android, Xbox, PlayStation, Switch eller Minecraft til Windows? Så er det <b>Bedrock Edition</b> – tag den første download. Spiller du på en computer med Minecraft <b>Java Edition</b>-launcheren (Mac, Windows eller Linux)? Så tag Java-downloaden. I tvivl? Hvis Minecraft er købt i App Store eller Google Play, er det Bedrock.',
  bedrockTitle: 'Installér på iPad, telefon, konsol eller Windows (Bedrock)',
  javaTitle: 'Installér på Mac eller pc (Java Edition)',
  steps: (link) => [
    `<strong>Download</strong> ${link} på din Windows-pc, Android-telefon eller -tablet, iPhone eller iPad.`,
    '<strong>Åbn filen.</strong> Minecraft starter og importerer begge pakker.',
    '<strong>Opret eller redigér en verden.</strong> Slå <em>Knights &amp; Castles</em> til under <em>Adfærdspakker</em>. Ressourcepakken kommer automatisk med.',
    '<strong>Rid ud på sletterne</strong> – borgene, ridderne og krigshestene er på sletter, enge og savanner – eller brug spawnæggene fra den kreative oversigt.',
  ],
  javaSteps: (jar, fabric, api, gecko) => [
    `<strong>Installér</strong> ${fabric} til Minecraft 26.3.`,
    `<strong>Download</strong> ${jar} samt ${api} og ${gecko}.`,
    '<strong>Læg alle tre filer</strong> i din <em>mods</em>-mappe, og start Minecraft med Fabric-profilen.',
    '<strong>Rid ud på sletterne</strong>, eller find det hele under fanen <em>Riddere og borge</em> i kreativ tilstand.',
  ],
  serverNote: (bp, rp) => `Kører du en server? Brug den separate ${bp('adfærdspakke')} og ${rp('ressourcepakke')}. Xbox, PlayStation og Switch kan ikke importere tilføjelser fra filer, men du kan deltage i en verden eller Realm, der har tilføjelsen.`,
  upgradeTitle: 'Opdatering til en ny version',
  upgradeSteps: [
    '<strong>Hent den nye version</strong>, og åbn filen. En nyere version erstatter den, du har, og dine verdener bruger den, næste gang du åbner dem.',
    '<strong>Kører den gamle version stadig?</strong> (eller siger Minecraft, at den allerede er installeret): Gå til <em>Indstillinger → Lagerplads</em>, slet Knights &amp; Castles under både <em>Ressourcepakker</em> og <em>Adfærdspakker</em>, og åbn så den nye fil igen.',
    '<strong>Tjek verdenen:</strong> Sørg for, at Knights &amp; Castles er slået til under <em>Adfærdspakker</em> og <em>Ressourcepakker</em>, når du redigerer verdenen. En verden, du har importeret eller hentet, kan have sin egen gamle kopi med: Slå den fra dér, gem, og slå den nye til.',
  ],
  upgradeServer: 'På en server skal du erstatte tilføjelsens mapper i <em>behavior_packs</em> og <em>resource_packs</em> med de nye og genstarte den.',
  upgradeJava: 'Slet den gamle Knights &amp; Castles-jar fra din <em>mods</em>-mappe, og læg den nye i stedet. Hav kun én version i mappen. Kræver den nye version en nyere Fabric API eller GeckoLib, så opdatér dem også.',
  allVersions: 'Alle versioner',
  latestVersion: 'Nyeste version',
  released: 'udgivet',
  install: 'Installér',
  beingsTitle: 'Hvem bor her',
  beingsLede: 'Borgens folk og deres krigsheste, de sorte riddere, der rider imod dem om natten – og dragerne.',
  kinds: { hostile: 'Fjendtlig', neutral: 'Vagt', passive: 'Fredelig', companion: 'Kan vindes' },
  whereLabel: 'Hvor',
  whatLabel: 'Hvad den gør',
  beings: {
    knight: ['Sletter og enge (sjælden) og på borgene.', 'En ridder i skinnende rustning med blå våbenkjortel, skjold og langsværd. Riddere bekæmper monstre og røvere, hvor de møder dem. Betal en ridder med guldbarrer, så tjener han dig: han følger dig, sætter sig på kommando og kæmper ved din side.'],
    black_knight: ['Sletter, enge, skove og savanner om natten med sine røvere.', 'Sort rustning fra top til tå, en rød fjerbusk, øjne, der gløder bag visiret, og et stort tohåndssværd. Han går efter spillere, landsbyboere og borgens folk. Besejr ham, så taber han måske sin hjelm, sit sværd eller en del af rustningen.'],
    castle_archer: ['På borgmurene og oven på tårnene fra borgtårn-byggesættet.', 'En bueskytte i grøn hætte, der skyder brandpile efter monstre og røvere fra brystværnet. Lader du dem være, lader de dig være.'],
    raider_archer: ['Sammen med de sorte riddere om natten.', 'En maskeret røver med langbue og et kogger fuld af brandpile. Pilene sætter ild til dig – og til græsset og træhusene.'],
    king: ['På sin trone i borgens hovedtårn.', 'Kongen i krone og kåbe med hermelin. Giv ham en guldbarre, så belønner han din tjeneste med en kongelig belønning: smaragder, guld, gyldne æbler, brandpile, et sværd, en lanse, en del af en rustning, et hestedækken – en sjælden gang hans egen krone. Højst én gang i minuttet.'],
    princess: ['Øverst i sit tårn på borgen.', 'Prinsessen i rosa kjole og høj prinsessehat med slør. Giv hende en blomst, så giver hun dig et gyldent æble (højst én gang i minuttet) – og gyldne æbler er det, der vinder en krigshest.'],
    dragon: ['I sin hule: en klippebakke i skovene, taigaen og de forblæste bjerge.', 'En stor rød drage med horn af elfenben, en hale med pigge og gule, glødende øjne, der ligger på sin guldskat. Den går aldrig langt fra skatten og møder alle, der kommer nær, med ild. Dræb den for dens skæl, guld og diamanter – og kisterne i dens skat.'],
    warhorse: ['Sletter, enge og savanner i små flokke og i borgens stalde.', 'En stor sort stridshest med hvid blis og fjerede hove – allerede sadlet. Giv den et gyldent æble, så er den din: brug den med tom hånd for at ride. Hurtigere og stærkere end en hest; i galop vælter den alt, hvad der står i vejen. Giv den et hestedækken på, så får den et blå-guld dækken og en stålpandeplade – og tager meget mindre skade.'],
  },
  placesTitle: 'Steder at finde',
  placesLede: 'Ude på sletterne – hold øje med skjoldene. I bakkerne – hold øje med de mørke huler.',
  places: {
    castle: ['Stenborgen', 'Sjælden, på sletter og enge: en ringmur med brystværn og et tårn i hvert hjørne, et porttårn med faldgitter (brug det for at hejse det op), en borggård med stalde og brønd, og hovedtårnet – med kongen på tronen, skatkammeret og våbenkammeret og prinsessen øverst i sit tårn. Riddere vogter borggården og bueskytter murene. På Java viser /locate structure medieval:castle vejen.'],
    dragon_lair: ['Dragens hule', 'En klippebakke i skovene, taigaen og de forblæste bjerge, groet til med græs, med en mørk hulemunding i siden. Indenfor ligger dragen på en bunke guldblokke med kister fulde af skatte omkring sig, knoglerne af dem, der kom før, og magma, der gløder i gulvet. På Java viser /locate structure medieval:dragon_lair vejen.'],
    castle_tower: ['Borgtårn-byggesættet', 'Otte borgsten og en dør giver et byggesæt, der bygger et stentårn foran dig med døren vendt mod dig: et rum med en kiste, en stige op til brystværnet og en bueskytte, der holder vagt på toppen.'],
  },
  gearTitle: 'Til våben!',
  gearLede: 'Det meste kan laves på et arbejdsbord. Det bedste vinder du hos kongen.',
  engineAlt: 'En ladt blide',
  gear: [
    ['Bliden', 'Egestammer, planker, en line og brosten. Sæt den ned, lad den med brosten, kig på det, du vil ramme – op til 96 blokke væk – og brug den: kontravægten falder, armen svinger over, og en kampesten flyver. Hvor den lander, slår den et krater i murene (medmindre spilreglen mobGriefing er slået fra). Snig og slå på den for at samle den op.'],
    ['Katapulten', 'En katapult på hjul: kortere rækkevidde (56 blokke), men den lades dobbelt så hurtigt – og den kaster brandkrukker såvel som sten. En brandkrukke går op i flammer, hvor den lander.'],
    ['Sværd', 'Langsværdet (jern), riddersværdet (diamant) og tohåndssværdet – langsomt, men det rammer som en hammer. Og dragedræberen, smedet af et riddersværd og fire drageskæl.'],
    ['Lansen', 'Ikke meget værd til fods. På en krigshest i galop rammer den hårdere, jo hurtigere du rider.'],
    ['Langbue og brandpile', 'Langbuen skyder hårdere end en bue. Brandpile (en pil og kul) sætter ild til det, de rammer, og til græs og træ, hvor de lander. På Java kan en bue og en armbrøst også skyde dem.'],
    ['Rustninger', 'Ridderrustning (cirka som diamant) med blå våbenkjortel og et gyldent kors og væbnerringbrynje (cirka som jern) med rød kjortel. Den Sorte Ridders hjelm, en krone og en prinsessehat er 3D, når du har dem på.'],
    ['Borgblokke', 'Borgsten og -fliser, et faldgitter, der kan hejses op og ned (brug det; på Java også med redstone), kongens trone og et våbenskjold til murene.'],
  ],
  itemsTitle: 'Alle ting og blokke',
  itemsLede: 'Våben, rustninger, belejringsmaskinerne og alt, du skal bruge for at bygge en borg.',
  footerSource: (src, issues) => `Riddere og borge er gratis og open source. ${src('Kildekode på GitHub')} · ${issues('Meld et problem')}`,
  footerLegal: 'Ikke et officielt Minecraft-produkt. Ikke godkendt af eller tilknyttet Mojang eller Microsoft.',
};

export const STRINGS = { en, da };
