package dk.ulfen.medieval.item;

import dk.ulfen.medieval.species.SpeciesRegistry;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.Item;
import net.minecraft.world.phys.Vec3;

/**
 * The lance (as scripts/knights.js on Bedrock): not much on foot; from the back of a mount, the
 * faster it goes the harder the lance hits.
 */
public class LanceItem extends Item {
	public LanceItem(Properties props) {
		super(props);
	}

	/** Extra damage from the back of a mount going `speed` blocks per tick. */
	public static float bonus(double speed) {
		var l = SpeciesRegistry.siege().lance();
		return Math.min(l.maxBonus(), Math.round(speed * l.perSpeed()));
	}

	@Override
	public float getAttackDamageBonus(Entity target, float damage, DamageSource source) {
		if (source.getEntity() instanceof LivingEntity rider && rider.getVehicle() != null) {
			Vec3 v = rider.getVehicle().getDeltaMovement();
			return bonus(Math.sqrt(v.x * v.x + v.z * v.z));
		}
		return 0;
	}
}
