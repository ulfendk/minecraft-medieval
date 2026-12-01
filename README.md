# Knights & Castles

A Minecraft **Bedrock Edition** add-on and **Java Edition** (Fabric) mod of medieval battles: stone castles with a King on his throne and a Princess in her tower, knights in shining armour and the Black Knights who raid at night, archers with fire arrows, warhorses and lances, swords and plate armour, trebuchets and catapults that hurl boulders at the walls – and dragons guarding their hoards of gold.

**Download and info: https://ulfendk.github.io/minecraft-medieval/** (på dansk: https://ulfendk.github.io/minecraft-medieval/da/)

![Everyone, and the siege engines](https://ulfendk.github.io/minecraft-medieval/img/lineup.png)

## Features
### Who lives here
| Being | Kind | Where | What it does |
| --- | --- | --- | --- |
| Knight | Can be won over (gold ingots) | Plains and meadows (rare), castles | Fights monsters and raiders. Paid in gold, he follows you, sits when told to and fights at your side |
| Black Knight | Hostile | Plains, meadows, forests, savannas at night | Black plate, glowing eyes, a great sword. May drop his helm, his sword or plate |
| Castle Archer | Guard | Castle walls, kit towers | Shoots fire arrows at monsters and raiders |
| Raider Archer | Hostile | With the Black Knights | Masked, with a longbow and fire arrows |
| King | Peaceful | The castle's throne room | A gold ingot for a Royal Reward (once a minute) |
| Princess | Peaceful | Her tower in the castle | A flower for a golden apple (once a minute) |
| Dragon | Hostile | Its lair in forests, taigas and windswept hills | Lies on its hoard of gold and never strays far from it; bursts of fire for whoever comes near. Drops Dragon Scales, gold and diamonds |
| Warhorse | Can be won over (golden apple) | Plains, meadows, savannas, castle stables | Use it with an empty hand to ride. Faster and tougher than a horse; at a gallop it runs down what is in its way. Wears Warhorse Barding |

### The castle
Rare, on plains and meadows: a curtain wall with battlements and a tower at each corner, a gatehouse with a portcullis (use it to raise it), a courtyard with stables and a well, and the keep – the throne room with the King, the armoury and the treasury chests, and the Princess at the top of her tower. Two knights guard the courtyard, four archers the walls, and two warhorses stand in the stables. On Java: `/locate structure medieval:castle`. The **Castle Tower Kit** builds a smaller stone tower with an archer on top, its door towards you.

### The dragon's lair
A rocky hill in the forests, taigas and windswept hills, with a dark cave mouth in its side. Inside, on a heap of gold blocks, lies the dragon, with three chests of treasure round its hoard, the bones of those who came before and magma glowing in the floor. On Java: `/locate structure medieval:dragon_lair`.

### Things
| Item | What it does | Crafting |
| --- | --- | --- |
| Trebuchet | Load it with cobblestone, look at what you want to hit (10–96 blocks) and use it. The boulder knocks a crater in walls (unless `mobGriefing` is off). Sneak and hit it to pick it up | Oak logs, planks, a lead, cobblestone |
| Catapult | The same, 8–56 blocks, reloads twice as fast, and also throws Fire Pots | Oak log, planks, slabs, string |
| Fire Pot | Catapult ammunition that bursts into flames | Bricks, coal, a fire charge |
| Longsword, Knight's Sword, Great Sword | Iron, diamond and a slow two-handed blade that hits like a hammer | Iron / diamonds, gold, a stick |
| Dragonslayer | The best sword of all | A Knight's Sword and four Dragon Scales |
| Dragon Scale | For the Dragonslayer | From dragons and their hoards |
| Lance | Hits harder the faster your mount goes | Iron, a stick, blue wool |
| Longbow | Its arrows hit harder | A bow, string and sticks |
| Fire Arrow | Sets what it hits on fire, and grass and wood where it lands. On Java, bows and crossbows shoot them too | An arrow and coal (or charcoal) |
| Knight's Plate, Squire's Mail | Armour about as good as diamond / iron | Iron and gold / chains |
| Black Knight's Helm, Crown, Hennin | 3D headgear | Dropped / gold and an emerald / pink and white wool |
| Warhorse Barding | Use it on your warhorse: a blue-and-gold caparison and a steel chanfron, and much less damage | Iron, blue wool, gold |
| Royal Reward | Open it: emeralds, gold, golden apples, fire arrows, swords, a lance, plate, barding – rarely the crown | Only from the King |
| Castle Tower Kit | Builds a stone tower in front of you | Castle stone and a door |
| Castle Stone, Castle Flagstones, Portcullis, Throne, Heraldic Shield | Castle blocks. The portcullis raises and lowers with every portcullis block joined to it (use it; on Java also redstone) | Stone bricks, iron bars, dark oak, wool, gold |

English and Danish texts.

## Install
1. Download `KnightsAndCastles.mcaddon` from the [latest release](https://github.com/ulfendk/minecraft-medieval/releases/latest).
2. Open it on Windows, Android or iOS. Minecraft imports both packs.
3. In your world settings, turn on **Knights & Castles** under *Behavior Packs*.

Requires Minecraft Bedrock 1.21.90 or newer.

### Java Edition
1. Install [Fabric Loader](https://fabricmc.net/use/installer/) for Minecraft 26.3.
2. Download `knights-and-castles-fabric-<version>.jar` from the [latest release](https://github.com/ulfendk/minecraft-medieval/releases/latest), plus [Fabric API](https://modrinth.com/mod/fabric-api) and [GeckoLib](https://modrinth.com/mod/geckolib).
3. Put all three in your `mods` folder.

## Development
Everything is generated from code, the same way as [Christmas](https://github.com/ulfendk/minecraft-christmas) and [Star Knights](https://github.com/ulfendk/minecraft-star-knights): models, textures, icons, animations, blocks, armour and the castle come from the specs in `src/`.

```sh
npm ci
npm run build      # writes build/behavior_pack, build/resource_pack and the Java resources
npm run validate   # static checks, mostly for the resource pack
npm test           # spec checks: recipes, loot, names, the castle, siege aiming
npm run preview    # renders every being and engine to build/preview/*.png
npm run package    # dist/*.mcaddon and *.mcpack
npm run site       # the website, in build/site/
npm run test:server  # loads the packs in a Bedrock Dedicated Server and runs the self tests (needs Docker)

cd java                       # Java edition (needs JDK 25; run `npm run build` first)
./gradlew build               # the Fabric mod jar in java/build/libs
./gradlew runGameTest         # server-side game tests: beings, gifts, knights and warhorses, the trebuchet, fire arrows, portcullis, tower kit, castle
./gradlew runClientGameTest   # starts a client and screenshots everyone and the castle
./gradlew runClient           # play it
```

Each being is one spec in `src/creatures/medieval.mjs`: its kind, stats, weapon, taming items, gifts, spawn rules, a body built with `src/lib/giant.mjs` (with a sword, a bow, a shield and a helm) or, for the warhorse, its own bones, texture recipes and animations. The siege engines, their missiles and the aiming (`siegeShot`) are in `src/machines.mjs`; the castle and the kit tower are block layouts in `src/castle.mjs` that `tools/structure.mjs` writes as a Bedrock `.mcstructure` (placed by a world-generation feature; a marker block calls up who lives there, since features can't place entities) and a Java structure template (placed by a jigsaw structure, residents included).

On Bedrock the Script API in `src/packs/behavior_pack/scripts/` runs the siege engines and flies their missiles (`siege.js`), the warhorse's barding and charge, the lance and the longbow (`knights.js`), and the castle's residents, rewards, the tower kit and the portcullis (`castle.js`). On Java the same rules are in `SiegeEngine`, `Missile`, `Warhorse`, `FireArrow`, `LanceItem`, `LongbowItem`, `RewardItem`, `CastleKitItem` and `PortcullisBlock`, reading the numbers from the JSON that `tools/java.mjs` writes to `java/src/generated/resources`.

| Path | What it is |
| --- | --- |
| `src/creatures/` | The eight beings |
| `src/machines.mjs` | The trebuchet, the catapult, their missiles and the fire arrow |
| `src/items.mjs`, `src/blocks.mjs` | Items, armour, blocks (with painted textures), recipes and icons |
| `src/castle.mjs`, `src/lair.mjs` | The castle, the kit tower and the dragon's lair |
| `src/i18n.mjs` | English and Danish texts for the game and the website |
| `src/lib/` | Generators: body plans, model + UV packing, textures, animations, entity JSON, pack icon |
| `src/packs/` | Hand-written pack files, including the Script API code in `behavior_pack/scripts/` |
| `tools/` | Build, validation, preview renderer, structures, packaging, website, server test, Java resources |
| `test/` | Spec tests |
| `java/` | The Fabric mod (Java edition) |

### Releases
Bump `version` in `package.json`, add a section to `CHANGELOG.md`, then push a tag such as `v0.1.0`. The release workflow builds and tests both editions, publishes a GitHub Release with the files, and updates the website.

## Support

If you enjoy our mods, you can support us on [GitHub Sponsors](https://github.com/sponsors/ulfendk) or [Buy Me a Coffee](https://buymeacoffee.com/ulfendk).

## License
MIT. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
