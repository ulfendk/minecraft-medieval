package dk.ulfen.medieval.species;

import java.util.Map;

/**
 * The siege engines, their missiles, the lance, the longbow and the fire arrow, from
 * data/medieval/siege.json (src/machines.mjs and src/items.mjs).
 */
public record SiegeSpec(
	Map<String, Engine> engines,
	Map<String, Missile> missiles,
	double gravity,
	double drag,
	Lance lance,
	Longbow longbow,
	FireArrow fireArrow,
	int towerSkirt,
	int portcullisLift
) {
	/** Ammunition item -> missile; range in blocks; launch angle (degrees); seconds to reload; launch height. */
	public record Engine(Map<String, String> ammo, double rangeMin, double rangeMax, double angle, double reload, double launch) {}

	/** Damage on a direct hit, splash damage within `radius`, crater radius, fire radius. */
	public record Missile(float damage, float splash, double radius, double crater, double fire) {}

	public record Lance(float damage, float speed, int durability, float perSpeed, float maxBonus) {}

	public record Longbow(int durability, double damageBonus) {}

	public record FireArrow(double damage, int burn) {}
}
