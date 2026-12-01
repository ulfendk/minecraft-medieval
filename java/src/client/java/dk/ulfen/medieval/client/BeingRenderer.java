package dk.ulfen.medieval.client;

import com.geckolib.animatable.GeoEntity;
import com.geckolib.constant.dataticket.DataTicket;
import com.geckolib.model.DefaultedEntityGeoModel;
import com.geckolib.renderer.GeoEntityRenderer;
import com.geckolib.renderer.base.BoneSnapshots;
import com.geckolib.renderer.base.RenderPassInfo;
import com.geckolib.renderer.layer.builtin.AutoGlowingGeoLayer;

import dk.ulfen.medieval.MedievalRegistry;
import dk.ulfen.medieval.entity.Warhorse;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.state.LivingEntityRenderState;
import net.minecraft.world.entity.Mob;

/**
 * Draws one kind of being from its GeckoLib files: geckolib/models/entity/<id>.geo.json,
 * textures/entity/<id>.png and geckolib/animations/entity/<id>.animation.json, all generated
 * by tools/java.mjs. The Black Knight's visor and the raiders' eyes glow from
 * textures/entity/<id>_glowmask.png. The warhorse shows its barding only while it wears it.
 */
public class BeingRenderer<T extends Mob & GeoEntity> extends GeoEntityRenderer<T, LivingEntityRenderState> {
	private static final DataTicket<Boolean> BARDED = DataTicket.create("medieval_barded", Boolean.class);

	public BeingRenderer(EntityRendererProvider.Context context, String id, boolean glow) {
		super(context, new DefaultedEntityGeoModel<>(MedievalRegistry.id(id)));
		this.shadowRadius = id.equals("warhorse") ? 0.9F : 0.5F;
		if (glow) withRenderLayer(AutoGlowingGeoLayer::new);
	}

	@Override
	public void addRenderData(T animatable, Void relatedObject, LivingEntityRenderState renderState, float partialTick) {
		super.addRenderData(animatable, relatedObject, renderState, partialTick);
		if (animatable instanceof Warhorse horse) renderState.addGeckolibData(BARDED, horse.isBarded());
	}

	@Override
	public void adjustModelBonesForRender(RenderPassInfo<LivingEntityRenderState> info, BoneSnapshots snapshots) {
		super.adjustModelBonesForRender(info, snapshots);
		Boolean barded = info.renderState().getGeckolibData(BARDED);
		if (barded != null && !barded) {
			for (String bone : new String[] {"barding", "barding_head"}) snapshots.ifPresent(bone, b -> b.skipRender(true).skipChildrenRender(true));
		}
	}
}
