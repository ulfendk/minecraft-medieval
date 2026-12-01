package dk.ulfen.medieval.entity;

import com.geckolib.animatable.instance.AnimatableInstanceCache;
import com.geckolib.animatable.manager.AnimatableManager;
import com.geckolib.util.GeckoLibUtil;

import dk.ulfen.medieval.Medieval;
import dk.ulfen.medieval.species.Species;
import dk.ulfen.medieval.species.SpeciesRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.AgeableMob;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.TamableAnimal;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.animal.Animal;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import org.jspecify.annotations.Nullable;

/**
 * Beings you can win over: the knight (pay him in gold ingots) and the warhorse (a golden
 * apple; see Warhorse). A knight you have won follows you, sits when told to (use him with
 * an empty hand) and fights for you; wild knights fight monsters and raiders anyway.
 */
public class CompanionBeing extends TamableAnimal implements Being {
	private final AnimatableInstanceCache geoCache = GeckoLibUtil.createInstanceCache(this);
	private @Nullable Species species;
	private @Nullable BeingLogic logic;

	public CompanionBeing(EntityType<? extends CompanionBeing> type, Level level) {
		super(type, level);
		this.setTame(false, false);
	}

	/** Its taming item (gold ingot, golden apple). */
	public boolean isTameItem(ItemStack stack) {
		Species.Tame t = species().tame();
		return t != null && t.items().contains(BuiltInRegistries.ITEM.getKey(stack.getItem()).toString());
	}

	@Override
	public boolean isFood(ItemStack stack) {
		return isTameItem(stack);
	}

	/** The message when it is won over. */
	protected String tamedMessage() {
		return "tamed";
	}

	@Override
	public InteractionResult mobInteract(Player player, InteractionHand hand) {
		ItemStack held = player.getItemInHand(hand);
		if (!this.isTame() && isTameItem(held)) {
			held.consume(1, player);
			if (this.level() instanceof ServerLevel level) {
				if (this.random.nextFloat() < species().tame().chance()) {
					this.tame(player);
					this.navigation.stop();
					this.setTarget(null);
					if (species().ride() == null) this.setOrderedToSit(true);
					level.broadcastEntityEvent(this, (byte) 7);
					player.sendOverlayMessage(Component.translatable(Medieval.MOD_ID + "." + tamedMessage()));
				} else {
					level.broadcastEntityEvent(this, (byte) 6);
				}
			}
			return InteractionResult.SUCCESS;
		}
		if (this.isTame() && this.isOwnedBy(player)) {
			if (isTameItem(held) && this.getHealth() < this.getMaxHealth()) {
				held.consume(1, player);
				this.heal(8);
				return InteractionResult.SUCCESS;
			}
			if (held.isEmpty() && species().ride() == null) {
				this.setOrderedToSit(!this.isOrderedToSit());
				this.jumping = false;
				this.navigation.stop();
				this.setTarget(null);
				return InteractionResult.SUCCESS;
			}
		}
		return super.mobInteract(player, hand);
	}

	@Override
	public @Nullable AgeableMob getBreedOffspring(ServerLevel level, AgeableMob partner) {
		return null;
	}

	@Override
	public boolean canFallInLove() {
		return false;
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
		return BeingLogic.attributes(Animal.createAnimalAttributes(), s);
	}

	@Override
	protected void registerGoals() {
		logic().addGoals(this.goalSelector, this.targetSelector);
	}

	@Override
	public boolean doHurtTarget(ServerLevel level, Entity target) {
		playAction("attack");
		return super.doHurtTarget(level, target);
	}

	/** A knight you have won doesn't turn on your other companions. */
	@Override
	public boolean wantsToAttack(LivingEntity target, LivingEntity owner) {
		return !(target instanceof TamableAnimal t && t.isTame() && t.getOwner() == owner) && !(target instanceof Player);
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
