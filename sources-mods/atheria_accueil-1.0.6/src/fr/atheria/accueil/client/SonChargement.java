package fr.atheria.accueil.client;

import fr.atheria.accueil.AtheriaAccueil;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.ConnectScreen;
import net.minecraft.client.gui.screens.ReceivingLevelScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.LevelLoadingScreen;
import net.minecraft.client.resources.sounds.AbstractTickableSoundInstance;
import net.minecraft.client.resources.sounds.SoundInstance;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundSource;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.client.event.ClientTickEvent;

/**
 * Musique des écrans de chargement (Mika, 3/12) : démarre avec l'écran de connexion ou de chargement du monde
 * (le fichier commence déjà par un fondu), s'efface en 3 s dès que le monde s'affiche ou qu'on revient au menu.
 * Catégorie Musique : suit le curseur « Musique » du joueur. Une seule lecture par chargement.
 */
@EventBusSubscriber(modid = AtheriaAccueil.MODID, value = Dist.CLIENT)
final class SonChargement extends AbstractTickableSoundInstance {
    private static final SoundEvent MUSIQUE = SoundEvent.createVariableRangeEvent(
            ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "chargement_musique"));
    private static SonChargement enCours;
    private boolean sortie;

    private SonChargement() {
        super(MUSIQUE, SoundSource.MUSIC, SoundInstance.createUnseededRandom());
        looping = false;
        delay = 0;
        relative = true;
        attenuation = Attenuation.NONE;
        volume = 1f;
    }

    static boolean ecranChargement(Screen s) {
        return s instanceof ConnectScreen || s instanceof ReceivingLevelScreen || s instanceof LevelLoadingScreen;
    }

    @Override
    public void tick() {
        if (sortie) {
            volume -= 1f / 60f; // 3 s
            if (volume <= 0) stop();
        }
    }

    @Override
    public boolean canStartSilent() { return true; }

    private static boolean jouee; // une seule lecture par chargement

    @SubscribeEvent
    static void tick(ClientTickEvent.Post e) {
        Minecraft mc = Minecraft.getInstance();
        // Mika 4/12 : la musique s'efface (3 s) dès que le monde du serveur est là : elle annonce l'arrivée, au lieu de
        // continuer pendant le maintien de la carte. Pas de musique pour un respawn ou un changement de dimension.
        if (ecranChargement(mc.screen) && !Chargement.respawn()) {
            if (!jouee) {
                jouee = true;
                if (mc.getSoundManager().getSoundEvent(MUSIQUE.getLocation()) == null) return; // pack de ressources qui retire le son
                mc.getMusicManager().stopPlaying();
                enCours = new SonChargement();
                mc.getSoundManager().play(enCours);
                fr.atheria.accueil.AtheriaAccueil.LOG.info("[Atheria accueil] musique de chargement lancée");
            }
        } else {
            jouee = false;
            // le monde est là (ou on est revenu au menu) : fondu de sortie
            if (enCours != null && !enCours.sortie) enCours.sortie = true;
        }
        if (enCours != null && enCours.isStopped()) enCours = null;
    }
}
