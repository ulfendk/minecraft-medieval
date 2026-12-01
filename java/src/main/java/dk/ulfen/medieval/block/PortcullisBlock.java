package dk.ulfen.medieval.block;

import java.util.ArrayDeque;
import java.util.HashSet;
import java.util.Set;

import dk.ulfen.medieval.Medieval;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.HorizontalDirectionalBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.BooleanProperty;
import net.minecraft.world.level.redstone.Orientation;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;
import org.jspecify.annotations.Nullable;

/**
 * The portcullis (as scripts/castle.js on Bedrock): an iron grating across the middle of its block.
 * Use it, or give it a redstone signal, and it rises into the arch above together with every
 * portcullis block joined to it; again, and they come down. Raised, you walk under it.
 */
public class PortcullisBlock extends HorizontalDirectionalBlock {
	public static final BooleanProperty OPEN = BlockStateProperties.OPEN;
	public static final BooleanProperty POWERED = BlockStateProperties.POWERED;
	private static final VoxelShape NS = Block.box(0, 0, 7, 16, 16, 9);
	private static final VoxelShape EW = Block.box(7, 0, 0, 9, 16, 16);
	private static final VoxelShape NS_UP = Block.box(0, 14, 7, 16, 16, 9);
	private static final VoxelShape EW_UP = Block.box(7, 14, 0, 9, 16, 16);

	public PortcullisBlock(Properties props) {
		super(props);
		this.registerDefaultState(this.stateDefinition.any().setValue(FACING, Direction.NORTH).setValue(OPEN, false).setValue(POWERED, false));
	}

	@Override
	protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> builder) {
		builder.add(FACING, OPEN, POWERED);
	}

	@Override
	public @Nullable BlockState getStateForPlacement(BlockPlaceContext context) {
		return this.defaultBlockState().setValue(FACING, context.getHorizontalDirection().getOpposite());
	}

	private static boolean alongX(BlockState state) {
		return state.getValue(FACING).getAxis() == Direction.Axis.Z;
	}

	@Override
	protected VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) {
		if (state.getValue(OPEN)) return alongX(state) ? NS_UP : EW_UP;
		return alongX(state) ? NS : EW;
	}

	@Override
	protected VoxelShape getCollisionShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) {
		return state.getValue(OPEN) ? Shapes.empty() : getShape(state, level, pos, context);
	}

	/** Raise (open) or lower the portcullis at `pos` and every portcullis block joined to it, up to 64. Returns how many moved. */
	public static int setOpen(Level level, BlockPos pos, boolean open) {
		Block self = level.getBlockState(pos).getBlock();
		Set<BlockPos> seen = new HashSet<>();
		ArrayDeque<BlockPos> todo = new ArrayDeque<>();
		todo.add(pos);
		int n = 0;
		while (!todo.isEmpty() && n < 64) {
			BlockPos p = todo.pop();
			if (!seen.add(p)) continue;
			BlockState s = level.getBlockState(p);
			if (!s.is(self)) continue;
			level.setBlock(p, s.setValue(OPEN, open), Block.UPDATE_CLIENTS);
			n++;
			for (Direction d : Direction.values()) todo.add(p.relative(d));
		}
		level.playSound(null, pos, open ? SoundEvents.IRON_DOOR_OPEN : SoundEvents.ANVIL_LAND, SoundSource.BLOCKS, 0.8F, open ? 0.6F : 1.4F);
		return n;
	}

	@Override
	protected InteractionResult useWithoutItem(BlockState state, Level level, BlockPos pos, Player player, BlockHitResult hit) {
		if (level instanceof ServerLevel) {
			boolean open = !state.getValue(OPEN);
			setOpen(level, pos, open);
			player.sendOverlayMessage(Component.translatable(Medieval.MOD_ID + (open ? ".portcullis_up" : ".portcullis_down")));
		}
		return InteractionResult.SUCCESS;
	}

	@Override
	protected void neighborChanged(BlockState state, Level level, BlockPos pos, Block neighbor, @Nullable Orientation orientation, boolean moved) {
		boolean powered = level.hasNeighborSignal(pos);
		if (powered == state.getValue(POWERED)) return;
		level.setBlock(pos, state.setValue(POWERED, powered), Block.UPDATE_CLIENTS);
		if (powered != state.getValue(OPEN)) setOpen(level, pos, powered);
	}
}
