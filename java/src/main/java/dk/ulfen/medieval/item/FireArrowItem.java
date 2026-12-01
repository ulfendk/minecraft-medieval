package dk.ulfen.medieval.item;

import dk.ulfen.medieval.MedievalRegistry;
import dk.ulfen.medieval.entity.FireArrow;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.projectile.arrow.AbstractArrow;
import net.minecraft.world.item.ArrowItem;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import org.jspecify.annotations.Nullable;

/** Fire arrows: bows, crossbows and the longbow shoot them as burning arrows (FireArrow). */
public class FireArrowItem extends ArrowItem {
	public FireArrowItem(Properties props) {
		super(props);
	}

	@Override
	public AbstractArrow createArrow(Level level, ItemStack ammo, LivingEntity shooter, @Nullable ItemStack weapon) {
		return new FireArrow(MedievalRegistry.FIRE_ARROW, shooter, level, ammo.copyWithCount(1), weapon);
	}
}
