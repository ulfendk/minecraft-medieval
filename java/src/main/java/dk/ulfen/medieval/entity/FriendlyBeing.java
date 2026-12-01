package dk.ulfen.medieval.entity;

import com.geckolib.animatable.instance.AnimatableInstanceCache;
import com.geckolib.animatable.manager.AnimatableManager;
import com.geckolib.util.GeckoLibUtil;

import dk.ulfen.medieval.species.Species;
import dk.ulfen.medieval.species.SpeciesRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.PathfinderMob;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.monster.RangedAttackMob;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import net.minecraft.core.particles.ParticleTypes;
import dk.ulfen.medieval.Medieval;
import org.jspecify.annotations.Nullable;

/**
 * The King (a Royal Reward for a gold ingot), the Princess (a golden apple for a flower), each
 * at most once a minute, and the castle archers who shoot at monsters and raiders.
 */
public class FriendlyBeing extends PathfinderMob implements Being, RangedAttackMob {
	private final AnimatableInstanceCache geoCache = GeckoLibUtil.createInstanceCache(this);
	private @Nullable Species species;
	private @Nullable BeingLogic logic;

	/** Game time when the next gift may be given. */
	private long nextGift;

	public FriendlyBeing(EntityType<? extends FriendlyBeing> type, Level level) {
		super(type, level);
	}

	// ---------------------------------------------------------------- gifts

	public boolean canGive() {
		return this.level().getGameTime() >= this.nextGift;
	}

	@Override
	protected InteractionResult mobInteract(Player player, InteractionHand hand) {
		Species.Gift gift = species().gift();
		ItemStack held = player.getItemInHand(hand);
		if (gift != null && canGive() && gift.wants().contains(BuiltInRegistries.ITEM.getKey(held.getItem()).toString())) {
			if (this.level() instanceof ServerLevel level) {
				held.consume(1, player);
				this.nextGift = level.getGameTime() + gift.cooldown() * 20L;
				this.spawnAtLocation(level, new ItemStack(BuiltInRegistries.ITEM.getValue(Identifier.parse(gift.gives()))));
				player.sendOverlayMessage(Component.translatable(Medieval.MOD_ID + "." + gift.message()));
				level.sendParticles(ParticleTypes.HEART, getX(), getY() + 2, getZ(), 3, 0.4, 0.3, 0.4, 0);
				level.playSound(null, this, SoundEvents.EXPERIENCE_ORB_PICKUP, this.getSoundSource(), 0.8F, 1.2F);
			}
			return InteractionResult.SUCCESS;
		}
		return super.mobInteract(player, hand);
	}

	@Override
	protected void addAdditionalSaveData(ValueOutput out) {
		super.addAdditionalSaveData(out);
		out.putLong("NextGift", this.nextGift);
	}

	@Override
	protected void readAdditionalSaveData(ValueInput in) {
		super.readAdditionalSaveData(in);
		this.nextGift = in.getLongOr("NextGift", 0L);
	}

	@Override
	public Species species() {
		if (this.species == null) this.species = SpeciesRegistry.of(this.getType());
		return this.species;
	}

	@Override
	public BeingLogic logic() {
		if (this.logic == null) this.logic = new BeingLogic(this);
		return this.logic;
	}

	public static AttributeSupplier.Builder createAttributes(Species s) {
		return BeingLogic.attributes(PathfinderMob.createMobAttributes(), s);
	}

	@Override
	protected void registerGoals() {
		logic().addGoals(this.goalSelector, this.targetSelector);
	}

	@Override
	public void aiStep() {
		super.aiStep();
		if (this.level() instanceof ServerLevel level) logic().tick(level);
	}

	@Override
	public void performRangedAttack(LivingEntity target, float power) {
		logic().shootAt(target);
	}

	@Override
	public boolean doHurtTarget(ServerLevel level, Entity target) {
		playAction("attack");
		return super.doHurtTarget(level, target);
	}

	@Override
	public boolean causeFallDamage(double fallDistance, float damageModifier, DamageSource source) {
		return !species().traits().noFall() && super.causeFallDamage(fallDistance, damageModifier, source);
	}

	@Override
	protected int getBaseExperienceReward(ServerLevel level) {
		return species().xp();
	}

	@Override
	protected @Nullable SoundEvent getAmbientSound() {
		return BeingLogic.sound(species().sounds().ambient());
	}

	@Override
	protected SoundEvent getHurtSound(DamageSource source) {
		return BeingLogic.sound(species().sounds().hurt());
	}

	@Override
	protected SoundEvent getDeathSound() {
		return BeingLogic.sound(species().sounds().death());
	}

	@Override
	protected void playStepSound(BlockPos pos, BlockState state) {
		this.playSound(BeingLogic.sound(species().sounds().step()), 0.5F, 1.0F);
	}

	@Override
	public int getAmbientSoundInterval() {
		return species().sounds().interval() * 20;
	}

	@Override
	public float getVoicePitch() {
		return logic().voicePitch();
	}

	@Override
	public void registerControllers(AnimatableManager.ControllerRegistrar controllers) {
		logic().registerControllers(controllers);
	}

	@Override
	public AnimatableInstanceCache getAnimatableInstanceCache() {
		return this.geoCache;
	}
}
