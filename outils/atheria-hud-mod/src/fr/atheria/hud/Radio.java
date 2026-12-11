package fr.atheria.hud;

import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ChatScreen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.FormattedText;
import net.minecraft.sounds.SoundEvent;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * La radio à l'écran : les messages radio du serveur (contrebandiers, avis de recherche, Eniy, contrats, avant-postes,
 * balises...) arrivent à droite de l'écran avec un grésillement, s'écrivent lettre par lettre comme une transmission,
 * puis s'effacent. Un message à la fois, les suivants attendent leur tour.
 */
final class Radio {
    private Radio() {
    }

    private record Source(String nom, int couleur) {
    }

    private record Message(Source source, String accent, String texte) {
    }

    private static final int AMBRE = Dessin.AMBRE, ROUGE = Dessin.ROUGE, BLEU = 0x6CC4CC, OR = 0xF0C75E;

    private static Source source(String cle) {
        return switch (cle == null ? "" : cle) {
            case "contrebandiers" -> new Source("RADIO  ·  CONTREBANDIERS", AMBRE);
            case "primes" -> new Source("RADIO  ·  AVIS DE RECHERCHE", ROUGE);
            case "eniy" -> new Source("RADIO  ·  ENIY", AMBRE);
            case "contrats" -> new Source("RADIO  ·  CONTRATS", AMBRE);
            case "avantpostes" -> new Source("RADIO  ·  AVANT-POSTES", BLEU);
            case "balise" -> new Source("BALISE", BLEU);
            case "semaine" -> new Source("RADIO  ·  CETTE SEMAINE", AMBRE);
            case "honneur" -> new Source("RADIO  ·  TABLEAU D'HONNEUR", OR);
            case "paf" -> new Source("RADIO  ·  PAF", BLEU);
            default -> new Source("RADIO", AMBRE);
        };
    }

    private static final ArrayDeque<Message> FILE = new ArrayDeque<>();
    private static Message courant;
    private static long debut;
    private static List<FormattedText> lignes = List.of();
    private static int total;
    private static boolean finJouee;
    private static final Random HASARD = new Random();

    private static final float VITESSE = 42f; // lettres par seconde
    private static final int LARGEUR = 176; // largeur maximale du texte, en pixels d'interface

    static void recevoir(String cle, String accent, String texte) {
        if (texte == null || texte.isBlank()) return;
        while (FILE.size() >= 6) FILE.poll();
        FILE.add(new Message(source(cle), accent == null ? "" : accent, texte));
    }

    /** Message demandé par le joueur : passe en tête de file, sans attendre son tour (découverte progressive). */
    static void demande(String cle, String accent, String texte) {
        if (texte == null || texte.isBlank()) return;
        FILE.addFirst(new Message(source(cle), accent == null ? "" : accent, texte));
        demandee = true;
        Rythme.montrerDemande();
    }

    private static boolean demandee;

    static void tout() {
        sansPlace = false;
        FILE.clear();
        courant = null;
    }

    private static void son(String nom, float volume) {
        Minecraft.getInstance().getSoundManager().play(
                SimpleSoundInstance.forUI(SoundEvent.createVariableRangeEvent(AtheriaHud.rl(nom)), 1f, volume));
    }

    private static float duree(Message m) {
        return total / VITESSE + 4.5f + total * 0.045f;
    }

    private static long dernier;
    private static boolean sansPlace;

    static void tick() {
        long t = Dessin.maintenant();
        long dt = dernier == 0 ? 0 : t - dernier;
        dernier = t;
        Minecraft mc = Minecraft.getInstance();
        if ((mc.screen != null && !(mc.screen instanceof ChatScreen)) || (courant != null && (surLeChat() || sansPlace))) {
            // un écran (vidéo d'arrivée, inventaire...) cache la radio : la transmission attend qu'il se ferme
            debut += dt;
            fin += dt;
            return;
        }
        if (courant != null) {
            float age = (t - debut) / 1000f;
            float d = duree(courant);
            if (!FILE.isEmpty()) d = Math.min(d, Math.max(total / VITESSE + 2.5f, 3f)); // d'autres attendent : on abrège
            if (age > d && !finJouee) {
                finJouee = true;
                fin = t;
                son("radio_fin", 1f);
            }
            if (finJouee && t - fin > 800) courant = null;
        }
        if (courant == null && !FILE.isEmpty() && (demandee || Rythme.libre())) {
            demandee = false;
            montrer(FILE.poll(), t);
        }
    }

    /** Une transmission est à l'écran (découverte progressive : une information à la fois). */
    static boolean occupeEcran() {
        return courant != null;
    }

    /** La radio parle ou a des messages en attente : le ruban des quêtes suivies lui laisse la colonne. */
    static boolean occupee() {
        return courant != null || !FILE.isEmpty();
    }

    /** Bord gauche du poste quand il est à l'image (sinon très loin à droite) : la ligne d'action du centre s'arrête avant. */
    static float bordGauche(int L) {
        return courant == null ? Float.MAX_VALUE : Math.min(cadreGauche, L - 8 - LARGEUR - 62);
    }

    private static long fin;
    // dernier cadre dessiné (gauche, bas), pour ne jamais passer sur le chat
    private static float cadreGauche = Float.MAX_VALUE, cadreBas;

    /** Sur un écran étroit, le chat peut atteindre la colonne de droite : la radio attend qu'il s'efface. */
    static boolean surLeChat() {
        var w = Minecraft.getInstance().getWindow();
        int L = w.getGuiScaledWidth(), H = w.getGuiScaledHeight();
        float[] c = Disposition.chat(H);
        float gauche = Math.min(cadreGauche, L - 8 - LARGEUR - 62);
        float bas = Math.max(cadreBas, Disposition.hautDroite(H) + Alliance.hauteur() + 30 + lignes.size() * 10);
        return c[0] > gauche && c[1] < bas;
    }

    private static void montrer(Message m, long t) {
        courant = m;
        debut = t;
        finJouee = false;
        Font f = Minecraft.getInstance().font;
        String tout = m.accent().isEmpty() ? m.texte() : m.accent() + " " + m.texte();
        lignes = f.getSplitter().splitLines(Dessin.en(Dessin.TEXTE, tout), LARGEUR, Dessin.TEXTE);
        total = tout.length();
        son("radio_ouverture", 1f);
    }

    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (courant == null || mc.player == null || mc.options.hideGui || surLeChat()) return;
        if (mc.screen != null && !(mc.screen instanceof ChatScreen)) return;
        try {
            dessinerMessage(g, mc);
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] radio : {}", e.toString());
            courant = null;
        }
    }

    /** Écran LCD et encre par émetteur (B1 validée) : vert pour les voix de l'île, ambre pour les primes, bleu pour les balises. */
    private static int[] lcd(String nom) {
        if (nom.contains("RECHERCHE") || nom.contains("HONNEUR")) return new int[]{0xEBAA52, 0x2A1500, 0x502800};
        if (nom.contains("BALISE") || nom.contains("AVANT-POSTES")) return new int[]{0x94C7CD, 0x0C2326, 0x0A2832};
        return new int[]{0xB2CC90, 0x15230E, 0x14280A};
    }

    private static void dessinerMessage(GuiGraphics g, Minecraft mc) {
        long t = Dessin.maintenant();
        float age = (t - debut) / 1000f;
        float entree = Dessin.lisse(age / 0.35f);
        float sortie = finJouee ? 1f - Dessin.lisse((t - fin) / 800f) : 1f;
        float a = entree * sortie;
        if (a < 0.02f) return;
        int L = g.guiWidth(), H = g.guiHeight();
        Source s = courant.source();
        String nom = s.nom().replace("RADIO  ·  ", "");
        int[] c = lcd(s.nom());
        String recherche = nom.contains("RECHERCHE") ? joueurCite(courant.accent() + " " + courant.texte()) : null;
        boolean tete = recherche != null;
        // tout se dessine dans le repère de la planche (largeur 960), réduit à 80 %
        float DW = 440, lw = DW - 76 - 24 - (tete ? 64 : 0);
        // 1.1.1 : la radio ne descend jamais sur la barre d'objets ni sur la vie, la faim et la soif (vu sur un vrai client
        // en échelle 3 : elle mordait sur les dernières gouttes de soif). Sur les écrans étroits, elle est un peu réduite
        // pour tenir à droite de ces barres.
        float k = Math.min(L / 960f * 0.8f, (L / 2f - 91 - 14) / DW);
        String tout = courant.accent().isEmpty() ? courant.texte() : courant.accent() + " " + courant.texte();
        List<String> ln = DA.lignes(DA.LCD, tout, lw, 27 / 11.5f);
        float textH = Math.max(ln.size() * 27.5f, tete ? 56 : 0);
        float DH = 10 + 8 + 14 + 8 + 21 + 6 + textH + 10 + 10;
        float glisse = (1f - entree) * 14f + (1f - sortie) * 10f;
        float x0 = L - 8 - DW * k + glisse;
        float y0 = Math.round(Disposition.hautDroite(H) + 6 + 22 * k + (Alertes.rappelTempete() ? 22 : 0) + Alliance.hauteur());
        cadreGauche = x0 - 10;
        cadreBas = y0 + DH * k + 8;
        // la colonne de droite s'arrête au-dessus des touches de conduite et du bas de l'écran : sinon la radio attend
        sansPlace = y0 + (DH + 6) * k > Math.min(H - 4, Conduite.hautDroite - 4);
        if (sansPlace) return;
        g.pose().pushPose();
        g.pose().translate(x0, y0, 0);
        g.pose().scale(k, k, 1f);
        // antenne, boîtier
        DA.rect(g, DW - 34, -22, 4, 30, 0x8E9296, a);
        DA.rect(g, 0, 6, DW, DH, 0x000000, 0.3f * a);
        DA.rect(g, 0, 0, DW, DH, 0x1B1D1F, a);
        DA.rect(g, 0, DH - 4, DW, 4, 0x0E0F10, a);
        DA.rect(g, 0, 0, DW, 1, 0x34373A, a);
        // haut-parleur et bouton
        float gh = DH - 20 - 38;
        DA.rect(g, 10, 10, 46, gh, 0x262829, a);
        for (float yy = 14; yy < 10 + gh - 3; yy += 8) for (float xx = 14; xx < 54; xx += 8) DA.rect(g, xx, yy, 3, 3, 0x0B0C0C, a);
        rond(g, 33, DH - 10 - 15, 15, 0x26292B, a);
        rond(g, 33, DH - 10 - 15, 12, 0x3A3D40, a);
        // l'écran
        float lx = 66, ly = 10, lW = DW - 76, lH = DH - 20;
        boolean parle = age < total / VITESSE + 0.2f;
        float grain = age < 0.35f ? (HASARD.nextFloat() < 0.5f ? 0.55f : 1f) : 1f;
        DA.rect(g, lx, ly, lW, lH, c[0], a * grain);
        for (float yy = ly; yy < ly + lH; yy += 3) DA.rect(g, lx, yy, lW, 1, c[2], 0.06f * a);
        // bande de fréquences et aiguille
        float bx = lx + 12, bw = lW - 24, by = ly + 8;
        for (float xx = bx; xx < bx + bw; xx += 14) DA.rect(g, xx, by, 1, 14, c[1], 0.7f * a);
        DA.rect(g, bx, by + 13, bw, 1, c[1], 0.5f * a);
        float aig = 0.2f + 0.6f * ((nom.hashCode() & 0xFF) / 255f);
        DA.rect(g, bx + bw * aig, by - 2, 3, 18, 0xA3261A, a);
        // émetteur et barres du signal
        DA.t(g, DA.LCD, "▶ " + nom, bx, by + 22, c[1], a * grain, 21 / 11.5f, 0);
        for (int i = 0; i < 4; i++) {
            float h = 5 + 4 * i;
            boolean on = parle ? (0.5f + 0.5f * (float) Math.sin(age * (7 + i * 3.1) + i)) > 0.25f || i < 2 : i < 3;
            DA.rect(g, bx + bw - 22 + i * 6, by + 22 + 16 - h, 4, h, c[1], (on ? 1f : 0.25f) * a);
        }
        // la tête de la personne recherchée
        float tx = bx;
        float ty = by + 22 + 21 + 6;
        if (tete) {
            DA.rect(g, bx, ty, 52, 52, c[1], 0.15f * a);
            DA.tete(g, null, recherche, bx + 3, ty + 3, 46, a);
            tx += 64;
        }
        // le texte s'écrit lettre par lettre, comme une transmission
        int visibles = (int) Math.min(total, Math.max(0f, age - 0.25f) * VITESSE);
        int vus = 0;
        float y = ty;
        for (String ligne : ln) {
            int n = Math.max(0, Math.min(ligne.length(), visibles - vus));
            if (n > 0) DA.t(g, DA.LCD, ligne.substring(0, n), tx, y, c[1], a, 27 / 11.5f, 0);
            vus += ligne.length() + 1;
            y += 27.5f;
        }
        if (age < 0.3f) for (int i = 0; i < 6; i++) DA.rect(g, lx + HASARD.nextFloat() * lW * 0.7f, ly + HASARD.nextFloat() * lH, 8 + HASARD.nextInt(60), 1.5f, c[1], 0.3f * a);
        g.pose().popPose();
    }

    /** Le premier joueur connecté dont le pseudo apparaît dans le message (la personne recherchée). */
    private static String joueurCite(String texte) {
        var c = Minecraft.getInstance().getConnection();
        if (c == null) return null;
        String meilleur = null;
        int pos = Integer.MAX_VALUE;
        for (var p : c.getOnlinePlayers()) {
            String n = p.getProfile().getName();
            int i = texte.indexOf(n);
            if (i >= 0 && i < pos) { pos = i; meilleur = n; }
        }
        return meilleur;
    }

    private static void rond(GuiGraphics g, float cx, float cy, float r, int rgb, float a) {
        for (float k = -r; k < r; k += 1f) {
            float w = (float) Math.sqrt(Math.max(0, r * r - (k + 0.5f) * (k + 0.5f)));
            DA.rect(g, cx - w, cy + k, 2 * w, 1.05f, rgb, a);
        }
    }
}
