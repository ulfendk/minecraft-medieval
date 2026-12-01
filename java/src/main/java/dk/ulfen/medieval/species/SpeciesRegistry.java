package dk.ulfen.medieval.species;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;

import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.entity.EntityType;

/** Loads data/medieval/species.json, items.json, blocks.json, reward.json and siege.json from the mod jar at startup. */
public final class SpeciesRegistry {
	private static final Map<String, Species> BY_ID = new LinkedHashMap<>();
	private static final Map<String, Gear> GEAR = new LinkedHashMap<>();
	private static final Map<String, BlockSpec> BLOCKS = new LinkedHashMap<>();
	private static final List<Loot> REWARD = new java.util.ArrayList<>();
	private static SiegeSpec siege;

	private SpeciesRegistry() {}

	public static void load() {
		if (!BY_ID.isEmpty()) return;
		for (Species s : read("species.json", new TypeToken<List<Species>>() {})) BY_ID.put(s.id(), s);
		for (Gear g : read("items.json", new TypeToken<List<Gear>>() {})) GEAR.put(g.id(), g);
		for (BlockSpec b : read("blocks.json", new TypeToken<List<BlockSpec>>() {})) BLOCKS.put(b.id(), b);
		REWARD.addAll(read("reward.json", new TypeToken<List<Loot>>() {}));
		siege = read("siege.json", new TypeToken<SiegeSpec>() {});
	}

	private static <T> T read(String file, TypeToken<T> type) {
		try (InputStream in = SpeciesRegistry.class.getResourceAsStream("/data/medieval/" + file)) {
			if (in == null) throw new IllegalStateException(file + " missing from the mod jar (run `npm run build`)");
			return new Gson().fromJson(new InputStreamReader(in, StandardCharsets.UTF_8), type.getType());
		} catch (IOException e) {
			throw new IllegalStateException("Could not read " + file, e);
		}
	}

	public static Iterable<Species> all() {
		load();
		return BY_ID.values();
	}

	public static Iterable<Gear> gear() {
		load();
		return GEAR.values();
	}

	public static Iterable<BlockSpec> blocks() {
		load();
		return BLOCKS.values();
	}

	/** The siege engines, missiles, lance, longbow and fire arrow. */
	public static SiegeSpec siege() {
		load();
		return siege;
	}

	/** What a Royal Reward may hold. */
	public static List<Loot> reward() {
		load();
		return REWARD;
	}

	public static Gear gear(String id) {
		load();
		Gear g = GEAR.get(id);
		if (g == null) throw new IllegalArgumentException("Unknown item " + id);
		return g;
	}

	public static Species get(String id) {
		load();
		Species s = BY_ID.get(id);
		if (s == null) throw new IllegalArgumentException("Unknown being " + id);
		return s;
	}

	/** Species of one of our entity types (its registry path is the species id). */
	public static Species of(EntityType<?> type) {
		return get(BuiltInRegistries.ENTITY_TYPE.getKey(type).getPath());
	}
}
