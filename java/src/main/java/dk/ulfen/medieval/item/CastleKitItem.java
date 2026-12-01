package dk.ulfen.medieval.item;

import dk.ulfen.medieval.Medieval;
import dk.ulfen.medieval.MedievalRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.structure.templatesystem.StructurePlaceSettings;
import net.minecraft.world.level.levelgen.structure.templatesystem.StructureTemplate;
import net.minecraft.world.phys.Vec3;

/**
 * The Castle Tower Kit: builds a stone tower (with its archer) a few blocks in front of you,
 * turned so its door faces you, if there is room (as scripts/castle.js does on Bedrock).
 */
public class CastleKitItem extends Item {
	public CastleKitItem(Properties props) {
		super(props);
	}

	/** Builds the tower centred on `centre` (its floor at centre's height). Returns false if there is no room. */
	public static boolean build(ServerLevel level, BlockPos centre, Rotation rotation, boolean check) {
		StructureTemplate t = level.getStructureTemplateManager().get(MedievalRegistry.id("castle_tower")).orElse(null);
		if (t == null) return false;
		int size = t.getSize().getX(), height = t.getSize().getY();
		int skirt = dk.ulfen.medieval.species.SpeciesRegistry.siege().towerSkirt();
		BlockPos corner = centre.offset(-size / 2, -skirt, -size / 2);
		if (check) {
			int solid = 0;
			for (BlockPos p : BlockPos.betweenClosed(corner.offset(0, skirt, 0), corner.offset(size - 1, height - 1, size - 1))) {
				BlockState s = level.getBlockState(p);
				if (!s.isAir() && !s.canBeReplaced()) solid++;
			}
			if (solid > 6) return false;
		}
		StructurePlaceSettings settings = new StructurePlaceSettings().setRotation(rotation).setRotationPivot(new BlockPos(size / 2, 0, size / 2));
		t.placeInWorld(level, corner, corner, settings, level.getRandom(), Block.UPDATE_ALL);
		return true;
	}

	@Override
	public InteractionResult use(Level level, Player player, InteractionHand hand) {
		if (!(level instanceof ServerLevel server)) return InteractionResult.SUCCESS;
		Vec3 d = player.getViewVector(1.0F).multiply(1, 0, 1).normalize();
		int reach = 7;
		BlockPos centre = BlockPos.containing(player.getX() + d.x * reach, player.getY(), player.getZ() + d.z * reach);
		// The door is in the south wall: turn the tower so it faces the player.
		Rotation rotation = Math.abs(d.x) > Math.abs(d.z)
			? (d.x > 0 ? Rotation.CLOCKWISE_90 : Rotation.COUNTERCLOCKWISE_90)
			: (d.z > 0 ? Rotation.CLOCKWISE_180 : Rotation.NONE);
		if (!build(server, centre, rotation, true)) {
			player.sendOverlayMessage(Component.translatable(Medieval.MOD_ID + ".kit_no_room"));
			return InteractionResult.FAIL;
		}
		player.getItemInHand(hand).consume(1, player);
		player.sendOverlayMessage(Component.translatable(Medieval.MOD_ID + ".kit_built"));
		server.playSound(null, centre, SoundEvents.PLAYER_LEVELUP, SoundSource.PLAYERS, 0.8F, 1.2F);
		return InteractionResult.SUCCESS;
	}
}
