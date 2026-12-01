package dk.ulfen.medieval.species;

import org.jspecify.annotations.Nullable;

/**
 * One item of the mod, from data/medieval/items.json (src/items.mjs). `kind` is one of
 * basic, sword, lance, bow, arrow, armor, helmet, barding, present, engine, kit.
 */
public record Gear(String id, String kind, int stack, @Nullable Integer helmet, @Nullable Weapon weapon, @Nullable Armor armor) {
	/** A sword or the lance: damage in hit points (fist included), attack speed, tier and durability. */
	public record Weapon(float damage, float speed, String tier, int durability) {}

	public record Armor(String set, String piece) {}
}
