package fr.atheria.hud;

import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ChatScreen;
import net.minecraft.world.item.ItemStack;

/**
 * Jauge de l'air contaminé (Mika 24/11), à gauche de la barre d'objets, près de la vie : la réserve du filtre du masque
 * quand il y en a un, sinon le souffle qu'il reste avant que l'air n'empoisonne. Le serveur (atheria_air.js) l'envoie
 * toutes les deux secondes dans la zone contaminée ; elle s'efface quand on en sort.
 */
final class Air {
    private Air() {
    }

    private static float filtre = -1, souffle = 1, cible = 1, affiche = 1;
    private static boolean masque;
    private static long dernier = -1, apparition;

    /** f : réserve du filtre (0 à 1, -1 sans filtre) ; e : souffle restant (0 à 1) ; m : masque porté. */
    static void recevoir(float f, float e, boolean m) {
        long t = Dessin.maintenant();
        if (dernier < 0 || t - dernier > 6000) {
            apparition = t;
            affiche = f >= 0 ? f : e;
        }
        filtre = f;
        souffle = e;
        masque = m;
        cible = f >= 0 ? f : e;
        dernier = t;
    }

    static void fin() {
        if (dernier > 0) dernier = Math.min(dernier, Dessin.maintenant() - 4000);
    }

    static void tout() {
        dernier = -1;
    }

    private static ItemStack icone;
    static final float LARGEUR = 76;

    static boolean visible() {
        return dernier >= 0 && Dessin.maintenant() - dernier < 5500;
    }

    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (dernier < 0 || mc.player == null || mc.options.hideGui) return;
        if (mc.screen != null) return; // chat ouvert : sa ligne de saisie passe en bas de l'écran
        long t = Dessin.maintenant();
        float depuis = (t - dernier) / 1000f;
        if (depuis > 5.5f) {
            dernier = -1;
            return;
        }
        float a = Dessin.lisse((t - apparition) / 400f) * (1f - Dessin.lisse((depuis - 4.5f) / 1f));
        if (a < 0.02f) return;
        try {
            jauge(g, t, a);
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] jauge d'air : {}", e.toString());
            dernier = -1;
        }
    }

    /**
     * Version minimaliste (Mika 1/12), sans fond, à gauche de la barre d'objets : un petit masque (barré sans masque), le
     * pourcentage, et dix fins segments dont la couleur passe du vert à l'orange puis au rouge.
     */
    private static void jauge(GuiGraphics g, long t, float a) {
        int L = g.guiWidth(), H = g.guiHeight();
        affiche += (cible - affiche) * 0.08f;
        boolean avecFiltre = filtre >= 0;
        boolean poison = !avecFiltre && souffle <= 0.001f;
        int c = affiche > 0.35f ? 0x7FE08F : affiche > 0.15f ? 0xFFB347 : 0xFF5A47;
        boolean clignote = affiche <= 0.15f && ((t / 250) % 2 == 0);
        float W = LARGEUR, Hd = 22;
        // contre la barre d'objets (ou le tableau de bord MTS), au ras du bas : sous le chat, à côté des touches de conduite
        int mts = Disposition.mtsLargeur(L);
        float droite = mts > 0 ? (L - mts) / 2f - 6 : L / 2f - 91 - 30;
        float x = droite - W, y = H - 3 - Hd;
        if (x < 36) return;
        String lib = avecFiltre ? "FILTRE" : poison ? "AIR TOXIQUE" : "SOUFFLE";
        Dessin.ecrit(g, Dessin.TEXTE, lib, x + 13, y, 0xE9E6DE, 0.85f * a, 0.62f, false);
        // le masque : visière et cartouche ; barré en rouge sans masque
        float mx = x, my = y + 8;
        DA.rect(g, mx + 0.5f, my + 0.5f, 10, 6, 0x000000, 0.45f * a);
        DA.rect(g, mx, my, 10, 6, 0xE9E6DE, a);
        DA.rect(g, mx + 1.5f, my + 1, 3, 2.5f, 0x2A2D30, a);
        DA.rect(g, mx + 5.5f, my + 1, 3, 2.5f, 0x2A2D30, a);
        DA.rect(g, mx + 3, my + 6, 4, 4, 0xE9E6DE, a);
        if (!masque) for (int i = 0; i < 12; i++) DA.rect(g, mx - 1 + i, my - 1 + i, 1.5f, 1.5f, 0xFF5A47, a);
        String val = Math.round(Math.max(0, affiche) * 100) + "%";
        Dessin.ecrit(g, Dessin.TEXTE, val, x + 13, y + 7, clignote ? 0xFF5A47 : 0xF2EEE4, a, 1.15f, false);
        float sx = x + 13 + Dessin.largeur(Dessin.TEXTE, "100%") * 1.15f + 4;
        for (int i = 0; i < 10; i++) {
            boolean plein = affiche * 10 > i + 0.25f;
            DA.rect(g, sx + i * 3 + 0.5f, y + 9.5f, 2, 7, 0x000000, 0.4f * a);
            DA.rect(g, sx + i * 3, y + 9, 2, 7, plein ? c : 0xE9E6DE, plein ? a : 0.22f * a);
        }
    }
}
