package dk.ulfen.medieval.entity;

import com.geckolib.animatable.GeoEntity;

import dk.ulfen.medieval.species.Species;

/** One of the mod's beings (hostile, friendly or companion): its species and its one-off animations. */
public interface Being extends GeoEntity {
	Species species();

	/** Plays a one-off animation (attack) if this being has it. */
	default void playAction(String name) {
		if (species().hasAnimation(name)) triggerAnim("action", name);
	}

	BeingLogic logic();
}
