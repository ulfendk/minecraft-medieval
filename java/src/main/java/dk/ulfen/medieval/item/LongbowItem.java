package dk.ulfen.medieval.item;

import dk.ulfen.medieval.species.SpeciesRegistry;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.projectile.Projectile;
import net.minecraft.world.entity.projectile.arrow.AbstractArrow;
import net.minecraft.world.item.BowItem;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;

/** The longbow: a bow whose arrows hit harder (as scripts/knights.js on Bedrock). */
public class LongbowItem extends BowItem {
	public LongbowItem(Properties props) {
		super(props);
	}

	@Override
	protected Projectile createProjectile(Level level, LivingEntity shooter, ItemStack weapon, ItemStack ammo, boolean crit) {
		Projectile p = super.createProjectile(level, shooter, weapon, ammo, crit);
		if (p instanceof AbstractArrow arrow) arrow.setBaseDamage(2.0 + SpeciesRegistry.siege().longbow().damageBonus()); // a bow arrow does 2
		return p;
	}
}
