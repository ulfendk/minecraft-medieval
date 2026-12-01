package dk.ulfen.medieval;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Predicate;

import dk.ulfen.medieval.block.PortcullisBlock;
import dk.ulfen.medieval.block.ThroneBlock;
import dk.ulfen.medieval.block.WallPlateBlock;
import dk.ulfen.medieval.entity.CompanionBeing;
import dk.ulfen.medieval.entity.FireArrow;
import dk.ulfen.medieval.entity.FriendlyBeing;
import dk.ulfen.medieval.entity.HostileBeing;
import dk.ulfen.medieval.entity.Missile;
import dk.ulfen.medieval.entity.SiegeEngine;
import dk.ulfen.medieval.entity.Warhorse;
import dk.ulfen.medieval.item.CastleKitItem;
import dk.ulfen.medieval.item.FireArrowItem;
import dk.ulfen.medieval.item.LanceItem;
import dk.ulfen.medieval.item.LongbowItem;
import dk.ulfen.medieval.item.RewardItem;
import dk.ulfen.medieval.species.BlockSpec;
import dk.ulfen.medieval.species.Gear;
import dk.ulfen.medieval.species.Species;
import dk.ulfen.medieval.species.SpeciesRegistry;
import net.fabricmc.fabric.api.biome.v1.BiomeModifications;
import net.fabricmc.fabric.api.biome.v1.BiomeSelectionContext;
import net.fabricmc.fabric.api.biome.v1.BiomeSelectors;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
import net.fabricmc.fabric.api.object.builder.v1.entity.FabricDefaultAttributeRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.tags.BiomeTags;
import net.minecraft.tags.TagKey;
import net.minecraft.util.RandomSource;
import net.minecraft.world.Difficulty;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.MobCategory;
import net.minecraft.world.entity.SpawnPlacementTypes;
import net.minecraft.world.entity.SpawnPlacements;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.core.component.DataComponents;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.EquipmentSlotGroup;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.food.FoodProperties;
import net.minecraft.world.item.component.ItemAttributeModifiers;
import net.minecraft.world.item.equipment.Equippable;
import net.minecraft.world.item.equipment.ArmorMaterial;
import net.minecraft.world.item.equipment.ArmorType;
import net.minecraft.world.item.equipment.EquipmentAsset;
import net.minecraft.world.item.equipment.EquipmentAssets;
import net.minecraft.world.item.ToolMaterial;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.SpawnEggItem;
import net.minecraft.world.level.ServerLevelAccessor;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.biome.Biomes;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.level.material.MapColor;

/**
 * Everything the mod adds to the game: the beings, the siege engines and their missiles, the fire
 * arrow, items, armour, blocks, the creative tab and spawns.
 */
public final class MedievalRegistry {
	/** Entity types of the beings by species id, in the order of src/creatures/index.mjs. */
	public static final Map<String, EntityType<? extends Mob>> TYPES = new LinkedHashMap<>();
	public static final Map<String, EntityType<SiegeEngine>> ENGINES = new LinkedHashMap<>();
	public static final Map<String, Item> SPAWN_EGGS = new LinkedHashMap<>();
	public static final Map<String, Item> ITEMS = new LinkedHashMap<>();
	public static final Map<String, Block> BLOCKS = new LinkedHashMap<>();
	public static EntityType<Missile> BOULDER;
	public static EntityType<Missile> FIRE_POT;
	public static EntityType<FireArrow> FIRE_ARROW;

	private MedievalRegistry() {}

	public static Identifier id(String path) {
		return Identifier.fromNamespaceAndPath(Medieval.MOD_ID, path);
	}

	public static Item item(String id) {
		Item i = ITEMS.get(id);
		if (i == null) throw new IllegalArgumentException("Unknown item " + id);
		return i;
	}

	@SuppressWarnings("unchecked")
	public static <T extends Mob> EntityType<T> type(String speciesId) {
		EntityType<? extends Mob> t = TYPES.get(speciesId);
		if (t == null) throw new IllegalArgumentException("Unknown being " + speciesId);
		return (EntityType<T>) t;
	}

	private static <T extends net.minecraft.world.entity.Entity> EntityType<T> entity(String name, EntityType.Builder<T> builder) {
		ResourceKey<EntityType<?>> key = ResourceKey.create(Registries.ENTITY_TYPE, id(name));
		return Registry.register(BuiltInRegistries.ENTITY_TYPE, key, builder.build(key));
	}

	static void register() {
		for (Species s : SpeciesRegistry.all()) registerBeing(s);

		ENGINES.put("trebuchet", entity("trebuchet", EntityType.Builder.of(SiegeEngine::new, MobCategory.MISC).sized(2.2F, 3.0F).clientTrackingRange(10)));
		ENGINES.put("catapult", entity("catapult", EntityType.Builder.of(SiegeEngine::new, MobCategory.MISC).sized(1.6F, 1.6F).clientTrackingRange(10)));
		FabricDefaultAttributeRegistry.register(ENGINES.get("trebuchet"), SiegeEngine.createAttributes(60));
		FabricDefaultAttributeRegistry.register(ENGINES.get("catapult"), SiegeEngine.createAttributes(40));
		BOULDER = entity("boulder", EntityType.Builder.<Missile>of(Missile::new, MobCategory.MISC).noLootTable().sized(0.6F, 0.6F).clientTrackingRange(10).updateInterval(2));
		FIRE_POT = entity("fire_pot", EntityType.Builder.<Missile>of(Missile::new, MobCategory.MISC).noLootTable().sized(0.4F, 0.4F).clientTrackingRange(10).updateInterval(2));
		FIRE_ARROW = entity("fire_arrow", EntityType.Builder.<FireArrow>of(FireArrow::new, MobCategory.MISC).noLootTable().sized(0.5F, 0.5F).eyeHeight(0.13F).clientTrackingRange(4).updateInterval(20));

		registerBlocks();
		registerItems();

		CreativeModeTab tab = FabricCreativeModeTab.builder()
			.title(Component.translatable("itemGroup." + Medieval.MOD_ID))
			.icon(() -> new ItemStack(item("knights_sword")))
			.displayItems((params, out) -> {
				ITEMS.values().forEach(out::accept);
				SPAWN_EGGS.values().forEach(out::accept);
			})
			.build();
		Registry.register(BuiltInRegistries.CREATIVE_MODE_TAB, id("medieval"), tab);
	}

	private static void registerBeing(Species s) {
		EntityType.Builder<? extends Mob> builder = switch (s.kind()) {
			case "hostile" -> EntityType.Builder.<HostileBeing>of(HostileBeing::new, MobCategory.MONSTER);
			case "companion" -> s.ride() != null
				? EntityType.Builder.<Warhorse>of(Warhorse::new, MobCategory.CREATURE)
				: EntityType.Builder.<CompanionBeing>of(CompanionBeing::new, MobCategory.CREATURE);
			default -> EntityType.Builder.<FriendlyBeing>of(FriendlyBeing::new, MobCategory.CREATURE);
		};
		builder.sized(s.width(), s.height()).eyeHeight(s.height() * 0.88F).clientTrackingRange(10);
		if (s.traits().fireImmune()) builder.fireImmune();
		EntityType<? extends Mob> type = entity(s.id(), builder);
		TYPES.put(s.id(), type);
		FabricDefaultAttributeRegistry.register(type, switch (s.kind()) {
			case "hostile" -> HostileBeing.createAttributes(s);
			case "companion" -> CompanionBeing.createAttributes(s);
			default -> FriendlyBeing.createAttributes(s);
		});
		registerSpawns(s, type);
	}

	// ---------------------------------------------------------------- blocks

	private static SoundType soundType(String name) {
		try {
			return (SoundType) SoundType.class.getField(name).get(null);
		} catch (ReflectiveOperationException e) {
			throw new IllegalArgumentException("Unknown sound type " + name, e);
		}
	}

	private static MapColor mapColor(BlockSpec b) {
		return switch (b.id()) {
			case "portcullis" -> MapColor.METAL;
			case "throne" -> MapColor.COLOR_RED;
			case "heraldic_shield" -> MapColor.COLOR_BLUE;
			default -> MapColor.STONE;
		};
	}

	private static void registerBlocks() {
		for (BlockSpec b : SpeciesRegistry.blocks()) {
			BlockBehaviour.Properties p = BlockBehaviour.Properties.of().mapColor(mapColor(b)).sound(soundType(b.sound())).strength(b.hardness(), b.kind().equals("cube") ? 6 : b.hardness() * 3);
			Function<BlockBehaviour.Properties, Block> factory = switch (b.kind()) {
				case "wall" -> props -> new WallPlateBlock(props, b.box());
				case "throne" -> ThroneBlock::new;
				case "portcullis" -> PortcullisBlock::new;
				default -> Block::new;
			};
			if (b.kind().equals("cube") || b.kind().equals("portcullis")) p = p.requiresCorrectToolForDrops();
			if (!b.kind().equals("cube")) p = p.noOcclusion().isViewBlocking((s, l, pos, box) -> false).isSuffocating((s, l, pos) -> false);
			if (b.kind().equals("wall")) p = p.noCollision();
			ResourceKey<Block> key = ResourceKey.create(Registries.BLOCK, id(b.id()));
			BLOCKS.put(b.id(), Registry.register(BuiltInRegistries.BLOCK, key, factory.apply(p.setId(key))));
		}
	}

	// ---------------------------------------------------------------- items

	private static Item register(String name, Function<Item.Properties, Item> factory, Item.Properties props) {
		ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, id(name));
		return Registry.register(BuiltInRegistries.ITEM, key, factory.apply(props.setId(key)));
	}

	/**
	 * A helmet that is a 3D model rather than an armour texture (the Black Knight's helm, the crown,
	 * the hennin): its item model is drawn on the head; it never wears out.
	 */
	private static Item.Properties helmet(Item.Properties p, String id, int armor) {
		return p.component(DataComponents.EQUIPPABLE, Equippable.builder(EquipmentSlot.HEAD).setEquipSound(SoundEvents.ARMOR_EQUIP_IRON).build())
			.attributes(ItemAttributeModifiers.builder()
				.add(Attributes.ARMOR, new AttributeModifier(id(id + "_armor"), armor, AttributeModifier.Operation.ADD_VALUE), EquipmentSlotGroup.HEAD)
				.build());
	}

	private static ResourceKey<EquipmentAsset> asset(String name) {
		return ResourceKey.create(EquipmentAssets.ROOT_ID, id(name));
	}

	/** Knight's Plate: about diamond (with toughness); Squire's Mail: about iron. Both mend with iron. */
	private static final Map<String, ArmorMaterial> ARMOR = Map.of(
		"knights_plate", new ArmorMaterial(33, Map.of(ArmorType.HELMET, 3, ArmorType.CHESTPLATE, 8, ArmorType.LEGGINGS, 6, ArmorType.BOOTS, 3), 10,
			SoundEvents.ARMOR_EQUIP_IRON, 2.0F, 0.0F, TagKey.create(Registries.ITEM, id("repairs_knights_plate")), asset("knights_plate")),
		"squires_mail", new ArmorMaterial(15, Map.of(ArmorType.HELMET, 2, ArmorType.CHESTPLATE, 6, ArmorType.LEGGINGS, 5, ArmorType.BOOTS, 2), 12,
			SoundEvents.ARMOR_EQUIP_CHAIN, 0.0F, 0.0F, TagKey.create(Registries.ITEM, id("repairs_squires_mail")), asset("squires_mail")));

	private static ArmorType armorType(String piece) {
		return switch (piece) {
			case "helmet" -> ArmorType.HELMET;
			case "chestplate" -> ArmorType.CHESTPLATE;
			case "leggings" -> ArmorType.LEGGINGS;
			default -> ArmorType.BOOTS;
		};
	}

	private static void registerItems() {
		for (Gear g : SpeciesRegistry.gear()) {
			Item.Properties p = new Item.Properties().stacksTo(g.stack());
			Item item = switch (g.kind()) {
				// Swords: diamond and iron tool materials add 3 and 2; the fist adds 1.
				case "sword" -> {
					Gear.Weapon w = g.weapon();
					ToolMaterial tier = w.tier().equals("diamond") ? ToolMaterial.DIAMOND : ToolMaterial.IRON;
					float base = w.tier().equals("diamond") ? 4 : 3;
					yield register(g.id(), Item::new, p.sword(tier, w.damage() - base, w.speed()).durability(w.durability()));
				}
				case "lance" -> {
					Gear.Weapon w = g.weapon();
					yield register(g.id(), LanceItem::new, p.sword(ToolMaterial.IRON, w.damage() - 3, w.speed()).durability(w.durability()));
				}
				case "bow" -> register(g.id(), LongbowItem::new, p.durability(SpeciesRegistry.siege().longbow().durability()).enchantable(1));
				case "arrow" -> register(g.id(), FireArrowItem::new, p);
				case "armor" -> register(g.id(), Item::new, p.humanoidArmor(ARMOR.get(g.armor().set()), armorType(g.armor().piece())));
				case "helmet" -> register(g.id(), Item::new, helmet(p, g.id(), g.helmet()));
				case "present" -> register(g.id(), RewardItem::new, p);
				case "kit" -> register(g.id(), CastleKitItem::new, p);
				case "engine" -> register(g.id(), SpawnEggItem::new, p.spawnEgg(ENGINES.get(g.id())));
				default -> register(g.id(), Item::new, p);
			};
			ITEMS.put(g.id(), item);
		}
		BLOCKS.forEach((id, block) -> ITEMS.put(id, register(id, props -> new BlockItem(block, props), new Item.Properties().useBlockDescriptionPrefix())));
		for (Species s : SpeciesRegistry.all()) {
			SPAWN_EGGS.put(s.id(), register(s.id() + "_spawn_egg", SpawnEggItem::new, new Item.Properties().spawnEgg(TYPES.get(s.id()))));
		}
	}

	// ---------------------------------------------------------------- spawning

	@SuppressWarnings({ "unchecked", "rawtypes" })
	private static void registerSpawns(Species s, EntityType<? extends Mob> type) {
		if (s.spawn().isEmpty()) return;
		SpawnPlacements.register((EntityType) type, SpawnPlacementTypes.ON_GROUND, Heightmap.Types.MOTION_BLOCKING_NO_LEAVES,
			(SpawnPlacements.SpawnPredicate) (t, level, reason, pos, random) -> checkSpawn(s, (EntityType<? extends Mob>) t, level, reason, pos, random));
		MobCategory category = s.hostile() ? MobCategory.MONSTER : MobCategory.CREATURE;
		for (Species.Spawn sp : s.spawn()) {
			Predicate<BiomeSelectionContext> where = sp.biomes().stream().map(MedievalRegistry::biomes).reduce(Predicate::or).orElse(c -> false);
			BiomeModifications.addSpawn(where, category, type, sp.weight(), sp.min(), sp.max());
		}
	}

	/** A spawn is allowed if any of the species' spawn entries allows it here (biome and placement). */
	@SuppressWarnings({ "unchecked", "rawtypes" })
	private static boolean checkSpawn(Species s, EntityType<? extends Mob> type, ServerLevelAccessor level, EntitySpawnReason reason, BlockPos pos, RandomSource random) {
		if (s.hostile() && level.getDifficulty() == Difficulty.PEACEFUL) return false;
		boolean spawner = reason == EntitySpawnReason.SPAWNER || reason == EntitySpawnReason.TRIAL_SPAWNER;
		Holder<Biome> biome = level.getBiome(pos);
		EntityType raw = type;
		for (Species.Spawn sp : s.spawn()) {
			if (!spawner && sp.biomes().stream().noneMatch(b -> inBiome(biome, b))) continue;
			boolean ok = switch (sp.placement()) {
				case "night" -> s.hostile() ? Monster.checkMonsterSpawnRules(raw, level, reason, pos, random) : level.getRawBrightness(pos, 0) <= 7;
				case "day" -> Mob.checkMobSpawnRules(raw, level, reason, pos, random) && level.getRawBrightness(pos, 0) > 8;
				case "any" -> s.hostile() ? Monster.checkAnyLightMonsterSpawnRules(raw, level, reason, pos, random) : Mob.checkMobSpawnRules(raw, level, reason, pos, random);
				case "underground" -> pos.getY() < 20 && !level.canSeeSky(pos) && Monster.checkMonsterSpawnRules(raw, level, reason, pos, random);
				default -> false;
			};
			if (ok) return true;
		}
		return false;
	}

	/** Biome groups used in the shared spec (src/lib/behavior.mjs has the Bedrock tags). */
	private static final Map<String, List<Object>> BIOMES = new LinkedHashMap<>();

	static {
		BIOMES.put("forest", List.of(BiomeTags.IS_FOREST));
		BIOMES.put("plains", List.of(Biomes.PLAINS, Biomes.SUNFLOWER_PLAINS));
		BIOMES.put("meadow", List.of(Biomes.MEADOW));
		BIOMES.put("savanna", List.of(BiomeTags.IS_SAVANNA));
		BIOMES.put("taiga", List.of(BiomeTags.IS_TAIGA));
		BIOMES.put("overworld", List.of(BiomeTags.IS_OVERWORLD));
	}

	private static List<Object> group(String name) {
		List<Object> g = BIOMES.get(name);
		if (g == null) throw new IllegalArgumentException("Unknown biome group " + name);
		return g;
	}

	@SuppressWarnings("unchecked")
	static Predicate<BiomeSelectionContext> biomes(String name) {
		List<Predicate<BiomeSelectionContext>> out = new ArrayList<>();
		List<ResourceKey<Biome>> keys = new ArrayList<>();
		for (Object o : group(name)) {
			if (o instanceof TagKey<?> tag) out.add(BiomeSelectors.tag((TagKey<Biome>) tag));
			else keys.add((ResourceKey<Biome>) o);
		}
		if (!keys.isEmpty()) out.add(BiomeSelectors.includeByKey(keys));
		return out.stream().reduce(Predicate::or).orElse(c -> false);
	}

	@SuppressWarnings("unchecked")
	private static boolean inBiome(Holder<Biome> biome, String name) {
		for (Object o : group(name)) {
			if (o instanceof TagKey<?> tag ? biome.is((TagKey<Biome>) tag) : biome.is((ResourceKey<Biome>) o)) return true;
		}
		return false;
	}
}
