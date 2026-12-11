package fr.atheria.hud;

import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ChatScreen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.FormattedCharSequence;
import net.minecraft.world.item.ItemStack;

import java.util.ArrayDeque;
import java.util.List;

/**
 * Étape 5 (Mika 24/11) : bannières de quête et d'événement en haut de l'écran, et petites icônes d'action au-dessus de
 * la barre d'objets. Remplacent les lignes du chat (quête validée, sirène de Longoni, point d'écoute...) et les textes
 * gris de la barre d'action (réservoir, filtre, progression d'un contrat...).
 */
final class Bannieres {
    private Bannieres() {
    }

    // ------------------------------------------------------------------ bannières
    private record Banniere(String genre, String surtitre, String titre, String texte) {
    }

    private static final ArrayDeque<Banniere> FILE = new ArrayDeque<>();
    private static Banniere courante;
    private static long debut, dernier;
    private static List<FormattedCharSequence> lignes = List.of();
    private static final int LARGEUR = 300;

    static void banniere(String genre, String surtitre, String titre, String texte) {
        // 1.1.11 : les [[touche]] des textes deviennent la touche réglée chez ce joueur (TouchesJoueur)
        titre = TouchesJoueur.texte(titre); texte = TouchesJoueur.texte(texte);
        Banniere b = new Banniere(genre == null ? "info" : genre, surtitre == null ? "" : surtitre, titre == null ? "" : titre, texte == null ? "" : texte);
        // La même bannière répétée (un joueur qui insiste devant une zone fermée en reçoit une toutes les 3 s) : on
        // prolonge celle qui est à l'image au lieu de les empiler. Sinon la file se remplit et tout le reste arrive
        // avec 40 s de retard (vu au test du 2/12 : « ACCÈS FERMÉ » encore affiché à Longoni, prime annoncée 20 s tard).
        if (b.equals(courante)) {
            long t = Dessin.maintenant();
            if (t - debut > 1000) debut = t - 1000;
            return;
        }
        if (FILE.contains(b)) return;
        while (FILE.size() >= 5) FILE.poll();
        FILE.add(b);
    }

    private static int couleur(String genre) {
        return switch (genre) {
            case "quete" -> 0xF0C75E;
            case "evenement", "danger" -> Dessin.ROUGE;
            case "fin" -> 0x9CC8D8;
            case "competence" -> 0x8ED4B0;
            case "signal" -> 0xB8504A;
            default -> Dessin.AMBRE;
        };
    }

    private static float duree(Banniere b) {
        // une astuce se lit en marchant : un peu plus de temps (environ 16 lettres par seconde)
        if ("carte".equals(forme(b.genre()))) return 3.5f + (b.titre().length() + b.texte().length()) * 0.062f;
        return 3.2f + b.texte().length() * 0.045f;
    }

    /** Une bannière est à l'écran (la colonne du centre est prise). */
    static boolean visible() {
        return courante != null;
    }

    /** Une bannière occupe la colonne du centre (l'astuce, elle, est à gauche). */
    static boolean auCentre() {
        return courante != null && !"carte".equals(forme(courante.genre()));
    }

    static void tout() {
        FILE.clear();
        courante = null;
        action = null;
    }

    static void tick() {
        long t = Dessin.maintenant();
        long dt = dernier == 0 ? 0 : t - dernier;
        dernier = t;
        Minecraft mc = Minecraft.getInstance();
        if (mc.screen != null && !(mc.screen instanceof ChatScreen) || Disposition.alerteAuCentre() || carteSurLeChat()) {
            debut += dt; // un écran ouvert, ou une alerte au centre : la bannière attend
            return;
        }
        if (courante != null && (t - debut) / 1000f > duree(courante) + 0.9f) courante = null;
        // un danger ou un événement passe tout de suite ; le reste attend son tour pendant la découverte progressive
        if (courante == null && !FILE.isEmpty() && !Titres.actif() && !Cycle.actif() && (urgente(FILE.peek()) || Rythme.libre())) {
            courante = FILE.poll();
            debut = t;
            lignes = mc.font.split(Dessin.en(Dessin.TEXTE, courante.texte()), LARGEUR);
            switch (courante.genre()) {
                case "quete" -> son(SoundEvents.UI_TOAST_CHALLENGE_COMPLETE, 0.45f, 1f);
                case "competence" -> son(SoundEvents.PLAYER_LEVELUP, 0.5f, 0.8f);
                case "evenement", "danger" -> {
                    son(SoundEvents.BELL_BLOCK, 0.8f, 0.5f);
                    son(SoundEvents.BELL_RESONATE, 0.6f, 0.7f);
                }
                case "signal" -> son(SoundEvent.createVariableRangeEvent(AtheriaHud.rl("radio_ouverture")), 1f, 0.8f);
                case "astuce", "info" -> son(SoundEvents.BOOK_PAGE_TURN, 0.5f, 1.25f); // discret : une page qu'on tourne
                default -> son(SoundEvents.UI_TOAST_IN, 0.8f, 1f);
            }
        }
    }

    private static boolean urgente(Banniere b) {
        return "danger".equals(b.genre()) || "evenement".equals(b.genre()) || "signal".equals(b.genre());
    }

    private static void son(SoundEvent s, float volume, float hauteur) {
        Minecraft.getInstance().getSoundManager().play(SimpleSoundInstance.forUI(s, hauteur, volume));
    }

    private static void son(net.minecraft.core.Holder<SoundEvent> s, float volume, float hauteur) {
        son(s.value(), volume, hauteur);
    }

    // ------------------------------------------------------------------ planche B5 / C1 (DA validée par Mika 30/11)
    private static final net.minecraft.resources.ResourceLocation RUBAN_DANGER = AtheriaHud.rl("textures/gui/ruban_danger.png");
    private static final int JAUNE = 0xF2C200, NOIR_RUBAN = 0x151515, ROUGE_RUBAN = 0xD8402F, BLANC_RUBAN = 0xF4F1EA;
    private static final int OSCILLO = 0x0E1A12, OSCILLO_BORD = 0x24402C, VERT = 0x7CF29A, VERT_CLAIR = 0xC9F7D4;
    private static final int PAGE = 0xF3EEDF, BILLE = 0x22337A, TAMPON = 0xB2241C;

    /**
     * Forme de la bannière : ruban jaune et noir (événement), rubalise rouge et blanche (danger), oscilloscope (signal),
     * page de cahier (quête), ou carte sombre et sobre (astuce, information : Mika 3/12, le ruban jaune et noir était
     * « trop voyant, illisible, ne donne pas envie de lire »).
     */
    private static String forme(String genre) {
        return switch (genre) {
            case "danger" -> "rubalise";
            case "signal" -> "oscillo";
            case "quete", "competence", "fin" -> "page";
            case "astuce", "info" -> "carte";
            default -> "ruban";
        };
    }

    private static float px(float css) {
        return css / 11.5f;
    }

    /** Échelle planche -> pixels du jeu, et largeur utile (en unités de planche) entre la mini-carte et les effets. */
    private static float k(int L) {
        return Math.min(1.25f, L / 960f);
    }

    private static float largeurUtile(int L, float k) {
        return Math.min(700, (L - 2 * Math.max(L * 0.16f, 120)) / k);
    }

    /** Le surtitre n'est repris sur le ruban que s'il dit quelque chose (« Événement » seul n'apporte rien). */
    private static String libelle(Banniere b) {
        String s = b.surtitre().trim(), t = b.titre().trim();
        boolean vague = s.isEmpty() || s.equalsIgnoreCase("Événement") || s.equalsIgnoreCase("Evenement") || s.equalsIgnoreCase("Info") || s.equalsIgnoreCase("Alerte");
        if (t.isEmpty()) return s;
        return vague ? t : s + " · " + t;
    }

    private static float hauteurUnites(Banniere b, float W) {
        return switch (forme(b.genre())) {
            case "oscillo" -> {
                java.util.List<String> l = DA.lignes(DA.LCD, b.texte(), Math.min(580, W) - 36 - 136, px(22));
                yield 28 + 22 + Math.max(50, l.size() * 22 + 24) + 8;
            }
            case "page" -> {
                java.util.List<String> l = DA.lignes(DA.STYLO, b.texte(), Math.min(440, W) - 52 - 24, px(24));
                yield 20 + 18 + (b.titre().isEmpty() ? 0 : 46 * titrePage(Math.min(440, W)).size()) + l.size() * 31 + 22 + 10;
            }
            default -> {
                java.util.List<String> l = DA.lignes(DA.ARCHIVO, b.texte(), Math.min(620, W - 40), px(16));
                yield 58 + 8 + 6 + l.size() * 23 + 6;
            }
        };
    }

    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.options.hideGui) return;
        if (mc.screen != null && !(mc.screen instanceof ChatScreen)) return;
        try {
            if (courante != null && "carte".equals(forme(courante.genre()))) {
                if (!carteSurLeChat()) {
                    long t = Dessin.maintenant();
                    float age = (t - debut) / 1000f;
                    carte(g, age, Dessin.lisse((age - duree(courante)) / 0.9f));
                }
            } else if (courante != null && !Disposition.alerteAuCentre()) {
                int L = g.guiWidth();
                float k = k(L), W = largeurUtile(L, k);
                float haut = Disposition.hautCentre() + 2;
                float h = hauteurUnites(courante, W) * k;
                Disposition.debutCentre(g, haut, h);
                try {
                    g.pose().pushPose();
                    g.pose().translate(L / 2f, haut, 0);
                    g.pose().scale(k, k, 1f);
                    dessinerBanniere(g, W);
                    g.pose().popPose();
                } finally {
                    Disposition.finCentre(g);
                }
            }
            if (action != null) dessinerAction(g);
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] bannière : {}", e.toString());
            courante = null;
            action = null;
        }
    }

    /** Dessin en unités de planche, origine au milieu du haut de la colonne du centre. */
    private static void dessinerBanniere(GuiGraphics g, float W) {
        long t = Dessin.maintenant();
        float age = (t - debut) / 1000f, fin = duree(courante);
        float sortie = Dessin.lisse((age - fin) / 0.9f);
        switch (forme(courante.genre())) {
            case "oscillo" -> oscillo(g, W, age, sortie);
            case "page" -> page(g, W, age, sortie);
            default -> ruban(g, W, age, sortie, "rubalise".equals(forme(courante.genre())));
        }
    }

    /** Ruban de chantier (jaune et noir) ou rubalise (rouge et blanc) : se déroule de gauche à droite, s'arrache à la fin. */
    private static void ruban(GuiGraphics g, float W, float age, float sortie, boolean rubalise) {
        float a = 1f - sortie;
        if (a < 0.03f) return;
        float deroule = Dessin.lisse(age / 0.55f);
        float x0 = -W / 2f, hR = 58;
        String lib = libelle(courante);
        g.pose().pushPose();
        // l'arrachage : le ruban tombe un peu et pivote en partant
        g.pose().translate(0, sortie * 26, 0);
        DA.pivote(g, 0, hR / 2f, (rubalise ? 1f : -1f) + sortie * (rubalise ? 5f : -5f));
        float lw = W * deroule;
        DA.rect(g, x0, 6, lw, hR, 0x000000, 0.3f * a);
        if (rubalise) {
            for (float x = 0; x < lw; x += 120) {
                DA.rect(g, x0 + x, 0, Math.min(60, lw - x), hR, ROUGE_RUBAN, a);
                if (x + 60 < lw) DA.rect(g, x0 + x + 60, 0, Math.min(60, lw - x - 60), hR, BLANC_RUBAN, a);
            }
        } else if (lw >= 1) {
            com.mojang.blaze3d.systems.RenderSystem.enableBlend();
            g.setColor(1f, 1f, 1f, a);
            int iw = Math.max(1, Math.round(lw));
            g.blit(RUBAN_DANGER, Math.round(x0), 0, iw, (int) hR, 0f, 0f, Math.round(iw * 256f / 73.5f), Math.round(hR * 256f / 73.5f), 256, 256);
            g.setColor(1f, 1f, 1f, 1f);
        }
        // l'étiquette du milieu, une fois le ruban tendu
        float al = Dessin.lisse((age - 0.45f) / 0.3f) * a;
        if (al > 0.03f && !lib.isEmpty()) {
            float e = px(38);
            float tw = DA.l(DA.RUBAN, lib) * e;
            float maxw = W - 60;
            if (tw + 44 > maxw) {
                e *= maxw / (tw + 44);
                tw = DA.l(DA.RUBAN, lib) * e;
            }
            float bh = 11 * e * 1.05f + 4;
            DA.rect(g, -tw / 2f - 22, (hR - bh) / 2f, tw + 44, bh, rubalise ? ROUGE_RUBAN : JAUNE, al);
            DA.t(g, DA.RUBAN, lib, 0, (hR - bh) / 2f + 2 + e * 0.6f, rubalise ? 0xFFFFFF : NOIR_RUBAN, al, e, 0.5f);
        }
        g.pose().popPose();
        // la phrase en dessous
        if (!courante.texte().isEmpty()) {
            float e = px(16);
            java.util.List<String> l = DA.lignes(DA.ARCHIVO, courante.texte(), Math.min(620, W - 40), e);
            float y = hR + 8 + 6;
            for (int i = 0; i < l.size(); i++) {
                float ai = Dessin.lisse((age - 0.7f - i * 0.15f) / 0.4f) * a;
                DA.t(g, DA.ARCHIVO, l.get(i), 0, y + 1.6f, 0x000000, ai * 0.45f, e, 0.5f);
                DA.t(g, DA.ARCHIVO, l.get(i), 0.8f, y + 0.8f, 0x000000, ai * 0.35f, e, 0.5f);
                DA.t(g, DA.ARCHIVO, l.get(i), 0, y, 0xFFFFFF, ai, e, 0.5f);
                y += 23;
            }
        }
    }

    // ------------------------------------------------------------------ astuce : petite carte sur le côté gauche (Mika 3/12)
    // « L'astuce devrait être sur un côté, assez discrète mais pas au point de passer inaperçue » : colonne de gauche, sous la
    // mini-carte (et sous la note du carnet s'il y en a une), en pixels d'interface comme la note, jamais sur le chat.
    private static final int CARTE_FOND = 0x121417, CARTE_TEXTE = 0xE4E0D6, CARTE_TITRE = 0xFFFFFF;
    private static final float CARTE_L = 176, CARTE_PAD = 7, CARTE_TETE = 11, CARTE_LIGNE = 10, CARTE_E = 0.74f;

    private static Banniere carteDe;
    private static java.util.List<String> carteLignes = java.util.List.of();

    private static java.util.List<String> carteLignes(Banniere b) {
        if (b != carteDe) {
            carteDe = b;
            carteLignes = b.texte().isEmpty() ? java.util.List.of() : DA.lignes(DA.ARCHIVO, b.texte(), CARTE_L - 2 * CARTE_PAD - 3, CARTE_E);
        }
        return carteLignes;
    }

    private static float carteHauteur(Banniere b) {
        boolean tete = !b.surtitre().isBlank() || !b.titre().isBlank();
        int n = carteLignes(b).size();
        return CARTE_PAD + (tete ? CARTE_TETE + (n > 0 ? 2 : 0) : 0) + n * CARTE_LIGNE + CARTE_PAD - 2;
    }

    /** L'astuce toucherait-elle le chat ? Elle attend alors, cachée, comme la note du carnet. */
    static boolean carteSurLeChat() {
        if (courante == null || !"carte".equals(forme(courante.genre()))) return false;
        int H = Minecraft.getInstance().getWindow().getGuiScaledHeight();
        float[] c = Disposition.chat(H);
        return c[1] < Notes.basGauche(H) + carteHauteur(courante) + 4 && c[0] > 0;
    }

    private static void carte(GuiGraphics g, float age, float sortie) {
        float entree = Dessin.lisse(age / 0.35f);
        float a = entree * (1f - sortie);
        if (a < 0.03f) return;
        Banniere b = courante;
        java.util.List<String> l = carteLignes(b);
        boolean tete = !b.surtitre().isBlank() || !b.titre().isBlank();
        float h = carteHauteur(b), w = CARTE_L;
        float x0 = 6 - (1f - entree) * 14 - sortie * 10, y0 = Math.round(Notes.basGauche(g.guiHeight()));
        DA.rect(g, x0, y0, w, h, CARTE_FOND, 0.62f * a);
        DA.rect(g, x0, y0, 2, h, Dessin.AMBRE, 0.9f * a);
        float x = x0 + CARTE_PAD + 1, y = y0 + CARTE_PAD - 1;
        if (tete) {
            String sur = b.surtitre().trim().toUpperCase(java.util.Locale.ROOT);
            float xt = x, es = 0.62f;
            if (!sur.isEmpty()) {
                DA.t(g, DA.NARROW_GRAS, sur, xt, y + 1.5f, Dessin.AMBRE, a, es, 0);
                xt += DA.l(DA.NARROW_GRAS, sur) * es + 5;
            }
            String titre = b.titre().trim();
            if (!titre.isEmpty()) DA.t(g, DA.ARCHIVO_GRAS, titre, xt, y, CARTE_TITRE, a, 0.8f, 0);
            y += CARTE_TETE + (l.isEmpty() ? 0 : 2);
        }
        for (int i = 0; i < l.size(); i++) {
            float ai = Dessin.lisse((age - 0.2f - i * 0.08f) / 0.3f) * a;
            DA.t(g, DA.ARCHIVO, l.get(i), x, y, CARTE_TEXTE, ai, CARTE_E, 0);
            y += CARTE_LIGNE;
        }
    }

    /** Signal radio : l'écran vert d'un oscilloscope, la courbe défile, le message se tape lettre à lettre. */
    private static void oscillo(GuiGraphics g, float W, float age, float sortie) {
        float a = Dessin.lisse(age / 0.35f) * (1f - sortie);
        if (a < 0.03f) return;
        float w = Math.min(580, W), x0 = -w / 2f, y0 = 8 + (1f - Dessin.lisse(age / 0.35f)) * -6;
        float e = px(22);
        java.util.List<String> l = DA.lignes(DA.LCD, courante.texte(), w - 36 - 136, e);
        float h = Math.max(50, l.size() * 22 + 24) + 28;
        DA.rect(g, x0, y0 + 6, w, h, 0x000000, 0.3f * a);
        DA.rect(g, x0, y0, w, h, OSCILLO_BORD, a);
        DA.rect(g, x0 + 2, y0 + 2, w - 4, h - 4, OSCILLO, a);
        // courbe : le motif de la planche, qui défile
        float cx = x0 + 18, cy = y0 + h / 2f;
        float[] p = {0, 0, 10, 0, 14, -13, 18, 13, 22, -7, 26, 5, 30, 0, 44, 0, 48, -19, 52, 19, 56, -11, 60, 9, 64, 0, 80, 0, 84, -7, 88, 7, 92, 0, 120, 0};
        float dec = (age * 60f) % 120f;
        for (int pass = 0; pass < 2; pass++)
            for (int i = 0; i + 3 < p.length; i += 2) {
                float xa = p[i] - dec + pass * 120, xb = p[i + 2] - dec + pass * 120;
                if (xb < 0 || xa > 120) continue;
                float ya = p[i + 1], yb = p[i + 3];
                if (xa < 0) { ya = ya + (yb - ya) * (-xa) / (xb - xa); xa = 0; }
                if (xb > 120) { yb = ya + (yb - ya) * (120 - xa) / (xb - xa); xb = 120; }
                trait(g, cx + xa, cy + ya, cx + xb, cy + yb, 2.5f, VERT, a);
            }
        float tx = x0 + 18 + 120 + 16, ty = y0 + 14;
        String titre = courante.surtitre().isEmpty() ? "SIGNAL" : "SIGNAL · " + courante.surtitre().toUpperCase(java.util.Locale.ROOT);
        DA.t(g, DA.LCD, titre, tx, ty, VERT, a, e, 0);
        ty += 24;
        int montre = (int) Math.max(0, (age - 0.4f) * 38);
        for (String ligne : l) {
            if (montre <= 0) break;
            String s = ligne.length() > montre ? ligne.substring(0, montre) : ligne;
            montre -= ligne.length() + 1;
            DA.t(g, DA.LCD, s, tx, ty, VERT_CLAIR, a, e, 0);
            ty += 22;
        }
    }

    /** Quête validée : la page de cahier arrive, le tampon tombe, la page repart. */
    private static void page(GuiGraphics g, float W, float age, float sortie) {
        float entree = Dessin.lisse(age / 0.45f);
        float a = entree * (1f - sortie);
        if (a < 0.03f) return;
        float w = Math.min(440, W), x0 = -w / 2f;
        float y0 = 6 - (1f - entree) * 24 - sortie * 30;
        java.util.List<String> l = DA.lignes(DA.STYLO, courante.texte(), w - 52 - 24, px(24));
        boolean grand = !courante.titre().isEmpty();
        float h = 20 + 18 + (grand ? 46 * titrePage(w).size() : 0) + l.size() * 31 + 22;
        g.pose().pushPose();
        DA.pivote(g, 0, y0 + h / 2f, -1.5f);
        DA.rect(g, x0 + 2, y0 + 8, w, h, 0x000000, 0.3f * a);
        DA.rect(g, x0, y0, w, h, PAGE, a);
        for (float y = 31; y < h; y += 32) DA.rect(g, x0, y0 + y, w, 1, 0x506EBE, 0.3f * a);
        DA.rect(g, x0 + 38, y0, 2, h, 0xD24646, 0.5f * a);
        float tx = x0 + 26 + 24, ty = y0 + 20;
        String sur = courante.surtitre().isEmpty() ? "Quête validée" : courante.surtitre();
        DA.t(g, DA.NARROW_GRAS, sur.toUpperCase(java.util.Locale.ROOT), tx, ty, 0x5B5548, a, px(13), 0);
        ty += 18;
        if (grand) {
            for (String lt : titrePage(w)) {
                DA.t(g, DA.STYLO_GRAS, lt, tx, ty, BILLE, a, px(44), 0);
                ty += 46;
            }
        }
        for (int i = 0; i < l.size(); i++) {
            float ai = Dessin.lisse((age - 0.35f - i * 0.15f) / 0.4f) * a;
            DA.t(g, DA.STYLO, l.get(i), tx, ty, BILLE, ai, px(24), 0);
            ty += 31;
        }
        // le tampon tombe sur la page
        String tampon = switch (courante.genre()) {
            case "quete" -> "VALIDÉ";
            case "competence" -> "+1 POINT";
            default -> "";
        };
        float at = Dessin.lisse((age - 0.7f) / 0.18f) * a;
        if (!tampon.isEmpty() && at > 0.03f) {
            float e = px(30), tw = DA.l(DA.TAMPON, tampon) * e;
            float bw = tw + 28, bh = 11 * e + 10;
            float sx = x0 + w - 18 - bw / 2f, sy = y0 + 18 + bh / 2f;
            float chute = 1f + (1f - Dessin.lisse((age - 0.7f) / 0.18f)) * 0.6f;
            g.pose().pushPose();
            g.pose().translate(sx, sy, 0);
            g.pose().scale(chute, chute, 1f);
            g.pose().mulPose(com.mojang.math.Axis.ZP.rotationDegrees(-10f));
            int c = TAMPON;
            float ca = 0.85f * at;
            DA.rect(g, -bw / 2f, -bh / 2f, bw, 4, c, ca);
            DA.rect(g, -bw / 2f, bh / 2f - 4, bw, 4, c, ca);
            DA.rect(g, -bw / 2f, -bh / 2f + 4, 4, bh - 8, c, ca);
            DA.rect(g, bw / 2f - 4, -bh / 2f + 4, 4, bh - 8, c, ca);
            DA.t(g, DA.TAMPON, tampon, 0, -bh / 2f + 5 + e * 0.5f, c, ca, e, 0.5f);
            g.pose().popPose();
        }
        g.pose().popPose();
    }

    /** Titre de la page coupé pour laisser la place au tampon en haut à droite (deux lignes au plus). */
    private static java.util.List<String> titrePage(float w) {
        String tampon = "quete".equals(courante.genre()) ? "VALIDÉ" : "competence".equals(courante.genre()) ? "+1 POINT" : "";
        float place = w - 50 - 14 - (tampon.isEmpty() ? 0 : DA.l(DA.TAMPON, tampon) * px(30) + 28 + 6);
        java.util.List<String> l = DA.lignes(DA.STYLO_GRAS, courante.titre(), place, px(44));
        return l.size() > 2 ? l.subList(0, 2) : l;
    }

    /** Segment épais (courbe de l'oscilloscope). */
    private static void trait(GuiGraphics g, float xa, float ya, float xb, float yb, float ep, int rgb, float a) {
        float dx = xb - xa, dy = yb - ya, len = (float) Math.sqrt(dx * dx + dy * dy);
        if (len < 0.01f) return;
        g.pose().pushPose();
        g.pose().translate(xa, ya, 0);
        g.pose().mulPose(com.mojang.math.Axis.ZP.rotation((float) Math.atan2(dy, dx)));
        DA.rect(g, 0, -ep / 2f, len + ep * 0.4f, ep, rgb, a);
        g.pose().popPose();
    }

    // ------------------------------------------------------------------ icônes d'action (au-dessus de la barre d'objets)
    private record Action(ItemStack icone, String texte, int couleur, float progres, long debut) {
    }

    private static Action action;

    static void action(String icone, String texte, String couleur, float progres) {
        texte = TouchesJoueur.texte(texte);
        int c = switch (couleur == null ? "" : couleur) {
            case "vert" -> 0x8ED47C;
            case "rouge" -> 0xF07A68;
            case "ambre" -> Dessin.AMBRE;
            default -> 0xE8E2D4;
        };
        ItemStack it = icone == null || icone.isEmpty() ? ItemStack.EMPTY : Menus.objet(icone);
        long t = Dessin.maintenant();
        // une mise à jour du même genre (progression, réservoir...) relance la minuterie sans refaire l'entrée
        boolean suite = action != null && action.icone().getItem() == it.getItem() && t - action.debut() < 2600;
        action = new Action(it, texte, c, progres, suite ? t - 300 : t);
    }

    private static void dessinerAction(GuiGraphics g) {
        long t = Dessin.maintenant();
        float age = (t - action.debut()) / 1000f;
        float duree = 2.6f;
        if (age > duree + 0.5f) {
            action = null;
            return;
        }
        float a = Dessin.lisse(age / 0.2f) * (1f - Dessin.lisse((age - duree) / 0.5f));
        if (a < 0.02f) return;
        int L = g.guiWidth(), H = g.guiHeight();
        Minecraft mc = Minecraft.getInstance();
        float tw0 = Dessin.largeur(Dessin.TEXTE, action.texte()) + 16;
        float bas = Disposition.basAction(L, H, L / 2f - tw0 / 2f - 16, L / 2f + tw0 / 2f + 16);
        String s = action.texte();
        float tw = Dessin.largeur(Dessin.TEXTE, s);
        boolean icone = !action.icone().isEmpty();
        float w = tw + (icone ? 16 : 0), y = bas - 11 + (1f - Dessin.lisse(age / 0.25f)) * 4f;
        float x = L / 2f - w / 2f;
        // une ligne longue atteindrait le poste de radio, en bas à droite : elle se décale à gauche (rien ne se chevauche)
        float limite = Radio.bordGauche(L) - 6 - 14 - w;
        if (x > limite) x = Math.max(14, limite);
        Dessin.texture(g, Menus.PANNEAU, x - 14, y - 7, w + 28, 26, 0.02f, 0.02f, 0.03f, 0.6f * a);
        if (icone && a > 0.4f) {
            g.pose().pushPose();
            g.pose().translate(x, y - 1, 0);
            g.pose().scale(0.75f, 0.75f, 1f);
            g.renderItem(action.icone(), 0, 0);
            g.pose().popPose();
        }
        Dessin.ecrit(g, Dessin.TEXTE, s, x + (icone ? 16 : 0), y + 1.5f, action.couleur(), a, 1f, false);
        if (action.progres() >= 0) {
            float bx = x + (icone ? 16 : 0), bw = tw;
            g.fill(Math.round(bx), Math.round(y + 11), Math.round(bx + bw), Math.round(y + 12), Dessin.argb(0xFFFFFF, 0.15f * a));
            g.fill(Math.round(bx), Math.round(y + 11), Math.round(bx + bw * Math.min(1f, action.progres())), Math.round(y + 12), Dessin.argb(action.couleur(), 0.9f * a));
        }
    }
}
