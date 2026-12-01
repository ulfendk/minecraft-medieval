package dk.ulfen.medieval.client;

import dk.ulfen.medieval.entity.FireArrow;
import net.minecraft.client.renderer.entity.ArrowRenderer;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.TippableArrowRenderer;
import net.minecraft.client.renderer.entity.state.ArrowRenderState;
import net.minecraft.resources.Identifier;

/** A fire arrow looks like an arrow; it burns because it is on fire. */
public class FireArrowRenderer extends ArrowRenderer<FireArrow, ArrowRenderState> {
	public FireArrowRenderer(EntityRendererProvider.Context context) {
		super(context);
	}

	@Override
	protected Identifier getTextureLocation(ArrowRenderState state) {
		return TippableArrowRenderer.NORMAL_ARROW_LOCATION;
	}

	@Override
	public ArrowRenderState createRenderState() {
		return new ArrowRenderState();
	}
}
