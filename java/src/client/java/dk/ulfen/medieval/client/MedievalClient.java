package dk.ulfen.medieval.client;

import dk.ulfen.medieval.MedievalRegistry;
import dk.ulfen.medieval.species.SpeciesRegistry;
import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.renderer.entity.EntityRenderers;
import net.minecraft.client.renderer.entity.ThrownItemRenderer;
import net.minecraft.world.entity.EntityType;

public class MedievalClient implements ClientModInitializer {
	@Override
	public void onInitializeClient() {
		MedievalRegistry.TYPES.forEach(MedievalClient::being);
		MedievalRegistry.ENGINES.forEach((id, type) -> EntityRenderers.register(type, ctx -> new EngineRenderer(ctx, id)));
		EntityRenderers.register(MedievalRegistry.BOULDER, ctx -> new ThrownItemRenderer<>(ctx, 3.0F, true));
		EntityRenderers.register(MedievalRegistry.FIRE_POT, ctx -> new ThrownItemRenderer<>(ctx, 1.5F, true));
		EntityRenderers.register(MedievalRegistry.FIRE_ARROW, FireArrowRenderer::new);
	}

	@SuppressWarnings({ "unchecked", "rawtypes" })
	private static void being(String id, EntityType<?> type) {
		boolean glow = SpeciesRegistry.get(id).glow();
		EntityRenderers.register((EntityType) type, ctx -> new BeingRenderer(ctx, id, glow));
	}
}
