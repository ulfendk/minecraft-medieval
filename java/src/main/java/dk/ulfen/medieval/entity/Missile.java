package dk.ulfen.medieval.entity;

import dk.ulfen.medieval.MedievalRegistry;
import dk.ulfen.medieval.species.SiegeSpec;
import dk.ulfen.medieval.species.SpeciesRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.projectile.throwableitemprojectile.ThrowableItemProjectile;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseFireBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.gamerules.GameRules;
import net.minecraft.world.phys.EntityHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import org.jspecify.annotations.Nullable;

/**
 * A boulder or a fire pot from a siege engine (the same rules as scripts/siege.js on Bedrock):
 * it flies with the gravity and drag of src/machines.mjs FLIGHT. Where it lands it hurts what it
 * hits and what is near; a boulder knocks a crater into blocks no harder than stone (if the
 * mobGriefing rule is on), a fire pot sets fire round it.
 */
public class Missile extends ThrowableItemProjectile {
	/** The last missile to land (for the game tests): how many blocks it broke and fires it lit. */
	public static int lastBroke, lastLit;
	/** Where the last missile landed (for the game tests). */
	public static @Nullable Vec3 lastAt;

	public Missile(EntityType<? extends Missile> type, Level level) {
		super(type, level);
	}

	public String kind() {
		return this.getType() == MedievalRegistry.FIRE_POT ? "fire_pot" : "boulder";
	}

	private SiegeSpec.Missile spec() {
		return SpeciesRegistry.siege().missiles().get(kind());
	}

	@Override
	protected Item getDefaultItem() {
		return this.getType() == MedievalRegistry.FIRE_POT ? MedievalRegistry.item("fire_pot") : Items.COBBLESTONE;
	}

	@Override
	protected double getDefaultGravity() {
		return SpeciesRegistry.siege().gravity();
	}

	@Override
	protected float getAirDrag() {
		return (float) SpeciesRegistry.siege().drag();
	}

	/** Missiles fly past the engines. */
	@Override
	protected boolean canHitEntity(Entity target) {
		return super.canHitEntity(target) && !(target instanceof SiegeEngine);
	}

	@Override
	public void tick() {
		super.tick();
		if (this.level().isClientSide() && this.getType() == MedievalRegistry.FIRE_POT) {
			this.level().addParticle(ParticleTypes.FLAME, getX(), getY() + 0.2, getZ(), 0, 0.01, 0);
		}
	}

	@Override
	protected void onHit(HitResult result) {
		super.onHit(result);
		if (!(this.level() instanceof ServerLevel level) || this.isRemoved()) return;
		Entity hit = result instanceof EntityHitResult e ? e.getEntity() : null;
		impact(level, result.getLocation(), kind(), this.getOwner(), hit);
		this.discard();
	}

	/** A missile lands at `at`. Returns { blocks broken, fires lit }. */
	public static int[] impact(ServerLevel level, Vec3 at, String kind, @Nullable Entity owner, @Nullable Entity hit) {
		SiegeSpec.Missile m = SpeciesRegistry.siege().missiles().get(kind);
		boolean fire = m.fire() > 0;
		level.playSound(null, at.x, at.y, at.z, fire ? SoundEvents.BLAZE_SHOOT : SoundEvents.GENERIC_EXPLODE.value(), SoundSource.BLOCKS, 1.4F, fire ? 1.0F : 1.3F);
		level.sendParticles(fire ? ParticleTypes.FLAME : ParticleTypes.EXPLOSION_EMITTER, at.x, at.y, at.z, fire ? 30 : 1, 0.8, 0.4, 0.8, 0.02);
		DamageSource source = owner instanceof LivingEntity l ? level.damageSources().mobProjectile(null, l) : level.damageSources().generic();
		if (hit instanceof LivingEntity target) target.hurtServer(level, source, m.damage());
		for (LivingEntity e : level.getEntitiesOfClass(LivingEntity.class, new net.minecraft.world.phys.AABB(at, at).inflate(m.radius()), e -> e != hit && !(e instanceof SiegeEngine))) {
			double d = e.position().distanceTo(at);
			if (d > m.radius()) continue;
			e.hurtServer(level, source, Math.max(1, Math.round(m.splash() * (1 - d / m.radius()))));
			if (fire) e.igniteForSeconds(6);
		}
		int broke = 0, lit = 0;
		boolean griefing = level.getGameRules().get(GameRules.MOB_GRIEFING);
		BlockPos centre = BlockPos.containing(at);
		if (griefing && m.crater() > 0) {
			int r = (int) Math.ceil(m.crater());
			for (BlockPos p : BlockPos.betweenClosed(centre.offset(-r, -r, -r), centre.offset(r, r, r))) {
				if (Math.sqrt(p.distSqr(centre)) > m.crater()) continue;
				BlockState s = level.getBlockState(p);
				// Blocks no harder than stone; never unbreakable ones.
				if (s.isAir() || !s.getFluidState().isEmpty() || s.getDestroySpeed(level, p) < 0 || s.getBlock().getExplosionResistance() > 6.0F) continue;
				level.destroyBlock(p, level.getRandom().nextFloat() < 0.3F, owner);
				broke++;
			}
		}
		if (griefing && fire) {
			int r = (int) Math.ceil(m.fire());
			for (BlockPos p : BlockPos.betweenClosed(centre.offset(-r, -1, -r), centre.offset(r, 2, r))) {
				if (Math.hypot(p.getX() - centre.getX(), p.getZ() - centre.getZ()) > m.fire() || level.getRandom().nextFloat() < 0.35F) continue;
				if (level.getBlockState(p).isAir() && !level.getBlockState(p.below()).isAir() && BaseFireBlock.canBePlacedAt(level, p, net.minecraft.core.Direction.UP)) {
					level.setBlockAndUpdate(p.immutable(), BaseFireBlock.getState(level, p));
					lit++;
				}
			}
		}
		lastAt = at;
		lastBroke = broke;
		lastLit = lit;
		return new int[] {broke, lit};
	}
}
