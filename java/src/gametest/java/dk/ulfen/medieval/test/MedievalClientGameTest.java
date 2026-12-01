package dk.ulfen.medieval.test;

import dk.ulfen.medieval.species.Species;
import dk.ulfen.medieval.species.SpeciesRegistry;
import net.fabricmc.fabric.api.client.gametest.v1.FabricClientGameTest;
import net.fabricmc.fabric.api.client.gametest.v1.context.ClientGameTestContext;
import net.fabricmc.fabric.api.client.gametest.v1.context.TestSingleplayerContext;

/**
 * Starts a real client and screenshots all the beings in a row with the siege engines, and the
 * castle (run with `./gradlew runClientGameTest`; images land in build/run/clientGameTest/screenshots).
 */
public class MedievalClientGameTest implements FabricClientGameTest {
	@Override
	public void runTest(ClientGameTestContext context) {
		try (TestSingleplayerContext world = context.worldBuilder().create()) {
			world.getServer().runCommand("gamerule doDaylightCycle false");
			world.getServer().runCommand("gamerule doMobSpawning false");
			world.getServer().runCommand("weather clear");
			world.getServer().runCommand("time set 6000");
			context.waitTicks(20);
			int x = -9;
			for (Species s : SpeciesRegistry.all()) {
				world.getServer().runCommand("summon medieval:" + s.id() + " " + x + " -60 0 {NoAI:1b,Rotation:[180f,0f]}");
				x += 3;
			}
			world.getServer().runCommand("summon medieval:trebuchet -5 -60 -10 {Rotation:[120f,0f]}");
			world.getServer().runCommand("summon medieval:catapult 5 -60 -10 {Rotation:[240f,0f]}");
			world.getServer().runCommand("tp @p 0 -57 -16 0 10");
			context.waitTicks(80);
			context.takeScreenshot("medieval_lineup");
			world.getServer().runCommand("place template medieval:castle 20 -64 -60");
			world.getServer().runCommand("tp @p 35.5 -50 -12 180 20");
			context.waitTicks(80);
			context.takeScreenshot("medieval_castle");
		}
	}
}
