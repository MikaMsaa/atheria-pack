package fr.atheria.hud;

import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ChatScreen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.FormattedCharSequence;

import java.util.ArrayDeque;
import java.util.List;

/**
 * Nouvelle page du carnet : un bout de papier glisse à gauche de l'écran, le titre s'écrit à l'encre, souligné d'un trait
 * de crayon, puis la note s'écrit lettre par lettre. Remplace les lignes « [Carnet] » du chat.
 */
final class Notes {
    private Notes() {
    }

    private record Note(String titre, String compte, String texte) {
    }

    private static final ArrayDeque<Note> FILE = new ArrayDeque<>();
    private static Note courante;
    private static long debut, fin = -1, dernier;
    private static List<FormattedCharSequence> lignes = List.of();
    private static int total;
    private static final int LARGEUR = 150;
    // planche C3 : ton carnet de terrain, papier kraft et crayon
    private static final net.minecraft.network.chat.Style CRAYON = net.minecraft.network.chat.Style.EMPTY.withFont(AtheriaHud.rl("note_gochi"));
    private static final int MINE = 0x2A2016, MINE_CLAIRE = 0x4A3A26, KRAFT = 0xC8A77A;

    static void recevoir(String titre, String compte, String texte) {
        while (FILE.size() >= 6) FILE.poll();
        FILE.add(new Note(titre, compte == null ? "" : compte, texte == null ? "" : texte));
    }

    /** Note demandée par le joueur (/titres, /decouvertes, boutons de l'inventaire) : en tête de file, sans attendre son tour. */
    static void demande(String titre, String compte, String texte) {
        FILE.addFirst(new Note(titre, compte == null ? "" : compte, texte == null ? "" : texte));
        demandee = true;
        Rythme.montrerDemande();
    }

    private static boolean demandee;

    static void tout() {
        FILE.clear();
        courante = null;
    }

    private static float duree() {
        return 0.9f + total / 55f + 5f + total * 0.03f;
    }

    static void tick() {
        long t = Dessin.maintenant();
        long dt = dernier == 0 ? 0 : t - dernier;
        dernier = t;
        Minecraft mc = Minecraft.getInstance();
        if ((mc.screen != null && !(mc.screen instanceof ChatScreen)) || (courante != null && surLeChat())) {
            // un écran ouvert, ou le chat qui monte jusqu'à la note : elle attend, cachée
            debut += dt;
            if (fin > 0) fin += dt;
            return;
        }
        if (courante != null) {
            float age = (t - debut) / 1000f;
            float d = FILE.isEmpty() ? duree() : Math.min(duree(), 0.9f + total / 55f + 2.5f);
            if (fin < 0 && age > d) fin = t;
            if (fin > 0 && t - fin > 700) courante = null;
        }
        if (courante == null && !FILE.isEmpty() && (demandee || Rythme.libre())) {
            demandee = false;
            courante = FILE.poll();
            debut = t;
            fin = -1;
            lignes = mc.font.split(Component.literal(courante.texte()).withStyle(CRAYON), LARGEUR);
            total = courante.texte().length();
            mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.BOOK_PAGE_TURN, 1.15f, 0.7f));
            mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_CARTOGRAPHY_TABLE_TAKE_RESULT, 1.3f, 0.45f));
        }
    }

    /** Une note du carnet est à l'écran. */
    static boolean visible() {
        return courante != null;
    }

    /** Bas de la note du carnet à l'écran (ou haut de la colonne de gauche s'il n'y en a pas) : l'astuce se range dessous. */
    static float basGauche(int H) {
        float h = Disposition.hautGauche(H);
        return courante == null ? h : h + 30 + lignes.size() * 10 + 8;
    }

    /** La note (bout de papier à gauche) toucherait-elle les lignes du chat ? */
    static boolean surLeChat() {
        int H = Minecraft.getInstance().getWindow().getGuiScaledHeight();
        float[] c = Disposition.chat(H);
        float bas = Disposition.hautGauche(H) + 34 + lignes.size() * 10;
        return c[1] < bas && c[0] > 0;
    }

    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (courante == null || mc.player == null || mc.options.hideGui || surLeChat()) return;
        if (mc.screen != null && !(mc.screen instanceof ChatScreen)) return;
        try {
            dessinerNote(g, mc.font);
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] note du carnet : {}", e.toString());
            courante = null;
        }
    }

    private static void dessinerNote(GuiGraphics g, Font f) {
        long t = Dessin.maintenant();
        float age = (t - debut) / 1000f;
        float entree = Dessin.lisse(age / 0.4f);
        float sortie = fin > 0 ? 1f - Dessin.lisse((t - fin) / 700f) : 1f;
        float a = entree * sortie;
        if (a < 0.02f) return;
        int H = g.guiHeight();
        float w = LARGEUR + 22, h = 30 + lignes.size() * 10;
        float x0 = 6 - (1f - entree) * (w + 10) - (1f - sortie) * 20, y0 = Math.round(Disposition.hautGauche(H));

        // le bout de papier, un peu de travers, avec son ombre
        g.pose().pushPose();
        g.pose().translate(x0 + w / 2, y0 + h / 2, 0);
        g.pose().mulPose(com.mojang.math.Axis.ZP.rotationDegrees(-1.6f + (1f - entree) * -6f));
        g.pose().translate(-w / 2, -h / 2, 0);
        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        DA.rect(g, 2, 4, w, h, 0x000000, 0.35f * a);
        DA.rect(g, 0, 0, w, h, KRAFT, a);
        for (int i = 0; i < 26; i++) DA.rect(g, (i * 53.7f) % (w - 6), (i * 37.3f) % (h - 2), 3 + i % 5, 0.5f, 0x8A6A40, 0.28f * a);
        // bord haut arraché du carnet
        for (float x = 0; x < w; x += 3) DA.rect(g, x, -1.2f + ((x * 7) % 3) * 0.4f, 3, 1.2f, KRAFT, a);

        // titre à l'encre rouge et compteur au crayon
        float ecrit = Math.max(0f, age - 0.35f);
        int lettresTitre = Math.min(courante.titre().length(), (int) (ecrit * 40));
        String titre = courante.titre().substring(0, lettresTitre);
        g.drawString(f, Component.literal(titre).withStyle(Livre.GOCHI_TITRE.withColor(MINE)), 11, 6, Dessin.argb(0xFFFFFF, a), false);
        int lt = f.width(Component.literal(courante.titre()).withStyle(Livre.GOCHI_TITRE));
        if (!courante.compte().isEmpty() && lettresTitre == courante.titre().length())
            g.drawString(f, Component.literal(courante.compte()).withStyle(CRAYON.withColor(MINE_CLAIRE)), 11 + lt + 6, 8, Dessin.argb(0xFFFFFF, a * Dessin.lisse((ecrit - courante.titre().length() / 40f) / 0.3f)), false);
        // trait de crayon sous le titre
        float trait = Dessin.lisse((ecrit - courante.titre().length() / 40f) / 0.35f);
        if (trait > 0) g.fill(10, 20, Math.round(10 + (lt + 4) * trait), 21, Dessin.argb(MINE, 0.55f * a));

        // la note s'écrit lettre par lettre
        float depart = courante.titre().length() / 40f + 0.35f;
        int visibles = (int) Math.max(0, (ecrit - depart) * 55);
        int vus = 0;
        float y = 24;
        for (FormattedCharSequence l : lignes) {
            StringBuilder b = new StringBuilder();
            l.accept((i, st, cp) -> {
                b.appendCodePoint(cp);
                return true;
            });
            String s = b.toString();
            int n = Math.max(0, Math.min(s.length(), visibles - vus));
            if (n > 0) g.drawString(f, Component.literal(s.substring(0, n)).withStyle(CRAYON.withColor(MINE)), 11, Math.round(y), Dessin.argb(0xFFFFFF, a), false);
            vus += s.length() + 1;
            y += 10;
        }
        g.pose().popPose();
    }

    private static void blit(GuiGraphics g, float x, float y, float w, float h) {
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(w / 256f, h / 112f, 1f);
        g.blit(AtheriaHud.rl("textures/gui/papier.png"), 0, 0, 256, 112, 0f, 0f, 256, 112, 256, 112);
        g.pose().popPose();
    }
}
