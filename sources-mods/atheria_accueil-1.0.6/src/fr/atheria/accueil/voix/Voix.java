package fr.atheria.accueil.voix;

import de.maxhenkel.voicechat.api.ForgeVoicechatPlugin;
import de.maxhenkel.voicechat.api.VoicechatConnection;
import de.maxhenkel.voicechat.api.VoicechatPlugin;
import de.maxhenkel.voicechat.api.events.EventRegistration;
import de.maxhenkel.voicechat.api.events.MicrophonePacketEvent;

/**
 * Extension Simple Voice Chat : un joueur qui porte le tag « atheria_muet » ne peut plus parler
 * (ouverture du jour 1, pendant la vidéo de Mika). Chargée par Simple Voice Chat seulement s'il est présent.
 */
@ForgeVoicechatPlugin
public class Voix implements VoicechatPlugin {
    public static final String TAG_MUET = "atheria_muet";

    @Override
    public String getPluginId() {
        return "atheria_accueil";
    }

    @Override
    public void registerEvents(EventRegistration r) {
        r.registerEvent(MicrophonePacketEvent.class, e -> {
            VoicechatConnection c = e.getSenderConnection();
            if (c == null || c.getPlayer() == null) return;
            if (c.getPlayer().getPlayer() instanceof net.minecraft.server.level.ServerPlayer p && p.getTags().contains(TAG_MUET))
                e.cancel();
        });
    }
}
