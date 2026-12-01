package dk.ulfen.medieval;

import dk.ulfen.medieval.species.SpeciesRegistry;
import net.fabricmc.api.ModInitializer;

public class Medieval implements ModInitializer {
	public static final String MOD_ID = "medieval";

	@Override
	public void onInitialize() {
		SpeciesRegistry.load();
		MedievalRegistry.register();
	}
}
