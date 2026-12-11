package fr.atheria.hud;

import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.Style;
import net.minecraft.resources.ResourceLocation;

/** Petits outils de dessin : textures teintées, neuf tranches, texte avec transparence. */
final class Dessin {
    private Dessin() {
    }

    static final ResourceLocation VIGNETTE = AtheriaHud.rl("textures/gui/vignette.png");
    static final ResourceLocation BRUME = AtheriaHud.rl("textures/gui/brume.png");
    static final ResourceLocation PICTO_GAZ = AtheriaHud.rl("textures/gui/picto_gaz.png");
    static final ResourceLocation PICTO_EBOULEMENT = AtheriaHud.rl("textures/gui/picto_eboulement.png");
    static final ResourceLocation PICTO_CENDRES = AtheriaHud.rl("textures/gui/picto_cendres.png");
    static final ResourceLocation RADIO = AtheriaHud.rl("textures/gui/radio.png");
    static final ResourceLocation DEGRADE = AtheriaHud.rl("textures/gui/degrade.png");
    static final ResourceLocation TOUCHE = AtheriaHud.rl("textures/gui/touche.png");

    /** Horloge des animations, en millisecondes. La démonstration peut la figer pour des captures exactes. */
    static long figee = -1;

    static long maintenant() {
        return figee >= 0 ? figee : System.nanoTime() / 1_000_000L;
    }

    static final int AMBRE = 0xE8A317;
    static final int GRIS_CLAIR = 0xD8D2C4;
    static final int ROUGE = 0xE0483A;

    /** Texture entière étirée sur (x, y, l, h), teintée (r, v, b) et transparente (a). */
    static void texture(GuiGraphics g, ResourceLocation t, float x, float y, float l, float h, float r, float v, float b, float a) {
        if (a <= 0.003f) return;
        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        g.setColor(r, v, b, Math.min(1f, a));
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(l / 256f, h / 256f, 1f);
        g.blit(t, 0, 0, 256, 256, 0f, 0f, 256, 256, 256, 256);
        g.pose().popPose();
        g.setColor(1f, 1f, 1f, 1f);
    }

    /** Texture répétée (brume) sur tout l'écran, décalée de (du, dv) texels, une répétition tous les « pas » pixels d'écran. */
    static void motif(GuiGraphics g, ResourceLocation t, int largeur, int hauteur, float pas, float du, float dv, float r, float v, float b, float a) {
        if (a <= 0.003f) return;
        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        g.setColor(r, v, b, Math.min(1f, a));
        int uL = Math.round(largeur * 256f / pas), vH = Math.round(hauteur * 256f / pas);
        g.blit(t, 0, 0, largeur, hauteur, du, dv, uL, vH, 256, 256);
        g.setColor(1f, 1f, 1f, 1f);
    }

    /** Pictogramme carré de côté « taille », centré sur (cx, cy). */
    static void picto(GuiGraphics g, ResourceLocation t, float cx, float cy, float taille, float a, float r, float v, float b) {
        if (a <= 0.003f) return;
        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        g.setColor(r, v, b, Math.min(1f, a));
        g.pose().pushPose();
        g.pose().translate(cx - taille / 2f, cy - taille / 2f, 0);
        g.pose().scale(taille / 128f, taille / 128f, 1f);
        g.blit(t, 0, 0, 128, 128, 0f, 0f, 128, 128, 128, 128);
        g.pose().popPose();
        g.setColor(1f, 1f, 1f, 1f);
    }

    /** Touche de clavier (texture 32x32, bords de 7 texels) étirée sans déformer ses coins. */
    static void touche(GuiGraphics g, int x, int y, int l, int h, float a) {
        if (a <= 0.003f) return;
        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        g.setColor(1f, 1f, 1f, a);
        int b = 4, s = 7, T = 32;
        int mL = l - 2 * b, mH = h - 2 * b;
        // coins
        g.blit(TOUCHE, x, y, b, b, 0, 0, s, s, T, T);
        g.blit(TOUCHE, x + l - b, y, b, b, T - s, 0, s, s, T, T);
        g.blit(TOUCHE, x, y + h - b, b, b, 0, T - s, s, s, T, T);
        g.blit(TOUCHE, x + l - b, y + h - b, b, b, T - s, T - s, s, s, T, T);
        // bords et centre
        g.blit(TOUCHE, x + b, y, mL, b, s, 0, T - 2 * s, s, T, T);
        g.blit(TOUCHE, x + b, y + h - b, mL, b, s, T - s, T - 2 * s, s, T, T);
        g.blit(TOUCHE, x, y + b, b, mH, 0, s, s, T - 2 * s, T, T);
        g.blit(TOUCHE, x + l - b, y + b, b, mH, T - s, s, s, T - 2 * s, T, T);
        g.blit(TOUCHE, x + b, y + b, mL, mH, s, s, T - 2 * s, T - 2 * s, T, T);
        g.setColor(1f, 1f, 1f, 1f);
    }

    static int argb(int rgb, float a) {
        int al = Math.round(Math.max(0f, Math.min(1f, a)) * 255f);
        return (Math.max(al, 5) << 24) | (rgb & 0xFFFFFF);
    }

    /** Texte centré sur cx, à l'échelle « e ». */
    static void texteCentre(GuiGraphics g, String s, float cx, float y, int rgb, float a, float e) {
        if (a < 0.03f) return;
        Font f = Minecraft.getInstance().font;
        g.pose().pushPose();
        g.pose().translate(cx, y, 0);
        g.pose().scale(e, e, 1f);
        g.drawString(f, s, -f.width(s) / 2, 0, argb(rgb, a), true);
        g.pose().popPose();
    }

    /** Polices du HUD : Oswald pour les titres, Barlow Semi Condensed pour le reste (licence OFL, dans assets/atheria_hud/font). */
    static final Style TITRE = Style.EMPTY.withFont(AtheriaHud.rl("titre"));
    static final Style TEXTE = Style.EMPTY.withFont(AtheriaHud.rl("texte"));

    static Component en(Style st, String s) {
        return Component.literal(s).withStyle(st);
    }

    static int largeur(Style st, String s) {
        return Minecraft.getInstance().font.width(en(st, s));
    }

    /** Texte dans une police du HUD, ombre douce d'un demi-pixel ; ancré à gauche (centre = false) ou centré sur x. */
    static void ecrit(GuiGraphics g, Style st, String s, float x, float y, int rgb, float a, float e, boolean centre) {
        if (a < 0.03f) return;
        Font f = Minecraft.getInstance().font;
        Component c = en(st, s);
        int w = f.width(c);
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(e, e, 1f);
        int x0 = centre ? -w / 2 : 0;
        g.pose().pushPose();
        g.pose().translate(0.4f, 0.4f, 0);
        g.drawString(f, c, x0, 0, argb(0x000000, 0.5f * a), false);
        g.pose().popPose();
        g.drawString(f, c, x0, 0, argb(rgb, a), false);
        g.pose().popPose();
    }

    static void titre(GuiGraphics g, String s, float cx, float y, int rgb, float a) {
        ecrit(g, TITRE, s, cx, y, rgb, a, 1f, true);
    }

    static void sousTitre(GuiGraphics g, String s, float cx, float y, int rgb, float a) {
        ecrit(g, TEXTE, s, cx, y, rgb, a, 0.95f, true);
    }

    /** Majuscules espacées (titres d'alerte). */
    static String espace(String s) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            if (i > 0) b.append(' ');
            b.append(s.charAt(i));
        }
        return b.toString();
    }

    static float lisse(float x) {
        x = Math.max(0f, Math.min(1f, x));
        return x * x * (3f - 2f * x);
    }
}
