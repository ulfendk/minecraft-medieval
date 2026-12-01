package dk.ulfen.medieval.entity;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import dk.ulfen.medieval.Medieval;
import dk.ulfen.medieval.MedievalRegistry;
import dk.ulfen.medieval.species.Species;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityDimensions;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.TamableAnimal;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import net.minecraft.world.phys.Vec3;
import org.jspecify.annotations.Nullable;

/**
 * The warhorse (the same rules as scripts/knights.js on Bedrock): win it with a golden apple,
 * then use it with an empty hand to ride it. Use Warhorse Barding on it to put on its caparison
 * and chanfron: it then takes much less damage (and drops the barding when it dies). At a
 * gallop it runs down whatever is in front of it.
 */
public class Warhorse extends CompanionBeing {
	private static final EntityDataAccessor<Boolean> BARDED = SynchedEntityData.defineId(Warhorse.class, EntityDataSerializers.BOOLEAN);
	/** Charge cooldowns: who it ran down, and the game time they can be hit again. */
	private final Map<UUID, Long> struck = new HashMap<>();

	public Warhorse(EntityType<? extends Warhorse> type, Level level) {
		super(type, level);
	}

	@Override
	protected void defineSynchedData(SynchedEntityData.Builder builder) {
		super.defineSynchedData(builder);
		builder.define(BARDED, false);
	}

	public boolean isBarded() {
		return this.entityData.get(BARDED);
	}

	/** Put the barding on (a tame horse only). Returns true if it now wears it. */
	public boolean bard() {
		if (!this.isTame() || isBarded()) return false;
		this.entityData.set(BARDED, true);
		this.playSound(SoundEvents.HORSE_ARMOR.value(), 1.0F, 1.0F);
		return true;
	}

	@Override
	protected String tamedMessage() {
		return "horse_tamed";
	}

	@Override
	public InteractionResult mobInteract(Player player, InteractionHand hand) {
		ItemStack held = player.getItemInHand(hand);
		if (this.isTame() && held.is(MedievalRegistry.item("warhorse_barding"))) {
			if (!this.level().isClientSide() && bard()) {
				held.consume(1, player);
				player.sendOverlayMessage(Component.translatable(Medieval.MOD_ID + ".barded"));
			}
			return InteractionResult.SUCCESS;
		}
		if (this.isTame() && this.isOwnedBy(player) && !player.isSecondaryUseActive() && !this.isVehicle() && !isTameItem(held)) {
			if (!this.level().isClientSide()) {
				this.setOrderedToSit(false);
				player.startRiding(this);
			}
			return InteractionResult.SUCCESS;
		}
		return super.mobInteract(player, hand);
	}

	// ---------------------------------------------------------------- riding

	@Override
	public @Nullable LivingEntity getControllingPassenger() {
		return this.isTame() && this.getFirstPassenger() instanceof Player p ? p : null;
	}

	@Override
	protected Vec3 getPassengerAttachmentPoint(Entity passenger, EntityDimensions dimensions, float scale) {
		return new Vec3(0, species().ride().seat(), 0.05).yRot(-this.getYRot() * ((float) Math.PI / 180F));
	}

	@Override
	protected void tickRidden(Player player, Vec3 input) {
		super.tickRidden(player, input);
		this.setRot(player.getYRot(), player.getXRot() * 0.5F);
		this.yRotO = this.yBodyRot = this.yHeadRot = this.getYRot();
		if (this.level() instanceof ServerLevel level) charge(level, player);
	}

	@Override
	protected Vec3 getRiddenInput(Player player, Vec3 input) {
		float forward = player.zza <= 0 ? player.zza * 0.25F : player.zza;
		return new Vec3(player.xxa * 0.5F, 0, forward);
	}

	@Override
	protected float getRiddenSpeed(Player player) {
		return (float) species().ride().speed();
	}

	/** A galloping warhorse runs down what is in front of it. Returns how many it struck. */
	public int charge(ServerLevel level, @Nullable Player rider) {
		Species.Ride.Charge c = species().ride().charge();
		Vec3 v = this.getDeltaMovement();
		double speed = Math.sqrt(v.x * v.x + v.z * v.z);
		if (speed < c.speed()) return 0;
		Vec3 dir = new Vec3(v.x / speed, 0, v.z / speed);
		Vec3 ahead = this.position().add(dir.scale(1.4)).add(0, 0.8, 0);
		long now = level.getGameTime();
		int n = 0;
		for (LivingEntity e : level.getEntitiesOfClass(LivingEntity.class, new net.minecraft.world.phys.AABB(ahead, ahead).inflate(1.6),
			e -> e != this && e != rider && e.isAlive() && !(e instanceof TamableAnimal t && t.isTame() && t.getOwner() == rider))) {
			if (this.struck.getOrDefault(e.getUUID(), 0L) > now) continue;
			this.struck.put(e.getUUID(), now + c.cooldown());
			DamageSource source = rider != null ? damageSources().playerAttack(rider) : damageSources().mobAttack(this);
			e.hurtServer(level, source, c.damage());
			e.push(dir.x * c.knockback(), 0.35, dir.z * c.knockback());
			n++;
		}
		if (n > 0) level.playSound(null, this, SoundEvents.HORSE_ANGRY, SoundSource.NEUTRAL, 1.0F, 0.8F);
		if (this.struck.size() > 64) this.struck.clear();
		return n;
	}

	// ---------------------------------------------------------------- the barding

	@Override
	public boolean hurtServer(ServerLevel level, DamageSource source, float damage) {
		if (isBarded()) damage *= (float) Math.max(0.2, 1 - species().barding().armor() * 0.04);
		return super.hurtServer(level, source, damage);
	}

	@Override
	protected void dropCustomDeathLoot(ServerLevel level, DamageSource source, boolean killedByPlayer) {
		super.dropCustomDeathLoot(level, source, killedByPlayer);
		if (isBarded()) this.spawnAtLocation(level, new ItemStack(MedievalRegistry.item("warhorse_barding")));
	}

	@Override
	public void tick() {
		super.tick();
		if (this.level().isClientSide() && this.isVehicle() && this.getDeltaMovement().horizontalDistance() > 0.25 && this.tickCount % 3 == 0) {
			this.level().addParticle(ParticleTypes.POOF, getX(), getY() + 0.1, getZ(), 0, 0.02, 0);
		}
	}

	@Override
	protected void addAdditionalSaveData(ValueOutput out) {
		super.addAdditionalSaveData(out);
		out.putBoolean("Barded", isBarded());
	}

	@Override
	protected void readAdditionalSaveData(ValueInput in) {
		super.readAdditionalSaveData(in);
		this.entityData.set(BARDED, in.getBooleanOr("Barded", false));
	}
}
