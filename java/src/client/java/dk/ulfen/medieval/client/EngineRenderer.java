package dk.ulfen.medieval.client;

import com.geckolib.constant.dataticket.DataTicket;
import com.geckolib.model.DefaultedEntityGeoModel;
import com.geckolib.renderer.GeoEntityRenderer;
import com.geckolib.renderer.base.BoneSnapshots;
import com.geckolib.renderer.base.RenderPassInfo;

import dk.ulfen.medieval.MedievalRegistry;
import dk.ulfen.medieval.entity.SiegeEngine;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.state.LivingEntityRenderState;

/** The trebuchet and the catapult; the stone in the sling (bone `load`) only while it is loaded. */
public class EngineRenderer extends GeoEntityRenderer<SiegeEngine, LivingEntityRenderState> {
	private static final DataTicket<Boolean> LOADED = DataTicket.create("medieval_loaded", Boolean.class);

	public EngineRenderer(EntityRendererProvider.Context context, String id) {
		super(context, new DefaultedEntityGeoModel<>(MedievalRegistry.id(id)));
		this.shadowRadius = 1.0F;
	}

	@Override
	public void addRenderData(SiegeEngine engine, Void relatedObject, LivingEntityRenderState renderState, float partialTick) {
		super.addRenderData(engine, relatedObject, renderState, partialTick);
		renderState.addGeckolibData(LOADED, engine.loaded() > 0);
	}

	@Override
	public void adjustModelBonesForRender(RenderPassInfo<LivingEntityRenderState> info, BoneSnapshots snapshots) {
		super.adjustModelBonesForRender(info, snapshots);
		if (!Boolean.TRUE.equals(info.renderState().getGeckolibData(LOADED))) snapshots.ifPresent("load", b -> b.skipRender(true));
	}
}
