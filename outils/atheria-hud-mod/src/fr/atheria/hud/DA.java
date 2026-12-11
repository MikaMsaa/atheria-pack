package fr.atheria.hud;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.Style;

/**
 * Direction artistique validée par Mika le 30/11/2026 (planches https://claude.ai/artifact/HRn2y3NX8FArMZvdYHnCkZ).
 * Chaque interface est un objet de l'île, avec sa propre police. Un seul rouge danger partout.
 */
final class DA {
    private DA() {
    }

    static Style p(String id) {
        return Style.EMPTY.withFont(AtheriaHud.rl("da_" + id));
    }

    // corps de texte lisible, commun
    static final Style ARCHIVO = p("archivo400"), ARCHIVO_GRAS = p("archivo700"), ARCHIVO_NOIR = p("archivo800");
    static final Style NARROW = p("archivonarrow500"), NARROW_GRAS = p("archivonarrow700");
    // A les gens
    static final Style MARQUEUR = p("permanentmarker400"), TICKET = p("courierprime400"), TICKET_GRAS = p("courierprime700");
    static final Style ELITE = p("specialelite400"), CRAIE = p("cabinsketch700"), CRAIE_FINE = p("cabinsketch400"), ARCHITECTE = p("architectsdaughter400");
    static final Style PLEX = p("ibmplexmono400"), PLEX_GRAS = p("ibmplexmono700"), TAMPON = p("sairastencilone400");
    static final Style POCHOIR = p("bigshouldersstencildisplay900"), BOMBE = p("rubikspraypaint400"), RYE = p("rye400"), PLAYFAIR = p("playfairdisplay900");
    static final Style PEINTURE = p("rubikwetpaint400"), BOWLBY = p("bowlbyonesc400"), MILITAIRE = p("blackopsone400"), GRAS_CRAYON = p("coveredbyyourgrace400");
    static final Style SCOTCH = p("rocksalt400"), SOUS_TITRE = p("newsreader400"), SOUS_TITRE_I = p("newsreader400i"), SOUS_TITRE_GRAS = p("newsreader600");
    static final Style AFFICHE = p("anton400");
    // B l'équipement
    static final Style LCD = p("vt323400"), DETECTEUR = p("sharetechmono400"), TABLEAU = p("sairacondensed700"), TABLEAU_FIN = p("sairacondensed600"), RUBAN = p("bebasneue400");
    // C les papiers
    static final Style STYLO = p("caveat500"), STYLO_GRAS = p("caveat700"), CARTE = p("passionone700"), KALAM = p("kalam400"), KALAM_GRAS = p("kalam700"), CRAYON = p("gochihand400");
    static final Style GOTHIQUE = p("unifrakturmaguntia400"), MANCHETTE = p("oldstandardtt700"), MANCHETTE_FINE = p("oldstandardtt400");
    static final Style CASLON = p("librecaslontext400"), CASLON_I = p("librecaslontext400i"), CASLON_GRAS = p("librecaslontext700");
    static final Style POLAROID = p("nanumpenscript400"), GRAVE = p("rubikdirt400");

    static final int ROUGE = 0xD8402F, NOIR = 0x15140F, PAPIER = 0xF1EEE6, BLANC = 0xFFFFFF;
    static final int ALLIE = 0x3FB6C9, TOI = 0xF4C430;

    static Component en(Style st, String s) {
        return Component.literal(s).withStyle(st);
    }

    static int l(Style st, String s) {
        return Minecraft.getInstance().font.width(en(st, s));
    }

    /** Texte sans ombre, ancré à gauche, centré ou à droite (ancre 0, 0.5, 1), à l'échelle e. */
    static void t(GuiGraphics g, Style st, String s, float x, float y, int rgb, float a, float e, float ancre) {
        if (a < 0.03f || s == null || s.isEmpty()) return;
        Font f = Minecraft.getInstance().font;
        Component c = en(st, s);
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(e, e, 1f);
        g.drawString(f, c, Math.round(-f.width(c) * ancre), 0, Dessin.argb(rgb, a), false);
        g.pose().popPose();
    }

    /** Texte cerné (noms de la carte façon Fortnite, pseudos) : contour plein de « bord » pixels, sans fond. */
    static void cerne(GuiGraphics g, Style st, String s, float x, float y, int rgb, int contour, float a, float e, float ancre, float bord) {
        if (a < 0.03f) return;
        float[][] d = {{-1, -1}, {0, -1}, {1, -1}, {-1, 0}, {1, 0}, {-1, 1}, {0, 1}, {1, 1}};
        for (float[] o : d) t(g, st, s, x + o[0] * bord, y + o[1] * bord, contour, a, e, ancre);
        t(g, st, s, x, y + bord * 1.6f, contour, a * 0.45f, e, ancre);
        t(g, st, s, x, y, rgb, a, e, ancre);
    }

    /** Coupe un texte en lignes qui tiennent dans « largeur » pixels (à l'échelle e). */
    static java.util.List<String> lignes(Style st, String s, float largeur, float e) {
        java.util.List<String> out = new java.util.ArrayList<>();
        StringBuilder cur = new StringBuilder();
        for (String mot : s.split(" ")) {
            String essai = cur.length() == 0 ? mot : cur + " " + mot;
            if (l(st, essai) * e > largeur && cur.length() > 0) {
                out.add(cur.toString());
                cur = new StringBuilder(mot);
            } else cur = new StringBuilder(essai);
        }
        if (cur.length() > 0) out.add(cur.toString());
        return out;
    }

    static void rect(GuiGraphics g, float x, float y, float l, float h, int rgb, float a) {
        if (a < 0.01f) return;
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(l / 64f, h / 64f, 1f);
        g.fill(0, 0, 64, 64, Dessin.argb(rgb, a));
        g.pose().popPose();
    }

    /** Rectangle tourné de « deg » degrés autour de son centre (étiquettes, tickets, affiches). */
    static void pivote(GuiGraphics g, float cx, float cy, float deg) {
        g.pose().translate(cx, cy, 0);
        g.pose().mulPose(com.mojang.math.Axis.ZP.rotationDegrees(deg));
        g.pose().translate(-cx, -cy, 0);
    }

    /** Ombre portée simple sous une carte posée. */
    static void ombre(GuiGraphics g, float x, float y, float l, float h, float a) {
        rect(g, x + 2, y + 3, l, h, 0x000000, 0.28f * a);
    }

    /** Tête de joueur 8x8 (couche visage + chapeau) à la taille « c ». */
    static void tete(GuiGraphics g, java.util.UUID id, String nom, float x, float y, float c, float a) {
        var mc = Minecraft.getInstance();
        net.minecraft.resources.ResourceLocation peau = net.minecraft.client.resources.DefaultPlayerSkin.getDefaultTexture();
        if (mc.getConnection() != null) {
            var info = id != null ? mc.getConnection().getPlayerInfo(id) : mc.getConnection().getPlayerInfo(nom);
            if (info != null) peau = info.getSkin().texture();
        }
        com.mojang.blaze3d.systems.RenderSystem.enableBlend();
        g.setColor(1f, 1f, 1f, a);
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(c / 8f, c / 8f, 1f);
        net.minecraft.client.gui.components.PlayerFaceRenderer.draw(g, peau, 0, 0, 8);
        g.pose().popPose();
        g.setColor(1f, 1f, 1f, 1f);
    }

    /** Trait épais à bouts carrés, de (xa, ya) à (xb, yb) : courbes, bâtons gravés, flèches. */
    static void trait(GuiGraphics g, float xa, float ya, float xb, float yb, float ep, int rgb, float a) {
        float dx = xb - xa, dy = yb - ya, len = (float) Math.sqrt(dx * dx + dy * dy);
        if (len < 0.01f || a < 0.01f) return;
        g.pose().pushPose();
        g.pose().translate(xa, ya, 0);
        g.pose().mulPose(com.mojang.math.Axis.ZP.rotation((float) Math.atan2(dy, dx)));
        rect(g, -ep * 0.4f, -ep / 2f, len + ep * 0.8f, ep, rgb, a);
        g.pose().popPose();
    }
}
