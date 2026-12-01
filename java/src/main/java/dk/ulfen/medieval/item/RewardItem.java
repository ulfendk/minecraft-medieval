package dk.ulfen.medieval.item;

import dk.ulfen.medieval.Medieval;
import dk.ulfen.medieval.species.Loot;
import dk.ulfen.medieval.species.SpeciesRegistry;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;

/** The King's Royal Reward: use it to open it (one roll of data/medieval/reward.json, as on Bedrock). */
public class RewardItem extends Item {
	public RewardItem(Properties props) {
		super(props);
	}

	/** What is in a Royal Reward. */
	public static ItemStack unwrap(net.minecraft.util.RandomSource random) {
		return Loot.pick(SpeciesRegistry.reward(), random);
	}

	@Override
	public InteractionResult use(Level level, Player player, InteractionHand hand) {
		if (level instanceof ServerLevel server) {
			player.getItemInHand(hand).consume(1, player);
			ItemStack stack = unwrap(player.getRandom());
			if (!player.getInventory().add(stack)) player.drop(stack, false, net.minecraft.util.Prediction.SERVER_ONLY);
			player.sendOverlayMessage(Component.translatable(Medieval.MOD_ID + ".reward"));
			server.playSound(null, player.blockPosition(), SoundEvents.PLAYER_LEVELUP, SoundSource.PLAYERS, 0.6F, 1.6F);
			server.sendParticles(ParticleTypes.HAPPY_VILLAGER, player.getX(), player.getY() + 1.2, player.getZ(), 8, 0.5, 0.5, 0.5, 0);
		}
		return InteractionResult.SUCCESS;
	}
}
