package dk.ulfen.medieval.block;

import java.util.List;
import java.util.Map;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.HorizontalDirectionalBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;
import org.jspecify.annotations.Nullable;

/**
 * A thin plate fixed to the side of the block behind it (the heraldic shield); FACING
 * is the way its front faces. Its `box` (src/blocks.mjs) is given facing north, fixed to the
 * wall to its south, and turned for the other sides. You walk through it.
 */
public class WallPlateBlock extends HorizontalDirectionalBlock {
	private final Map<Direction, VoxelShape> shapes;

	public WallPlateBlock(Properties props, List<Integer> box) {
		super(props);
		double x0 = box.get(0), y0 = box.get(1), x1 = box.get(3), y1 = box.get(4), d = box.get(5) - box.get(2);
		this.shapes = Map.of(
			Direction.NORTH, Block.box(x0, y0, 16 - d, x1, y1, 16),
			Direction.SOUTH, Block.box(16 - x1, y0, 0, 16 - x0, y1, d),
			Direction.EAST, Block.box(0, y0, x0, d, y1, x1),
			Direction.WEST, Block.box(16 - d, y0, 16 - x1, 16, y1, 16 - x0));
		this.registerDefaultState(this.stateDefinition.any().setValue(FACING, Direction.NORTH));
	}

	@Override
	protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> builder) {
		builder.add(FACING);
	}

	@Override
	public @Nullable BlockState getStateForPlacement(BlockPlaceContext context) {
		// Fixed to what the player clicked: its front faces the player.
		return this.defaultBlockState().setValue(FACING, context.getHorizontalDirection().getOpposite());
	}

	@Override
	protected VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) {
		return this.shapes.get(state.getValue(FACING));
	}

	@Override
	protected VoxelShape getCollisionShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) {
		return Shapes.empty();
	}
}
