package fr.atheria.accueil.client;

import fr.atheria.accueil.AtheriaAccueil;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.DeathScreen;
import net.minecraft.client.gui.screens.DisconnectedScreen;
import net.minecraft.client.gui.screens.PauseScreen;
import net.minecraft.client.gui.screens.Screen;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.client.event.RenderGuiEvent;
import net.neoforged.neoforge.client.event.RenderGuiLayerEvent;
import net.neoforged.neoforge.client.event.ScreenEvent;
import net.neoforged.neoforge.client.event.ToastAddEvent;

/**
 * 1.0.8 (Mika 5/12 : « que le joueur ne voie pas le jeu avant la vidéo d'intro »). Tant que la carte de chargement
 * attend la vidéo, rien du jeu ne passe : les autres calques du HUD ne sont pas dessinés (santé du corps, titre de
 * région, barre d'objets se voyaient par-dessus la carte), la carte est redessinée après ce que d'autres mods
 * ajoutent en fin de rendu, les notifications sont écartées, et aucun écran de jeu (inventaire, quêtes, discussion)
 * ne s'ouvre. Le menu Échap, l'écran de mort, la déconnexion et le lecteur vidéo restent permis.
 */
@EventBusSubscriber(modid = AtheriaAccueil.MODID, value = Dist.CLIENT)
public final class Masque {
    private Masque() {}

    // --- après la vidéo (Mika 5/12 : « dès que la vidéo se termine, il ne doit pas voir le jeu avant le noir où il
    // ouvre les yeux ») : entre la fermeture de la vidéo et le zoom d'arrivée (Atheria Récit), puis entre la fin du
    // zoom et les paupières, le serveur met quelques ticks à répondre : on tient l'écran noir pendant ces trous.
    private static final int RIEN = 0, VIDEO = 1, AVANT_ZOOM = 2, ZOOM = 3, AVANT_REVEIL = 4;
    private static final long NOIR_MAX = 3000;
    private static boolean intro;
    private static int phase = RIEN;
    private static long noirDepuis;

    static void arrivee(boolean video) { intro = video; phase = RIEN; }

    /** Le réveil commence (paupières noires dès la première image) ou l'indice du jour 1 : le masque a fini. */
    static void reveil() { phase = RIEN; intro = false; }

    private static boolean zoom(Screen s) { return s != null && s.getClass().getName().contains("EcranCinematique"); }

    private static void suivre() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.level == null) { phase = RIEN; return; }
        Screen s = mc.screen;
        long now = net.minecraft.Util.getMillis();
        switch (phase) {
            case RIEN -> { if (intro && Chargement.estVideo(s)) phase = VIDEO; }
            case VIDEO -> {
                if (zoom(s)) phase = ZOOM;
                else if (!Chargement.estVideo(s)) { phase = AVANT_ZOOM; noirDepuis = now; }
            }
            case AVANT_ZOOM -> {
                if (zoom(s)) phase = ZOOM;
                else if (Chargement.estVideo(s)) phase = VIDEO;
                else if (now - noirDepuis > NOIR_MAX) reveil();
            }
            case ZOOM -> { if (!zoom(s)) { phase = AVANT_REVEIL; noirDepuis = now; } }
            case AVANT_REVEIL -> { if (now - noirDepuis > NOIR_MAX) reveil(); }
            default -> { }
        }
    }

    private static boolean noir() { return phase == AVANT_ZOOM || phase == AVANT_REVEIL; }

    @SubscribeEvent
    static void tick(net.neoforged.neoforge.client.event.ClientTickEvent.Post e) { suivre(); }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    static void debut(RenderGuiEvent.Pre e) {
        suivre();
        // Du réveil à la fin du plan vers le chien : rien du HUD, y compris ce que d'autres mods dessinent hors des
        // calques (icône de roulade à droite de la barre d'objets). On annule le rendu du HUD et on dessine les nôtres.
        if (Chargement.attenteVideo() || noir()) return;
        if (!ClientAccueil.reveilEnCours() && !Pov.cacheHud()) return;
        e.setCanceled(true);
        var g = e.getGuiGraphics();
        var dt = e.getPartialTick();
        ClientAccueil.paupieres(g, dt);
        Pov.bandes(g, dt);
        ClientAccueil.indice(g, dt);
        Chargement.sortie(g, dt);
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    static void calque(RenderGuiLayerEvent.Pre e) {
        if (!Chargement.attenteVideo() && !noir() && !ClientAccueil.reveilEnCours() && !Pov.cacheHud()) return;
        if (AtheriaAccueil.MODID.equals(e.getName().getNamespace())) return;
        e.setCanceled(true);
    }

    @SubscribeEvent(priority = EventPriority.LOWEST)
    static void fin(RenderGuiEvent.Post e) {
        if (Chargement.attenteVideo()) {
            Chargement.couvrir(e.getGuiGraphics());
            Minecraft.getInstance().getToasts().clear(); // une notification arrivée avant la carte (quête du tutoriel)
        }
        else if (noir()) {
            var g = e.getGuiGraphics();
            g.flush();
            g.pose().pushPose();
            g.pose().translate(0, 0, 5000);
            g.fill(0, 0, g.guiWidth(), g.guiHeight(), 0xFF000000);
            g.pose().popPose();
            g.flush();
        }
    }

    @SubscribeEvent
    static void notification(ToastAddEvent e) {
        if (Chargement.attenteVideo() || noir()) e.setCanceled(true);
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    static void ecran(ScreenEvent.Opening e) {
        Screen s0 = e.getNewScreen();
        // 1.0.9 (bêta du 5/12) : l'avis « Quand tu tombes » de First Aid s'ouvrait en plein écran pendant le plan du
        // chien. Il ne s'ouvre plus : la règle est dite par la bannière « Les blessures » au premier dégât.
        if (s0 != null && s0.getClass().getName().endsWith("KnockdownNoticeScreen")) { e.setCanceled(true); return; }
        boolean intro = Chargement.attenteVideo() || noir() || ClientAccueil.reveilEnCours() || Pov.cacheHud();
        if (!intro || Minecraft.getInstance().screen != null) return;
        Screen s = e.getNewScreen();
        if (s == null || Chargement.estVideo(s) || Chargement.ecranDeChargement(s)) return;
        if (s instanceof PauseScreen || s instanceof DeathScreen || s instanceof DisconnectedScreen) return;
        e.setCanceled(true);
    }
}
