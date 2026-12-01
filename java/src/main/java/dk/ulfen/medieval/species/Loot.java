package dk.ulfen.medieval.species;

import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.util.RandomSource;
import net.minecraft.world.item.ItemStack;

/** One entry of a weighted loot list (what a Royal Reward holds, data/medieval/reward.json). */
public record Loot(String item, int min, int max, int weight) {
	public ItemStack roll(RandomSource random) {
		return new ItemStack(BuiltInRegistries.ITEM.getValue(Identifier.parse(item)), min + random.nextInt(max - min + 1));
	}

	public static ItemStack pick(Iterable<Loot> list, RandomSource random) {
		int total = 0;
		for (Loot l : list) total += l.weight();
		int r = random.nextInt(total);
		Loot last = null;
		for (Loot l : list) {
			last = l;
			if ((r -= l.weight()) < 0) return l.roll(random);
		}
		return last.roll(random);
	}
}
