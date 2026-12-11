package fr.atheria.accueil.client;

import fr.atheria.accueil.AtheriaAccueil;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.AbstractButton;
import net.minecraft.client.gui.narration.NarrationElementOutput;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.Style;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.FastColor;
import net.minecraft.util.Mth;

/**
 * Bouton texte du menu (police Newsreader) : au survol il passe à l'ambre et glisse de quelques
 * pixels vers la droite en 0,3 s. Le premier bouton porte un petit trait ambre devant lui.
 */
final class BoutonMenu extends AbstractButton {
    static final ResourceLocation POLICE = ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "menu");
    private static final int AMBRE = 0xD9A35B;
    private final Runnable action;
    private final float taille;
    private final boolean premier;
    private final Component texte;
    private boolean discret;
    private float fx, fy, survol;
    private long dernier;

    BoutonMenu(String cle, float taille, boolean premier, Runnable action) {
        super(0, 0, 10, 10, Component.translatable(cle));
        this.texte = Component.translatable(cle).withStyle(Style.EMPTY.withFont(POLICE));
        this.taille = taille;
        this.premier = premier;
        this.action = action;
    }

    void discret() { discret = true; }

    float echelle() { return taille / 12f; }

    float largeurTexte() {
        return Minecraft.getInstance().font.width(texte) * echelle() + (premier ? taille * 1.4f : 0);
    }

    void placer(float x, float y) {
        fx = x;
        fy = y;
        setX(Mth.floor(x));
        setY(Mth.floor(y - taille * 0.15f));
        setWidth(Mth.ceil(largeurTexte() + taille * 0.6f));
        setHeight(Mth.ceil(taille * 1.3f));
    }

    @Override
    public void onPress() { action.run(); }

    @Override
    protected void renderWidget(GuiGraphics g, int mx, int my, float pt) {
        long now = System.nanoTime();
        float dt = dernier == 0 ? 0 : Math.min((now - dernier) / 1e9f, 0.1f);
        dernier = now;
        boolean actif = isHoveredOrFocused();
        // transition « ease » de 0,3 s, comme l'aperçu
        survol = Mth.clamp(survol + (actif ? dt : -dt) / 0.3f, 0, 1);
        float e = survol * survol * (3 - 2 * survol);
        Font f = Minecraft.getInstance().font;
        float s = echelle();
        int repos = discret ? 0x99E9E4D8 : premier ? 0xFFFFFFFF : 0xCCE9E4D8;
        int couleur = FastColor.ARGB32.lerp(e, repos, 0xFF000000 | AMBRE);
        float x = fx + e * taille * 0.3f;
        if (premier) {
            // trait ambre de 0,9 em devant le premier choix
            g.pose().pushPose();
            g.pose().translate(x, fy + taille * 0.40f, 0);
            g.pose().scale(taille * 0.9f, Math.max(0.5f, taille / 22f), 1);
            g.fill(0, 0, 1, 1, 0xFF000000 | AMBRE);
            g.pose().popPose();
            x += taille * 1.4f;
        }
        g.pose().pushPose();
        g.pose().translate(x, fy, 0);
        g.pose().scale(s, s, 1);
        g.drawString(f, texte, 0, 0, couleur, false);
        g.pose().popPose();
    }

    @Override
    protected void updateWidgetNarration(NarrationElementOutput out) { defaultButtonNarrationText(out); }
}
