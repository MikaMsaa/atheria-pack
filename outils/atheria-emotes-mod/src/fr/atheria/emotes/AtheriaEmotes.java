package fr.atheria.emotes;

import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.RenderHandEvent;
import net.neoforged.neoforge.client.event.ViewportEvent;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.entity.EntityJoinLevelEvent;

/** Emotes des PNJ et des joueurs pilotées par le serveur (KubeJS : paquet « atheria_emote »), et PNJ cachés par joueur (« atheria_masques »). */
@Mod(value = AtheriaEmotes.ID, dist = Dist.CLIENT)
public final class AtheriaEmotes {
    public static final String ID = "atheria_emotes";

    public AtheriaEmotes(IEventBus bus) {
        NeoForge.EVENT_BUS.addListener(ClientTickEvent.Post.class, e -> {
            Actions.tick();
            Emotes.tick();
        });
        NeoForge.EVENT_BUS.addListener(ClientPlayerNetworkEvent.LoggingOut.class, e -> {
            Emotes.vider();
            Masques.vider();
        });
        // main vide en vue à la première personne pendant un dialogue ou une emote
        NeoForge.EVENT_BUS.addListener(RenderHandEvent.class, e -> { if (Emotes.ecranRecit()) e.setCanceled(true); });
        // à la première personne, le regard descend vers les mains pendant une emote (affichage seulement : la visée ne bouge pas)
        NeoForge.EVENT_BUS.addListener(ViewportEvent.ComputeCameraAngles.class, e -> e.setPitch(e.getPitch() + Emotes.regardBas((float) e.getPartialTick())));
        // PNJ cachés pour ce joueur (étape de quête faite) : ils n'entrent pas dans son monde
        NeoForge.EVENT_BUS.addListener(EntityJoinLevelEvent.class, e -> {
            if (e.getLevel().isClientSide() && Masques.cache(e.getEntity())) e.setCanceled(true);
        });
    }
}
