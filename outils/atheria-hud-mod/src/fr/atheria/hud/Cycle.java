package fr.atheria.hud;

import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ChatScreen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.sounds.SoundEvents;

/**
 * Titres de l'aube et du crépuscule (Mika 24/11) : au lever du jour, « JOUR N » avec un soleil qui monte sur l'horizon ;
 * à la tombée de la nuit, « LA NUIT TOMBE » avec le soleil qui s'enfonce. Calculé côté client depuis l'heure du monde,
 * sans rien demander au serveur. Prend la colonne du centre comme les bannières (un seul affichage à la fois).
 */
final class Cycle {
    private Cycle() {
    }

    private static long dernierTemps = Long.MIN_VALUE;
    private static boolean aube;
    private static long jour;
    private static long debut = -1, dernier;
    private static boolean enAttente;
    private static final float DUREE = 4.6f;

    static boolean actif() {
        return debut >= 0 && !enAttente;
    }

    static void tout() {
        debut = -1;
        enAttente = false;
    }

    /** Démonstration : montre le titre tout de suite. */
    static void montrer(boolean leve, long n) {
        aube = leve;
        jour = n;
        debut = Dessin.maintenant();
        enAttente = true;
    }

    static void tick() {
        Minecraft mc = Minecraft.getInstance();
        long t = Dessin.maintenant();
        long dt = dernier == 0 ? 0 : t - dernier;
        dernier = t;
        if (mc.level == null) {
            dernierTemps = Long.MIN_VALUE;
            return;
        }
        long now = mc.level.getDayTime();
        long avant = dernierTemps;
        dernierTemps = now;
        // un saut (connexion, /time) ne déclenche rien : seul le temps qui passe normalement compte
        if (avant != Long.MIN_VALUE && now > avant && now - avant < 100) {
            if (Math.floorDiv(now, 24000L) > Math.floorDiv(avant, 24000L)) montrer(true, Math.floorDiv(now, 24000L) + 1);
            else if (avant % 24000 < 12000 && now % 24000 >= 12000) montrer(false, Math.floorDiv(now, 24000L) + 1);
        }
        if (debut < 0) return;
        // en attente tant qu'un écran, une alerte, une bannière ou un titre d'entrée occupe le centre
        boolean occupe = mc.screen != null && !(mc.screen instanceof ChatScreen) || Disposition.alerteAuCentre() || Bannieres.auCentre() || Titres.actif();
        if (enAttente) {
            if (occupe) {
                debut = t;
                return;
            }
            enAttente = false;
            mc.getSoundManager().play(SimpleSoundInstance.forUI(aube ? SoundEvents.AMETHYST_BLOCK_CHIME : SoundEvents.BELL_RESONATE, aube ? 0.6f : 0.4f, aube ? 0.9f : 0.5f));
            return;
        }
        if (occupe) debut += dt;
        if ((t - debut) / 1000f > DUREE + 1.2f) debut = -1;
    }

    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (!actif() || mc.player == null || mc.options.hideGui) return;
        if (mc.screen != null && !(mc.screen instanceof ChatScreen)) return;
        if (Disposition.alerteAuCentre() || Bannieres.auCentre() || Titres.actif()) return;
        try {
            int L = g.guiWidth();
            float k = k(L), haut = Disposition.hautCentre() + 6;
            Disposition.debutCentre(g, haut, 196 * k);
            g.pose().pushPose();
            g.pose().translate(L / 2f, haut, 0);
            g.pose().scale(k, k, 1f);
            titre(g);
            g.pose().popPose();
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] titre du jour : {}", e.toString());
            debut = -1;
        } finally {
            Disposition.finCentre(g);
        }
    }

    private static float k(int L) {
        return Math.min(1f, L / 960f * 0.7f);
    }

    private static float px(float css) {
        return css / 11.5f;
    }

    // ------------------------------------------------------------------ planche C6 : les jours gravés
    /** Un groupe de cinq : quatre bâtons et la barre en travers (tracés de la planche). */
    private static final float[][] BATONS = {{10, 8, 14, 82}, {28, 8, 30, 82}, {46, 6, 48, 82}, {64, 8, 64, 82}, {0, 60, 76, 28}};

    /** En unités de planche, origine au milieu du haut. */
    private static void titre(GuiGraphics g) {
        float age = (Dessin.maintenant() - debut) / 1000f;
        float sortie = 1f - Dessin.lisse((age - DUREE) / 1.1f);
        if (sortie <= 0.01f) return;
        float entree = Dessin.lisse(age / 0.5f);
        int encre = aube ? 0x3A332B : 0xD9D4C7, titreC = aube ? 0x2C2721 : 0xE6E1D3, sousC = aube ? 0x3A332B : 0xE39A8E;

        // le jour (clair) ou la nuit (sombre) derrière, très doux
        float va = 0.38f * entree * sortie;
        if (aube) Dessin.texture(g, Menus.PANNEAU, -230, -16, 460, 222, 0.79f, 0.73f, 0.64f, va * 1.75f);
        else Dessin.texture(g, Menus.PANNEAU, -230, -16, 460, 222, 0.11f, 0.12f, 0.17f, va * 1.2f);

        // les bâtons : les jours passés d'un coup, puis le dernier gravé lentement
        int n = (int) Math.max(1, Math.min(jour, 60));
        int groupes = (n + 4) / 5;
        float largeur = groupes * 94 - 18 - (n % 5 == 0 ? 0 : (5 - n % 5) * 18 + 12);
        float e = Math.min(1f, 380f / Math.max(1, largeur));
        g.pose().pushPose();
        g.pose().translate(-largeur * e / 2f, 0, 0);
        g.pose().scale(e, e, 1f);
        for (int i = 0; i < n; i++) {
            float[] b = BATONS[i % 5];
            float ox = (i / 5) * 94;
            boolean dernier = i == n - 1;
            float p = dernier ? Dessin.lisse((age - 0.7f) / 0.45f) : Dessin.lisse((age - 0.15f - i * 0.012f) / 0.25f);
            if (p <= 0.01f) continue;
            int c = dernier && !aube ? 0xC8402F : encre;
            float a = (dernier && !aube ? 1f : 0.85f) * sortie;
            DA.trait(g, ox + b[0], b[1], ox + b[0] + (b[2] - b[0]) * p, b[1] + (b[3] - b[1]) * p, 5, c, a);
        }
        g.pose().popPose();

        // le titre, puis la ligne en dessous
        float a1 = Dessin.lisse((age - 0.5f) / 0.6f) * sortie;
        String titre = aube ? "Jour " + jour : "La nuit tombe";
        DA.t(g, DA.GRAVE, titre, 0, 90 + 14 + (1f - a1) * 4, titreC, a1, px(54), 0.5f);
        float a2 = Dessin.lisse((age - 1.0f) / 0.6f) * sortie;
        String sous = aube ? "L'aube se lève" : "Les infectés sortent";
        DA.t(g, DA.NARROW_GRAS, Dessin.espace(sous.toUpperCase(java.util.Locale.ROOT)).replace("   ", "  "), 0, 90 + 14 + 58 + 12, sousC, a2, px(16), 0.5f);
    }

    private static void disque(GuiGraphics g, float cx, float cy, float r, int rgb, float a) {
        if (a <= 0.01f) return;
        int c = Dessin.argb(rgb, a);
        for (int dy = (int) -Math.ceil(r); dy <= Math.ceil(r); dy++) {
            float h = r * r - dy * dy;
            if (h < 0) continue;
            float dx = (float) Math.sqrt(h);
            g.fill(Math.round(cx - dx), Math.round(cy + dy), Math.round(cx + dx), Math.round(cy + dy + 1), c);
        }
    }
}
