package fr.atheria.vehicules;

import net.minecraft.client.Minecraft;
import net.minecraft.util.Mth;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.ModList;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.event.lifecycle.FMLClientSetupEvent;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.ViewportEvent;
import net.neoforged.neoforge.common.NeoForge;

@Mod(value = "atheriavh", dist = Dist.CLIENT)
public final class AtheriaVehicules {
    /** Part de l'inclinaison de la moto que suit la vue : tout suivre (32 degrés) donne mal au cœur. */
    private static final float VUE = 0.35F;

    public AtheriaVehicules(IEventBus bus) {
        // en dernier : Immersive Vehicles vient de pencher la vue autant que la moto
        NeoForge.EVENT_BUS.addListener(EventPriority.LOWEST, (ViewportEvent.ComputeCameraAngles e) -> {
            var joueur = Minecraft.getInstance().player;
            if (joueur != null && Selle.de(joueur) != null) e.setRoll(Mth.wrapDegrees(e.getRoll()) * VUE);
        });
        if (ModList.get().isLoaded("lambdynlights")) NeoForge.EVENT_BUS.addListener((ClientTickEvent.Post e) -> Phares.suivre());
        bus.addListener((FMLClientSetupEvent e) -> {
            if (!ModList.get().isLoaded("entity_model_features")) return;
            try { traben.entity_model_features.EMFAnimationApi.registerAnimationHook(new PoseMotard()); }
            catch (Throwable t) { org.slf4j.LoggerFactory.getLogger("atheriavh").warn("pose du motard : EMF refuse le crochet", t); }
        });
    }
}
