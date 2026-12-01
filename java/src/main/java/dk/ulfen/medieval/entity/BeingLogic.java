package dk.ulfen.medieval.entity;

import com.geckolib.animatable.manager.AnimatableManager;
import com.geckolib.animation.AnimationController;
import com.geckolib.animation.RawAnimation;
import com.geckolib.animation.object.PlayState;
import com.geckolib.constant.DataTickets;

import dk.ulfen.medieval.Medieval;
import dk.ulfen.medieval.species.Species;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.world.entity.PathfinderMob;
import net.minecraft.world.entity.TamableAnimal;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.goal.FloatGoal;
import net.minecraft.world.entity.ai.goal.FollowOwnerGoal;
import net.minecraft.world.entity.ai.goal.GoalSelector;
import net.minecraft.world.entity.ai.goal.LookAtPlayerGoal;
import net.minecraft.world.entity.ai.goal.MeleeAttackGoal;
import net.minecraft.world.entity.ai.goal.PanicGoal;
import net.minecraft.world.entity.ai.goal.RangedAttackGoal;
import net.minecraft.world.entity.ai.goal.RandomLookAroundGoal;
import net.minecraft.world.entity.ai.goal.SitWhenOrderedToGoal;
import net.minecraft.world.entity.ai.goal.WaterAvoidingRandomStrollGoal;
import net.minecraft.world.entity.ai.goal.target.HurtByTargetGoal;
import net.minecraft.world.entity.ai.goal.target.NearestAttackableTargetGoal;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.animal.golem.IronGolem;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.entity.monster.RangedAttackMob;
import net.minecraft.world.entity.npc.villager.AbstractVillager;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.phys.Vec3;
import dk.ulfen.medieval.MedievalRegistry;

/**
 * Everything the beings share, whatever they extend (Monster, PathfinderMob or
 * TamableAnimal): attributes, goals by kind, the archers' fire arrows, sounds and the
 * GeckoLib controllers.
 */
public final class BeingLogic {
	private final PathfinderMob mob;
	private final Being being;

	public <T extends PathfinderMob & Being> BeingLogic(T mob) {
		this.mob = mob;
		this.being = mob;
	}

	private Species s() {
		return this.being.species();
	}

	public static AttributeSupplier.Builder attributes(AttributeSupplier.Builder b, Species s) {
		b.add(Attributes.MAX_HEALTH, s.health())
			.add(Attributes.MOVEMENT_SPEED, s.speed())
			.add(Attributes.FOLLOW_RANGE, s.followRange())
			.add(Attributes.KNOCKBACK_RESISTANCE, s.knockbackResistance())
			.add(Attributes.STEP_HEIGHT, 1.0)
			.add(Attributes.ARMOR, s.armor())
			.add(Attributes.ATTACK_DAMAGE, Math.max(1, s.attack()));
		return b;
	}

	/**
	 * Goals by kind: hostile ones hunt players, villagers and the castle folk; knights and
	 * archers hunt monsters; passive ones panic; tame ones follow.
	 */
	public void addGoals(GoalSelector goals, GoalSelector targets) {
		Species s = s();
		boolean fights = s.attack() > 0;
		goals.addGoal(0, new FloatGoal(this.mob));
		if (this.mob instanceof TamableAnimal tame && s.ride() == null) goals.addGoal(1, new SitWhenOrderedToGoal(tame));
		if (!fights) goals.addGoal(1, new PanicGoal(this.mob, 1.3));
		if (s.ranged() && this.mob instanceof RangedAttackMob ranged) {
			Species.Weapon w = s.weapon();
			goals.addGoal(3, new RangedAttackGoal(ranged, 1.0, Math.round(w.intervalMin() * 20), Math.round(w.intervalMax() * 20), w.range()));
		} else if (fights) {
			goals.addGoal(3, new MeleeAttackGoal(this.mob, 1.25, true));
		}
		if (this.mob instanceof TamableAnimal tame) goals.addGoal(5, new FollowOwnerGoal(tame, 1.1, 10.0F, 3.0F));
		if (s.guard() > 0) goals.addGoal(4, new net.minecraft.world.entity.ai.goal.MoveTowardsRestrictionGoal(this.mob, 1.0));
		goals.addGoal(8, new WaterAvoidingRandomStrollGoal(this.mob, 0.8));
		goals.addGoal(9, new LookAtPlayerGoal(this.mob, Player.class, 8.0F));
		goals.addGoal(10, new RandomLookAroundGoal(this.mob));

		if (s.hostile()) {
			targets.addGoal(1, new HurtByTargetGoal(this.mob).setAlertOthers());
			targets.addGoal(2, new NearestAttackableTargetGoal<>(this.mob, Player.class, true));
			targets.addGoal(3, new NearestAttackableTargetGoal<>(this.mob, AbstractVillager.class, false));
			targets.addGoal(3, new NearestAttackableTargetGoal<>(this.mob, IronGolem.class, true));
			// The Black Knights and their raiders fight the castle folk.
			targets.addGoal(4, new NearestAttackableTargetGoal<>(this.mob, PathfinderMob.class, 10, true, false, (e, level) -> e instanceof Being b && !b.species().hostile()));
		} else if (fights) {
			targets.addGoal(1, new HurtByTargetGoal(this.mob).setAlertOthers());
			if (s.hunts().contains("monster")) {
				targets.addGoal(3, new NearestAttackableTargetGoal<>(this.mob, net.minecraft.world.entity.Mob.class, 10, true, false,
					(e, level) -> e instanceof Enemy && !(e instanceof net.minecraft.world.entity.monster.Creeper)));
			}
		}
	}

	private int burstLeft;
	private int burstDelay;
	private @org.jspecify.annotations.Nullable LivingEntity burstTarget;

	/** RangedAttackGoal fired: an archer looses a fire arrow; a dragon starts a burst of fireballs (shot in tick()). */
	public void shootAt(LivingEntity target) {
		if (!(this.mob.level() instanceof ServerLevel level)) return;
		if (s().weapon().type().equals("breath")) {
			this.burstTarget = target;
			this.burstLeft = s().weapon().burst();
			this.burstDelay = 0;
			this.being.playAction("attack");
			return;
		}
		FireArrow arrow = new FireArrow(MedievalRegistry.FIRE_ARROW, this.mob, level, new ItemStack(MedievalRegistry.item("fire_arrow")), null);
		double dx = target.getX() - this.mob.getX();
		double dz = target.getZ() - this.mob.getZ();
		double dy = target.getY(0.33) - arrow.getY();
		double flat = Math.sqrt(dx * dx + dz * dz);
		arrow.shoot(dx, dy + flat * 0.2, dz, 1.6F, 8 - level.getDifficulty().getId() * 2);
		level.addFreshEntity(arrow);
		this.mob.playSound(SoundEvents.SKELETON_SHOOT, 1.0F, 1.0F / (this.mob.getRandom().nextFloat() * 0.4F + 0.8F));
		this.being.playAction("attack");
	}

	/** A dragon's fireball at its target, from its jaws. */
	private void breathe(ServerLevel level, LivingEntity target) {
		Vec3 mouth = this.mob.position().add(this.mob.getLookAngle().scale(this.mob.getBbWidth() * 0.6)).add(0, this.mob.getBbHeight() * 0.8, 0);
		Vec3 dir = target.position().add(0, target.getBbHeight() / 2, 0).subtract(mouth).normalize();
		var ball = new net.minecraft.world.entity.projectile.hurtingprojectile.SmallFireball(level, this.mob,
			dir.add(this.mob.getRandom().triangle(0, 0.06), this.mob.getRandom().triangle(0, 0.06), this.mob.getRandom().triangle(0, 0.06)));
		ball.setPos(mouth);
		level.addFreshEntity(ball);
		this.mob.playSound(SoundEvents.BLAZE_SHOOT, 1.4F, 0.6F);
	}

	/** Every tick: the rest of a burst of fire, and a guard keeps to its home (the dragon's lair). */
	public void tick(ServerLevel level) {
		if (this.burstLeft > 0 && --this.burstDelay <= 0) {
			if (this.burstTarget != null && this.burstTarget.isAlive()) breathe(level, this.burstTarget);
			this.burstLeft--;
			this.burstDelay = 6;
		}
		if (s().guard() > 0 && !this.mob.hasHome()) this.mob.setHomeTo(this.mob.blockPosition(), s().guard());
	}

	// ---------------------------------------------------------------- sounds and animations

	public static SoundEvent sound(String id) {
		return BuiltInRegistries.SOUND_EVENT.getValue(Identifier.parse(id));
	}

	public float voicePitch() {
		Species.Sounds so = s().sounds();
		return so.pitchMin() + this.mob.getRandom().nextFloat() * (so.pitchMax() - so.pitchMin());
	}

	public String animation(String name) {
		return "animation." + Medieval.MOD_ID + "." + s().id() + "." + name;
	}

	public void registerControllers(AnimatableManager.ControllerRegistrar controllers) {
		Species s = s();
		controllers.add(new AnimationController<>("move", 4, state -> {
			Vec3 v = state.getDataOrDefault(DataTickets.VELOCITY, Vec3.ZERO);
			double speed = Math.sqrt(v.x * v.x + v.z * v.z) * 20;
			String anim = speed > 4 && s.hasAnimation("run") ? "run" : speed > 0.4 && s.hasAnimation("walk") ? "walk" : "idle";
			return state.setAndContinue(RawAnimation.begin().thenLoop(animation(anim)));
		}));
		AnimationController<?> action = new AnimationController<>("action", 2, state -> PlayState.STOP);
		if (s.hasAnimation("attack")) action.triggerableAnim("attack", RawAnimation.begin().thenPlay(animation("attack")));
		controllers.add(action);
	}
}
