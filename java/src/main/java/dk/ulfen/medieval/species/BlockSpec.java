package dk.ulfen.medieval.species;

import java.util.List;

import org.jspecify.annotations.Nullable;

/**
 * One block of the mod, from data/medieval/blocks.json (src/blocks.mjs). `kind` is one of
 * cube, portcullis, throne, wall; `sound` names a vanilla SoundType field; `box` is the plate
 * of a wall block in pixels (x0, y0, z0, x1, y1, z1), fixed to the wall to its south.
 */
public record BlockSpec(String id, String kind, String sound, String color, float hardness, @Nullable List<Integer> box) {}
