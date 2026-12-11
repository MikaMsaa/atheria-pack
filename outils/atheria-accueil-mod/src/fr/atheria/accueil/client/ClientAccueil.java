package fr.atheria.accueil.client;

import fr.atheria.accueil.AtheriaAccueil;
import fr.atheria.accueil.CarteData;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.client.renderer.entity.WolfRenderer;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.client.event.EntityRenderersEvent;
import net.neoforged.neoforge.client.event.RegisterGuiLayersEvent;

/** Partie client : rendu du chien, réveil (paupières), photo d'identité et carte. Jamais chargée sur le serveur. */
@EventBusSubscriber(modid = AtheriaAccueil.MODID, value = Dist.CLIENT)
public final class ClientAccueil {
    private static long reveilDebut = -1;
    private static float reveilDuree;

    private ClientAccueil() {}

    @SuppressWarnings({"unchecked", "rawtypes"})
    @SubscribeEvent
    static void rendus(EntityRenderersEvent.RegisterRenderers e) {
        e.registerEntityRenderer(AtheriaAccueil.CHIEN.get(), ctx -> (EntityRenderer) new WolfRenderer(ctx));
    }

    @SubscribeEvent
    static void calques(RegisterGuiLayersEvent e) {
        e.registerAboveAll(ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "reveil"), ClientAccueil::paupieres);
        e.registerAboveAll(ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "pov_bandes"), Pov::bandes);
        e.registerAboveAll(ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "indice_chien"), ClientAccueil::indice);
        e.registerAboveAll(ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "chargement_sortie"), Chargement::sortie);
    }

    public static void reveil(int ticks) {
        Masque.reveil();
        if (ticks < 0) { // jour 1 : déjà réveillé, pas de paupières, l'indice arrive quand la porte s'ouvre
            reveilDebut = -1;
            indiceDebut = System.nanoTime() + (long) (-ticks / 20f * 1e9f);
            return;
        }
        reveilDebut = System.nanoTime();
        reveilDuree = ticks / 20f;
        Pov.reveil(reveilDuree);
        // l'indice du chien arrive une fois les yeux grands ouverts (fin du voile)
        indiceDebut = reveilDebut + (long) (reveilDuree * 1e9f) + 400_000_000L;
    }

    /** Paupières fermées ou en train de s'ouvrir : le HUD des autres mods ne doit pas passer par-dessus le noir. */
    static boolean reveilEnCours() {
        return reveilDebut >= 0 && (System.nanoTime() - reveilDebut) / 1e9f / reveilDuree * 5.5f < 4.3f;
    }

    private static long indiceDebut = -1;
    private static final float INDICE_DUREE = 6.5f;

    /**
     * Indice du réveil (« Un chien t'attend devant la porte. Suis-le. ») : une seule ligne, en grand, au centre bas
     * de l'écran, sur un bandeau sombre en dégradé, avec fondu d'entrée et de sortie. Rien d'autre ne s'affiche
     * à cet endroit pendant le réveil (barre d'action au-dessus de la barre d'objets, bannières en haut).
     */
    static void indice(GuiGraphics g, DeltaTracker dt) {
        if (indiceDebut < 0) return;
        float t = (System.nanoTime() - indiceDebut) / 1e9f;
        if (t < 0) return;
        if (t > INDICE_DUREE) { indiceDebut = -1; return; }
        Minecraft mc = Minecraft.getInstance();
        if (mc.options.hideGui || mc.screen != null) return;
        float a = Math.min(lisse(t / 0.6f), 1 - lisse((t - (INDICE_DUREE - 0.9f)) / 0.9f));
        if (a <= 0.01f) return;
        var f = mc.font;
        var texte = net.minecraft.network.chat.Component.translatable("atheria_accueil.chien.reveil")
                .withStyle(net.minecraft.network.chat.Style.EMPTY.withFont(BoutonMenu.POLICE));
        int w = g.guiWidth(), h = g.guiHeight();
        float echelle = w >= 400 ? 1.6f : 1.25f;
        float tw = f.width(texte) * echelle, th = f.lineHeight * echelle;
        float y = h * 0.64f;
        // bandeau : noir à 55 %, bords en dégradé sur 40 px
        int bx = (int) (w / 2f - tw / 2f - 28), bw = (int) (tw + 56), by = (int) (y - th * 0.55f), bh = (int) (th * 2.1f);
        int fondA = (int) (a * 0.55f * 255);
        int bord = 40;
        g.fill(bx, by, bx + bw, by + bh, fondA << 24);
        for (int k = 0; k < bord; k += 2) {
            int ak = (int) (fondA * (1 - (k + 1) / (float) bord));
            g.fill(bx - k - 2, by, bx - k, by + bh, ak << 24);
            g.fill(bx + bw + k, by, bx + bw + k + 2, by + bh, ak << 24);
        }
        int alpha = Math.max(4, (int) (a * 255));
        int couleur = (alpha << 24) | 0xF2E6CF; // blanc cassé chaud, comme le menu
        g.pose().pushPose();
        g.pose().translate(w / 2f - tw / 2f, y, 0);
        g.pose().scale(echelle, echelle, 1);
        g.drawString(f, texte, 1, 1, (alpha << 24) | 0x000000, false);
        g.drawString(f, texte, 0, 0, couleur, false);
        g.pose().popPose();
    }

    public static void photo(CarteData carte) {
        Minecraft.getInstance().setScreen(new PhotoEcran(carte));
    }

    public static void ouvrirCarte(CarteData carte, boolean remise) {
        Minecraft.getInstance().setScreen(new CarteEcran(carte, remise));
    }

    /**
     * Noir complet (dans la continuité du fondu du zoom), puis les yeux s'ouvrent une seule fois, lentement.
     * Les secondes sont proportionnelles à la durée envoyée par le serveur (5,5 s par défaut).
     */
    static void paupieres(GuiGraphics g, DeltaTracker dt) {
        if (reveilDebut < 0) return;
        float t = (System.nanoTime() - reveilDebut) / 1e9f / reveilDuree * 5.5f;
        if (t > 5.5f) { reveilDebut = -1; return; }
        int w = g.guiWidth(), h = g.guiHeight();
        float ouverture; // 0 fermé, 1 grand ouvert
        // Mika 3/12 : plus de battement (on voyait, puis les yeux se refermaient) : noir dès la 1re image
        // (on enchaîne sur le fondu au noir du zoom d'arrivée), on entend gratter à la porte, puis une seule ouverture lente
        if (t < 2.0f) ouverture = 0;
        else if (t < 4.3f) ouverture = lisse((t - 2.0f) / 2.3f);
        else ouverture = 1;
        float cx = w / 2f, cy = h / 2f;
        float ry = Mth.lerp(ouverture, 0, h * 0.95f), rx = Mth.lerp(ouverture, w * 0.55f, w * 1.1f);
        int noir = 0xFF000000;
        for (int y = 0; y < h; y += 2) {
            float dy = (y + 1 - cy) / Math.max(ry, 0.01f);
            if (Math.abs(dy) >= 1) { g.fill(0, y, w, y + 2, noir); continue; }
            int hw = (int) (rx * Math.sqrt(1 - dy * dy));
            g.fill(0, y, (int) cx - hw, y + 2, noir);
            g.fill((int) cx + hw, y, w, y + 2, noir);
            // bord flou de la paupière
            for (int k = 1; k <= 4; k++) {
                int a = 0xC0 - k * 0x28;
                int c = a << 24;
                g.fill((int) cx - hw + (k - 1) * 3, y, (int) cx - hw + k * 3, y + 2, c);
                g.fill((int) cx + hw - k * 3, y, (int) cx + hw - (k - 1) * 3, y + 2, c);
            }
        }
        // voile sombre qui se dissipe
        float voile = t < 4.3f ? 0.55f * (1 - ouverture) + 0.25f : 0.25f * (1 - (t - 4.3f) / 1.2f);
        if (voile > 0) g.fill(0, 0, w, h, ((int) (Mth.clamp(voile, 0, 1) * 255) << 24));
    }

    /**
     * Rendu « photo d'identité » : tête nue et mains vides le temps d'un dessin, puis tout est remis.
     * On passe par l'inventaire directement pour ne déclencher ni son d'équipement ni événement.
     */
    static void sansObjets(net.minecraft.world.entity.player.Player p, Runnable dessin) {
        var inv = p.getInventory();
        int sel = inv.selected;
        var main = inv.items.get(sel);
        var gauche = inv.offhand.get(0);
        var tete = inv.armor.get(3);
        inv.items.set(sel, net.minecraft.world.item.ItemStack.EMPTY);
        inv.offhand.set(0, net.minecraft.world.item.ItemStack.EMPTY);
        inv.armor.set(3, net.minecraft.world.item.ItemStack.EMPTY);
        try {
            dessin.run();
        } finally {
            inv.items.set(sel, main);
            inv.offhand.set(0, gauche);
            inv.armor.set(3, tete);
        }
    }

    static float lisse(float x) {
        x = Mth.clamp(x, 0, 1);
        return x * x * (3 - 2 * x);
    }
}
