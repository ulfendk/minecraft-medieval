package dk.ulfen.medieval.test;

import java.util.List;

import dk.ulfen.medieval.MedievalRegistry;
import dk.ulfen.medieval.block.PortcullisBlock;
import dk.ulfen.medieval.entity.CompanionBeing;
import dk.ulfen.medieval.entity.FireArrow;
import dk.ulfen.medieval.entity.FriendlyBeing;
import dk.ulfen.medieval.entity.HostileBeing;
import dk.ulfen.medieval.entity.Missile;
import dk.ulfen.medieval.entity.SiegeEngine;
import dk.ulfen.medieval.entity.Warhorse;
import dk.ulfen.medieval.item.CastleKitItem;
import dk.ulfen.medieval.item.LanceItem;
import dk.ulfen.medieval.item.RewardItem;
import dk.ulfen.medieval.species.Species;
import dk.ulfen.medieval.species.SpeciesRegistry;
import net.fabricmc.fabric.api.gametest.v1.GameTest;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.registries.Registries;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.GameType;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;

/**
 * Server-side checks run by `./gradlew runGameTest` (and in CI): every being spawns as the right
 * kind with the right size; the King and the Princess give their gifts (once a minute); Royal
 * Rewards open; a knight is won with gold and a warhorse with a golden apple, takes its barding
 * and can be ridden; the lance hits harder at speed; a trebuchet breaks a wall where it is aimed;
 * fire arrows set things alight; the portcullis rises and falls as one; the kit builds a tower with
 * its archer; and the castle brings its King, Princess, knights, archers, warhorses and chests.
 */
public class MedievalGameTests {
	private static <T extends Mob> T spawn(GameTestHelper helper, String id, int x, int z) {
		T m = helper.spawn(MedievalRegistry.<T>type(id), new BlockPos(x, 1, z));
		m.setNoAi(true);
		return m;
	}

	/** Every being spawns, is the class its kind says, and has its size and health. */
	@GameTest(maxTicks = 100)
	public void everyBeingSpawns(GameTestHelper helper) {
		int x = 1;
		for (Species s : SpeciesRegistry.all()) {
			Mob m = spawn(helper, s.id(), x % 8, 1 + (x / 8) * 4);
			x += 2;
			Class<?> expected = switch (s.kind()) {
				case "hostile" -> HostileBeing.class;
				case "companion" -> s.ride() != null ? Warhorse.class : CompanionBeing.class;
				default -> FriendlyBeing.class;
			};
			if (!expected.isInstance(m)) helper.fail(s.id() + " is a " + m.getClass().getSimpleName());
			if (Math.abs(m.getBbHeight() - s.height()) > 0.01F) helper.fail(s.id() + " is " + m.getBbHeight() + " tall, expected " + s.height());
			if (Math.abs(m.getMaxHealth() - s.health()) > 0.01) helper.fail(s.id() + " has " + m.getMaxHealth() + " health");
		}
		helper.succeed();
	}

	/** A gold ingot for the King: a Royal Reward. A flower for the Princess: a golden apple. Not twice in a minute. */
	@GameTest(maxTicks = 100)
	public void royalGifts(GameTestHelper helper) {
		FriendlyBeing king = spawn(helper, "king", 2, 2);
		FriendlyBeing princess = spawn(helper, "princess", 6, 6);
		var player = helper.makeMockServerPlayerInLevel();
		player.setGameMode(GameType.SURVIVAL);
		player.setItemInHand(InteractionHand.MAIN_HAND, new ItemStack(Items.GOLD_INGOT, 2));
		king.interact(player, InteractionHand.MAIN_HAND, Vec3.ZERO);
		king.interact(player, InteractionHand.MAIN_HAND, Vec3.ZERO);
		if (player.getMainHandItem().getCount() != 1) helper.fail("The King should take one gold ingot, not " + (2 - player.getMainHandItem().getCount()));
		player.setItemInHand(InteractionHand.MAIN_HAND, new ItemStack(Items.CORNFLOWER, 1));
		princess.interact(player, InteractionHand.MAIN_HAND, Vec3.ZERO);
		if (!player.getMainHandItem().isEmpty()) helper.fail("The Princess did not take the cornflower");
		helper.runAfterDelay(2, () -> {
			var level = helper.getLevel();
			int rewards = level.getEntitiesOfClass(ItemEntity.class, king.getBoundingBox().inflate(3), e -> e.getItem().is(MedievalRegistry.item("royal_reward"))).size();
			int apples = level.getEntitiesOfClass(ItemEntity.class, princess.getBoundingBox().inflate(3), e -> e.getItem().is(Items.GOLDEN_APPLE)).size();
			if (rewards != 1) helper.fail(rewards + " royal rewards, expected 1");
			if (apples != 1) helper.fail(apples + " golden apples, expected 1");
			helper.succeed();
		});
	}

	/** Royal Rewards always hold something. */
	@GameTest(maxTicks = 20)
	public void rewardsOpen(GameTestHelper helper) {
		for (int k = 0; k < 100; k++) if (RewardItem.unwrap(helper.getLevel().getRandom()).isEmpty()) helper.fail("An empty reward");
		helper.succeed();
	}

	/** Gold wins a knight; a golden apple wins a warhorse, which then takes barding and a rider. */
	@GameTest(maxTicks = 40)
	public void knightsAndWarhorses(GameTestHelper helper) {
		var player = helper.makeMockServerPlayerInLevel();
		player.setGameMode(GameType.SURVIVAL);
		CompanionBeing knight = spawn(helper, "knight", 2, 2);
		for (int k = 0; k < 40 && !knight.isTame(); k++) {
			player.setItemInHand(InteractionHand.MAIN_HAND, new ItemStack(Items.GOLD_INGOT));
			knight.mobInteract(player, InteractionHand.MAIN_HAND);
		}
		if (!knight.isTame() || !knight.isOwnedBy(player)) helper.fail("The knight would not serve for gold");
		Warhorse horse = spawn(helper, "warhorse", 6, 6);
		for (int k = 0; k < 40 && !horse.isTame(); k++) {
			player.setItemInHand(InteractionHand.MAIN_HAND, new ItemStack(Items.GOLDEN_APPLE));
			horse.mobInteract(player, InteractionHand.MAIN_HAND);
		}
		if (!horse.isTame()) helper.fail("The warhorse would not be won with golden apples");
		player.setItemInHand(InteractionHand.MAIN_HAND, new ItemStack(MedievalRegistry.item("warhorse_barding")));
		horse.mobInteract(player, InteractionHand.MAIN_HAND);
		if (!horse.isBarded() || !player.getMainHandItem().isEmpty()) helper.fail("The warhorse did not take its barding");
		horse.mobInteract(player, InteractionHand.MAIN_HAND);
		if (player.getVehicle() != horse || horse.getControllingPassenger() != player) helper.fail("Could not ride the warhorse");
		float before = horse.getHealth();
		horse.hurtServer(helper.getLevel(), helper.getLevel().damageSources().generic(), 10);
		if (before - horse.getHealth() > 6) helper.fail("Barding did not soften a blow: lost " + (before - horse.getHealth()));
		if (!(LanceItem.bonus(0.4) > LanceItem.bonus(0.1) && LanceItem.bonus(0) == 0)) helper.fail("The lance does not hit harder at a gallop");
		helper.succeed();
	}

	/**
	 * In the castle's courtyard, a loaded trebuchet aimed at the keep's south wall, 10 blocks away,
	 * knocks a hole in it (game-test arenas are walled in, so the test runs inside the castle).
	 */
	@GameTest(structure = "medieval:castle", maxTicks = 200)
	public void trebuchetBreaksAWall(GameTestHelper helper) {
		var level = helper.getLevel();
		int floor = 3; // the castle's floor: its skirt (src/castle.mjs) is 3 layers
		BlockPos at = helper.absolutePos(new BlockPos(20, floor, 25));
		BlockPos wall = helper.absolutePos(new BlockPos(20, floor + 2, 15));
		long before = BlockPos.betweenClosedStream(wall.offset(-2, -2, 0), wall.offset(2, 2, 0)).filter(p -> !level.getBlockState(p).isAir()).count();
		SiegeEngine engine = MedievalRegistry.ENGINES.get("trebuchet").create(level, net.minecraft.world.entity.EntitySpawnReason.SPAWN_ITEM_USE);
		engine.setPos(Vec3.atBottomCenterOf(at));
		level.addFreshEntity(engine);
		if (engine.load("minecraft:cobblestone") == null || engine.loaded() != 1) helper.fail("Could not load the trebuchet");
		String why = engine.fire(Vec3.atCenterOf(wall), null);
		if (why != null) helper.fail("The trebuchet did not fire: " + why);
		if (engine.fire(Vec3.atCenterOf(wall), null) == null) helper.fail("It fired twice without loading");
		helper.succeedWhen(() -> {
			long left = BlockPos.betweenClosedStream(wall.offset(-2, -2, 0), wall.offset(2, 2, 0)).filter(p -> !level.getBlockState(p).isAir()).count();
			if (left >= before) helper.fail("The keep's wall still stands (" + left + " of " + before + " blocks; the last missile broke " + Missile.lastBroke + " at " + Missile.lastAt + ")");
		});
	}

	/** A fire arrow sets what it hits on fire. */
	@GameTest(maxTicks = 100)
	public void fireArrowsBurn(GameTestHelper helper) {
		var level = helper.getLevel();
		Mob pig = helper.spawn(net.minecraft.world.entity.EntityTypes.PIG, new BlockPos(4, 1, 4));
		pig.setNoAi(true);
		FireArrow arrow = new FireArrow(MedievalRegistry.FIRE_ARROW, level);
		arrow.setPos(pig.getX(), pig.getY() + 3, pig.getZ());
		arrow.shoot(0, -1, 0, 1.5F, 0);
		level.addFreshEntity(arrow);
		helper.succeedWhen(() -> {
			if (!pig.isOnFire()) helper.fail("The pig is not burning");
		});
	}

	/** Using one portcullis block raises the whole grating; again, it comes down. Open, you walk through it. */
	@GameTest(maxTicks = 20)
	public void portcullisRisesAsOne(GameTestHelper helper) {
		var level = helper.getLevel();
		var block = MedievalRegistry.BLOCKS.get("portcullis");
		for (int x = 1; x <= 3; x++) for (int y = 1; y <= 2; y++) helper.setBlock(new BlockPos(x, y, 2), block.defaultBlockState().setValue(PortcullisBlock.FACING, Direction.SOUTH));
		int n = PortcullisBlock.setOpen(level, helper.absolutePos(new BlockPos(2, 1, 2)), true);
		if (n != 6) helper.fail(n + " blocks moved, expected 6");
		var open = level.getBlockState(helper.absolutePos(new BlockPos(3, 2, 2)));
		if (!open.getValue(PortcullisBlock.OPEN)) helper.fail("The far corner did not rise");
		if (!open.getCollisionShape(level, helper.absolutePos(new BlockPos(3, 2, 2))).isEmpty()) helper.fail("You can't walk under a raised portcullis");
		PortcullisBlock.setOpen(level, helper.absolutePos(new BlockPos(1, 2, 2)), false);
		if (level.getBlockState(helper.absolutePos(new BlockPos(2, 1, 2))).getValue(PortcullisBlock.OPEN)) helper.fail("The portcullis did not come down");
		helper.succeed();
	}

	/** The kit builds a tower with a chest and an archer on top. */
	@GameTest(maxTicks = 40)
	public void castleTowerKit(GameTestHelper helper) {
		var level = helper.getLevel();
		BlockPos centre = helper.absolutePos(new BlockPos(4, 30, 4));
		if (!CastleKitItem.build(level, centre, Rotation.NONE, false)) {
			helper.fail("The kit built nothing");
			return;
		}
		long chests = BlockPos.betweenClosedStream(centre.offset(-4, 0, -4), centre.offset(4, 0, 4)).filter(p -> level.getBlockState(p).is(Blocks.CHEST)).count();
		if (chests != 1) helper.fail(chests + " chests in the tower, expected 1");
		int archers = level.getEntitiesOfClass(FriendlyBeing.class, new AABB(centre).inflate(8, 14, 8), e -> e.getType() == MedievalRegistry.type("castle_archer")).size();
		if (archers != 1) helper.fail(archers + " archers on the tower, expected 1");
		helper.succeed();
	}

	/** The dragon's lair loads as a structure: the dragon on its hoard (it stays), three chests and a heap of gold. */
	@GameTest(structure = "medieval:dragon_lair", maxTicks = 100)
	public void dragonLair(GameTestHelper helper) {
		var level = helper.getLevel();
		if (level.registryAccess().lookupOrThrow(Registries.STRUCTURE).getValue(MedievalRegistry.id("dragon_lair")) == null) helper.fail("No dragon_lair structure");
		AABB area = helper.getBounds();
		var dragons = level.getEntitiesOfClass(HostileBeing.class, area, m -> m.getType() == MedievalRegistry.type("dragon"));
		if (dragons.size() != 1) helper.fail(dragons.size() + " dragons in the lair, expected 1");
		else if (dragons.get(0).removeWhenFarAway(1000) || !dragons.get(0).fireImmune()) helper.fail("The dragon may despawn, or burn");
		long chests = BlockPos.betweenClosedStream(area.deflate(0.5)).filter(p -> level.getBlockState(p).is(Blocks.CHEST)).count();
		long gold = BlockPos.betweenClosedStream(area.deflate(0.5)).filter(p -> level.getBlockState(p).is(Blocks.GOLD_BLOCK)).count();
		if (chests != 3) helper.fail(chests + " chests in the hoard, expected 3");
		if (gold < 20) helper.fail("Only " + gold + " gold blocks in the hoard");
		helper.succeed();
	}

	/** A dragon breathes fire: bursts of fireballs at whoever comes near. */
	@GameTest(maxTicks = 200)
	public void dragonBreathesFire(GameTestHelper helper) {
		HostileBeing dragon = helper.spawn(MedievalRegistry.<HostileBeing>type("dragon"), new BlockPos(2, 1, 2));
		var pig = helper.spawn(net.minecraft.world.entity.EntityTypes.PIG, new BlockPos(6, 1, 6));
		dragon.logic().shootAt(pig);
		helper.succeedWhen(() -> {
			var balls = helper.getLevel().getEntitiesOfClass(net.minecraft.world.entity.projectile.hurtingprojectile.SmallFireball.class, dragon.getBoundingBox().inflate(12), b -> b.getOwner() == dragon);
			if (balls.isEmpty() && !pig.isOnFire()) helper.fail("No fire from the dragon");
		});
	}

	/** The castle loads as a structure, and brings its people, horses and chests (the test runs inside it). */
	@GameTest(structure = "medieval:castle", maxTicks = 100)
	public void castle(GameTestHelper helper) {
		var level = helper.getLevel();
		if (level.registryAccess().lookupOrThrow(Registries.STRUCTURE).getValue(MedievalRegistry.id("castle")) == null) helper.fail("No castle structure");
		if (level.registryAccess().lookupOrThrow(Registries.STRUCTURE_SET).getValue(MedievalRegistry.id("castle")) == null) helper.fail("No castle structure set");
		AABB area = helper.getBounds();
		for (var e : List.of(new Object[] {"king", 1}, new Object[] {"princess", 1}, new Object[] {"knight", 2}, new Object[] {"castle_archer", 4}, new Object[] {"warhorse", 2})) {
			String id = (String) e[0];
			int want = (Integer) e[1];
			var found = level.getEntitiesOfClass(Mob.class, area, m -> m.getType() == MedievalRegistry.type(id));
			if (found.size() != want) helper.fail(found.size() + " " + id + " in the castle, expected " + want);
			if (found.stream().anyMatch(m -> !m.isPersistenceRequired())) helper.fail("A castle " + id + " may despawn");
		}
		long chests = BlockPos.betweenClosedStream(area.deflate(0.5)).filter(p -> level.getBlockState(p).is(Blocks.CHEST)).count();
		if (chests != 2) helper.fail(chests + " chests in the castle, expected 2 (the armoury and the treasury)");
		long gate = BlockPos.betweenClosedStream(area.deflate(0.5)).filter(p -> level.getBlockState(p).is(MedievalRegistry.BLOCKS.get("portcullis"))).count();
		if (gate != 12) helper.fail(gate + " portcullis blocks, expected 12");
		helper.succeed();
	}
}
