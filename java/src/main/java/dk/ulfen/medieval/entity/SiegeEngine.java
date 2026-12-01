package dk.ulfen.medieval.entity;

import com.geckolib.animatable.GeoEntity;
import com.geckolib.animatable.instance.AnimatableInstanceCache;
import com.geckolib.animatable.manager.AnimatableManager;
import com.geckolib.animation.AnimationController;
import com.geckolib.animation.RawAnimation;
import com.geckolib.animation.object.PlayState;
import com.geckolib.util.GeckoLibUtil;

import dk.ulfen.medieval.Medieval;
import dk.ulfen.medieval.MedievalRegistry;
import dk.ulfen.medieval.species.SiegeSpec;
import dk.ulfen.medieval.species.SpeciesRegistry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.DamageTypeTags;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import org.jspecify.annotations.Nullable;

/**
 * A trebuchet or a catapult (the same rules as scripts/siege.js on Bedrock):
 *  - use it holding its ammunition (cobblestone; the catapult also takes fire pots) to load it;
 *  - use it again, looking at what you want to hit: it turns, the arm swings and the missile flies
 *    on an arc that lands where you looked (within its range);
 *  - it reloads for a few seconds after each shot. Only players can break it; sneak and hit it to
 *    pick it up (it gives back its load).
 */
public class SiegeEngine extends Mob implements GeoEntity {
	/** 0: empty, 1: a boulder, 2: a fire pot (the model shows the stone while it is not 0). */
	private static final EntityDataAccessor<Integer> LOADED = SynchedEntityData.defineId(SiegeEngine.class, EntityDataSerializers.INT);
	private final AnimatableInstanceCache geoCache = GeckoLibUtil.createInstanceCache(this);
	private long readyAt;

	public SiegeEngine(EntityType<? extends SiegeEngine> type, Level level) {
		super(type, level);
		this.setPersistenceRequired();
	}

	public static AttributeSupplier.Builder createAttributes(double health) {
		return Mob.createMobAttributes()
			.add(Attributes.MAX_HEALTH, health)
			.add(Attributes.MOVEMENT_SPEED, 0)
			.add(Attributes.KNOCKBACK_RESISTANCE, 1);
	}

	public String id() {
		return BuiltInRegistries.ENTITY_TYPE.getKey(this.getType()).getPath();
	}

	public SiegeSpec.Engine spec() {
		return SpeciesRegistry.siege().engines().get(id());
	}

	@Override
	protected void defineSynchedData(SynchedEntityData.Builder builder) {
		super.defineSynchedData(builder);
		builder.define(LOADED, 0);
	}

	public int loaded() {
		return this.entityData.get(LOADED);
	}

	/** Load it with `ammo` (an item id). Returns the missile it will throw, or null. */
	public @Nullable String load(String ammo) {
		String missile = spec().ammo().get(ammo);
		if (missile == null || loaded() > 0) return null;
		this.entityData.set(LOADED, missile.equals("fire_pot") ? 2 : 1);
		this.playSound(SoundEvents.UI_BUTTON_CLICK.value(), 0.8F, 0.7F);
		return missile;
	}

	/** The ammunition item it holds, to give back. */
	private @Nullable String loadedAmmo() {
		String missile = loaded() == 2 ? "fire_pot" : loaded() == 1 ? "boulder" : null;
		if (missile == null) return null;
		return spec().ammo().entrySet().stream().filter(e -> e.getValue().equals(missile)).map(java.util.Map.Entry::getKey).findFirst().orElse(null);
	}

	/** Where a player is aiming: the block they look at, or the furthest point in range along their view. */
	public static Vec3 aimPoint(Player player, double range) {
		Vec3 eye = player.getEyePosition();
		Vec3 end = eye.add(player.getViewVector(1.0F).scale(range));
		BlockHitResult hit = player.level().clip(new ClipContext(eye, end, ClipContext.Block.COLLIDER, ClipContext.Fluid.ANY, player));
		if (hit.getType() == HitResult.Type.BLOCK) return Vec3.atBottomCenterOf(hit.getBlockPos().above());
		Vec3 flat = player.getViewVector(1.0F).multiply(1, 0, 1).normalize();
		return player.position().add(flat.scale(range));
	}

	/** Speed for a shot of `distance` blocks rising `rise` at `angle` degrees (src/machines.mjs siegeShot). */
	public static double siegeShot(double distance, double rise, double angle) {
		SiegeSpec sp = SpeciesRegistry.siege();
		double a = Math.toRadians(angle);
		double lo = 0.1, hi = 6;
		for (int k = 0; k < 40; k++) {
			double v = (lo + hi) / 2, x = 0, y = 0, vx = v * Math.cos(a), vy = v * Math.sin(a);
			// Each tick: gravity, then drag, then move (ThrowableProjectile.tick).
			for (int t = 0; t < 600; t++) {
				vy = (vy - sp.gravity()) * sp.drag();
				vx *= sp.drag();
				x += vx;
				y += vy;
				if (vy < 0 && y <= rise) break;
			}
			if (x < distance) lo = v;
			else hi = v;
		}
		return (lo + hi) / 2;
	}

	/** Why it did not fire, or null if it did. */
	public @Nullable String fire(Vec3 target, @Nullable Entity owner) {
		if (!(this.level() instanceof ServerLevel level)) return "client";
		SiegeSpec.Engine e = spec();
		if (loaded() == 0) return "empty";
		if (level.getGameTime() < this.readyAt) return "reloading";
		Vec3 from = this.position().add(0, e.launch(), 0);
		double dx = target.x - from.x, dz = target.z - from.z;
		double distance = Math.sqrt(dx * dx + dz * dz);
		if (distance < e.rangeMin()) return "too_close";
		double v = siegeShot(Math.min(distance, e.rangeMax()), target.y - from.y, e.angle());
		double a = Math.toRadians(e.angle());
		Missile m = new Missile(loaded() == 2 ? MedievalRegistry.FIRE_POT : MedievalRegistry.BOULDER, level);
		m.setPos(from);
		if (owner != null) m.setOwner(owner);
		m.setDeltaMovement(dx / distance * v * Math.cos(a), v * Math.sin(a), dz / distance * v * Math.cos(a));
		level.addFreshEntity(m);
		float yaw = (float) Math.toDegrees(Math.atan2(-dx, dz));
		this.setYRot(yaw);
		this.yRotO = this.yBodyRot = this.yBodyRotO = this.yHeadRot = this.yHeadRotO = yaw;
		this.entityData.set(LOADED, 0);
		this.readyAt = level.getGameTime() + Math.round(e.reload() * 20);
		this.triggerAnim("action", "fire");
		level.playSound(null, this, SoundEvents.ARROW_SHOOT, SoundSource.NEUTRAL, 1.0F, 0.5F);
		level.playSound(null, this, SoundEvents.IRON_GOLEM_ATTACK, SoundSource.NEUTRAL, 1.0F, 0.6F);
		return null;
	}

	@Override
	protected InteractionResult mobInteract(Player player, InteractionHand hand) {
		if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
		if (this.level().isClientSide()) return InteractionResult.SUCCESS;
		ItemStack held = player.getItemInHand(hand);
		if (loaded() == 0) {
			String ammo = BuiltInRegistries.ITEM.getKey(held.getItem()).toString();
			if (load(ammo) != null) {
				held.consume(1, player);
				player.sendOverlayMessage(Component.translatable(Medieval.MOD_ID + ".loaded"));
			} else {
				String names = String.join(" / ", spec().ammo().keySet().stream().map(k -> k.substring(k.indexOf(':') + 1).replace('_', ' ')).toList());
				player.sendOverlayMessage(Component.translatable(Medieval.MOD_ID + ".need_ammo", names));
			}
			return InteractionResult.SUCCESS;
		}
		String why = fire(aimPoint(player, spec().rangeMax()), player);
		player.sendOverlayMessage(Component.translatable(Medieval.MOD_ID + "." + (why == null ? "fired" : why)));
		return InteractionResult.SUCCESS;
	}

	// ---------------------------------------------------------------- a thing, not a mob

	@Override
	public boolean hurtServer(ServerLevel level, DamageSource source, float amount) {
		if (source.is(DamageTypeTags.BYPASSES_INVULNERABILITY)) return super.hurtServer(level, source, amount);
		if (!(source.getEntity() instanceof Player player) || source.getDirectEntity() != player) return false;
		if (player.isShiftKeyDown() || player.isCreative()) {
			if (!player.isCreative()) this.spawnAtLocation(level, new ItemStack(MedievalRegistry.item(id())));
			String ammo = loadedAmmo();
			if (ammo != null && !player.isCreative()) this.spawnAtLocation(level, new ItemStack(BuiltInRegistries.ITEM.getValue(net.minecraft.resources.Identifier.parse(ammo))));
			this.discard();
			return false;
		}
		return super.hurtServer(level, source, amount);
	}

	@Override
	protected void tickDeath() {
		if (!this.level().isClientSide() && !this.isRemoved()) {
			this.level().broadcastEntityEvent(this, (byte) 60);
			this.remove(Entity.RemovalReason.KILLED);
		}
	}

	@Override
	protected SoundEvent getHurtSound(DamageSource source) {
		return SoundEvents.WOOD_HIT;
	}

	@Override
	protected SoundEvent getDeathSound() {
		return SoundEvents.WOOD_BREAK;
	}

	@Override
	public boolean isPushable() {
		return false;
	}

	@Override
	protected void doPush(Entity entity) {}

	@Override
	public boolean isPushedByFluid() {
		return false;
	}

	@Override
	public boolean canBeLeashed() {
		return false;
	}

	@Override
	public boolean removeWhenFarAway(double distance) {
		return false;
	}

	@Override
	public boolean requiresCustomPersistence() {
		return true;
	}

	@Override
	protected void addAdditionalSaveData(ValueOutput output) {
		super.addAdditionalSaveData(output);
		output.putInt("Loaded", loaded());
	}

	@Override
	protected void readAdditionalSaveData(ValueInput input) {
		super.readAdditionalSaveData(input);
		this.entityData.set(LOADED, input.getIntOr("Loaded", 0));
	}

	// ---------------------------------------------------------------- GeckoLib

	@Override
	public void registerControllers(AnimatableManager.ControllerRegistrar controllers) {
		AnimationController<SiegeEngine> action = new AnimationController<>("action", 0, state -> PlayState.STOP);
		action.triggerableAnim("fire", RawAnimation.begin().thenPlay("animation." + Medieval.MOD_ID + "." + id() + ".fire"));
		controllers.add(action);
	}

	@Override
	public AnimatableInstanceCache getAnimatableInstanceCache() {
		return this.geoCache;
	}
}
