package dk.ulfen.medieval.entity;

import dk.ulfen.medieval.MedievalRegistry;
import dk.ulfen.medieval.species.SpeciesRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.projectile.arrow.AbstractArrow;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseFireBlock;
import net.minecraft.world.level.gamerules.GameRules;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.EntityHitResult;
import org.jspecify.annotations.Nullable;

/**
 * A fire arrow: an arrow that burns in flight, sets what it hits on fire and lights the block
 * where it lands (if the mobGriefing rule allows), like scripts' fire arrow on Bedrock. Bows,
 * crossbows and the longbow shoot it; the archers do too.
 */
public class FireArrow extends AbstractArrow {
	public FireArrow(EntityType<? extends FireArrow> type, Level level) {
		super(type, level);
		this.igniteForSeconds(100);
	}

	public FireArrow(EntityType<? extends FireArrow> type, LivingEntity owner, Level level, ItemStack pickup, @Nullable ItemStack weapon) {
		super(type, owner, level, pickup, weapon);
		this.igniteForSeconds(100);
		this.setBaseDamage(SpeciesRegistry.siege().fireArrow().damage() / 2.0);
	}

	@Override
	protected ItemStack getDefaultPickupItem() {
		return new ItemStack(MedievalRegistry.item("fire_arrow"));
	}

	@Override
	protected void onHitEntity(EntityHitResult hit) {
		super.onHitEntity(hit);
		hit.getEntity().igniteForSeconds(SpeciesRegistry.siege().fireArrow().burn());
	}

	@Override
	protected void onHitBlock(BlockHitResult hit) {
		super.onHitBlock(hit);
		if (!(this.level() instanceof ServerLevel level) || !level.getGameRules().get(GameRules.MOB_GRIEFING)) return;
		BlockPos at = hit.getBlockPos().relative(hit.getDirection());
		if (level.getBlockState(at).isAir() && BaseFireBlock.canBePlacedAt(level, at, hit.getDirection().getOpposite())) {
			level.setBlockAndUpdate(at, BaseFireBlock.getState(level, at));
		}
	}
}
