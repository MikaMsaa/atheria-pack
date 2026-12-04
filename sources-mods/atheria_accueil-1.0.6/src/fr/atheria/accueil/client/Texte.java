package fr.atheria.accueil.client;

import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.Style;
import net.minecraft.resources.ResourceLocation;

/** Petites aides d'écriture à l'échelle, sans ombre (papiers imprimés). */
final class Texte {
    static final ResourceLocation CHASSE_FIXE = ResourceLocation.withDefaultNamespace("uniform");

    private Texte() {}

    static void ecrire(GuiGraphics g, Font f, String s, float x, float y, float echelle, int couleur) {
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(echelle, echelle, 1);
        g.drawString(f, s, 0, 0, couleur, false);
        g.pose().popPose();
    }

    static void ecrire(GuiGraphics g, Font f, Component c, float x, float y, float echelle, int couleur) {
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(echelle, echelle, 1);
        g.drawString(f, c, 0, 0, couleur, false);
        g.pose().popPose();
    }

    static void centre(GuiGraphics g, Font f, String s, float cx, float y, float echelle, int couleur) {
        ecrire(g, f, s, cx - f.width(s) * echelle / 2f, y, echelle, couleur);
    }

    /** Ligne de lecture automatique (chasse fixe). */
    static void mrz(GuiGraphics g, Font f, String s, float x, float y, float echelle, int couleur) {
        ecrire(g, f, Component.literal(s).withStyle(Style.EMPTY.withFont(CHASSE_FIXE)), x, y, echelle, couleur);
    }
}
