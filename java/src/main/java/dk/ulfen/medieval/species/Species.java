package dk.ulfen.medieval.species;

import java.util.List;

import org.jspecify.annotations.Nullable;

/**
 * One being's stats, weapons and spawn rules, generated from src/creatures/*.mjs into
 * data/medieval/species.json by tools/java.mjs (the same numbers as the Bedrock add-on).
 * Field names match the JSON; records are null for beings without that part.
 */
public record Species(
	String id,
	String kind,
	double health,
	int xp,
	float width,
	float height,
	double speed,
	double attack,
	double knockbackResistance,
	double followRange,
	double armor,
	@Nullable Gift gift,
	@Nullable Tame tame,
	@Nullable Weapon weapon,
	List<String> hunts,
	@Nullable Ride ride,
	@Nullable Barding barding,
	Traits traits,
	Sounds sounds,
	List<Spawn> spawn,
	List<String> egg,
	List<String> animations,
	boolean glow
) {
	public boolean hostile() {
		return kind.equals("hostile");
	}

	public boolean companion() {
		return kind.equals("companion");
	}

	public boolean archer() {
		return weapon != null && weapon.type().equals("bow");
	}

	public boolean hasAnimation(String name) {
		return animations.contains(name);
	}

	/** The King and the Princess: a gift for one of `wants`, at most once every `cooldown` seconds. */
	public record Gift(List<String> wants, String gives, int cooldown, String message) {}

	public record Tame(List<String> items, float chance) {}

	/** An archer's bow: seconds between shots and how far it shoots. */
	public record Weapon(String type, float intervalMin, float intervalMax, float range) {}

	/** The warhorse: its speed when ridden, the rider's seat height, and its charge. */
	public record Ride(double speed, double seat, Charge charge) {
		public record Charge(double speed, float damage, double knockback, int cooldown) {}
	}

	public record Barding(double armor) {}

	public record Traits(boolean noFall) {}

	public record Sounds(String ambient, String hurt, String death, String step, float pitchMin, float pitchMax, int interval) {}

	public record Spawn(List<String> biomes, String placement, int weight, int min, int max) {}
}
