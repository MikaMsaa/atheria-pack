package fr.atheria.hud.xaero;

import com.mojang.blaze3d.systems.RenderSystem;
import fr.atheria.hud.PnjCarte;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.renderer.MultiBufferSource.BufferSource;
import xaero.common.HudMod;
import xaero.common.graphics.renderer.multitexture.MultiTextureRenderTypeRendererProvider;
import xaero.hud.minimap.element.render.MinimapElementReader;
import xaero.hud.minimap.element.render.MinimapElementRenderInfo;
import xaero.hud.minimap.element.render.MinimapElementRenderLocation;
import xaero.hud.minimap.element.render.MinimapElementRenderProvider;
import xaero.hud.minimap.element.render.MinimapElementRenderer;

import java.util.Iterator;
import java.util.List;

/**
 * Les PNJ à qui l'on peut parler sur la minicarte de Xaero (Mika, 6/12). Un « élément » de plus dans la minicarte, à
 * côté des repères : une bulle papier (ambre pour l'étape de quête), à la position du PNJ, toujours droite même quand la
 * carte tourne. Au-delà du bord de la minicarte, la bulle reste collée au bord, plus petite, pour dire de quel côté il
 * est. Rien dans le monde (la bulle au-dessus de la tête suffit), rien sur la grande carte de Xaero ici (voir MondePnj).
 * Chargée seulement si la minicarte de Xaero est là (AtheriaHud, par réflexion).
 */
public final class MinimapPnj extends MinimapElementRenderer<PnjCarte.Pnj, Object> {
    private MinimapPnj() {
        super(new Lecteur(), new Fournisseur(), new Object());
    }

    private static boolean inscrit;

    /** @return vrai quand c'est fait (ou déjà fait) ; faux si la minicarte n'est pas encore prête. */
    public static boolean inscrire() {
        if (inscrit) return true;
        if (HudMod.INSTANCE == null || HudMod.INSTANCE.getMinimap() == null) return false;
        HudMod.INSTANCE.getMinimap().getOverMapRendererHandler().add(new MinimapPnj());
        inscrit = true;
        return true;
    }

    @Override
    public int getOrder() {
        return 90; // sous les joueurs suivis (100), au-dessus du reste
    }

    @Override
    public boolean renderElement(PnjCarte.Pnj e, boolean survol, boolean horsCadre, double profondeur, float echelle,
                                 double px, double py, MinimapElementRenderInfo info, GuiGraphics g, BufferSource bs) {
        float a = PnjCarte.fondu(e) * (horsCadre ? 0.75f : 1f);
        if (a < 0.03f) return false;
        g.pose().pushPose();
        g.pose().translate(px, py, profondeur);
        float u = horsCadre ? 0.75f : 1f;
        // le centre de la bulle sur le PNJ (la pointe juste dessous)
        PnjCarte.bulle(g, 0f, 4.5f * u, u, e.etape(), a);
        g.pose().popPose();
        return true;
    }

    @Override
    public void preRender(MinimapElementRenderInfo info, BufferSource bs, MultiTextureRenderTypeRendererProvider p) {
        bs.endBatch();
        RenderSystem.disableDepthTest();
    }

    @Override
    public void postRender(MinimapElementRenderInfo info, BufferSource bs, MultiTextureRenderTypeRendererProvider p) {
        bs.endBatch();
        RenderSystem.enableDepthTest();
    }

    @Override
    public boolean shouldRender(MinimapElementRenderLocation lieu) {
        return lieu == MinimapElementRenderLocation.OVER_MINIMAP;
    }

    private static final class Fournisseur extends MinimapElementRenderProvider<PnjCarte.Pnj, Object> {
        private Iterator<PnjCarte.Pnj> it = List.<PnjCarte.Pnj>of().iterator();

        @Override
        public void begin(MinimapElementRenderLocation lieu, Object c) {
            // du plus loin au plus proche : le plus proche est dessiné en dernier, donc par-dessus
            List<PnjCarte.Pnj> l = new java.util.ArrayList<>(PnjCarte.liste());
            java.util.Collections.reverse(l);
            it = l.iterator();
        }

        @Override
        public boolean hasNext(MinimapElementRenderLocation lieu, Object c) {
            return it.hasNext();
        }

        @Override
        public PnjCarte.Pnj getNext(MinimapElementRenderLocation lieu, Object c) {
            return it.next();
        }

        @Override
        public void end(MinimapElementRenderLocation lieu, Object c) {
            it = List.<PnjCarte.Pnj>of().iterator();
        }
    }

    private static final class Lecteur extends MinimapElementReader<PnjCarte.Pnj, Object> {
        @Override public boolean isHidden(PnjCarte.Pnj e, Object c) { return false; }
        @Override public double getRenderX(PnjCarte.Pnj e, Object c, float pt) { return e.x(); }
        @Override public double getRenderY(PnjCarte.Pnj e, Object c, float pt) {
            var p = Minecraft.getInstance().player;
            return p == null ? 64 : p.getY();
        }
        @Override public double getRenderZ(PnjCarte.Pnj e, Object c, float pt) { return e.z(); }
        @Override public int getInteractionBoxLeft(PnjCarte.Pnj e, Object c, float pt) { return -5; }
        @Override public int getInteractionBoxRight(PnjCarte.Pnj e, Object c, float pt) { return 5; }
        @Override public int getInteractionBoxTop(PnjCarte.Pnj e, Object c, float pt) { return -5; }
        @Override public int getInteractionBoxBottom(PnjCarte.Pnj e, Object c, float pt) { return 5; }
        @Override public int getRenderBoxLeft(PnjCarte.Pnj e, Object c, float pt) { return -6; }
        @Override public int getRenderBoxRight(PnjCarte.Pnj e, Object c, float pt) { return 6; }
        @Override public int getRenderBoxTop(PnjCarte.Pnj e, Object c, float pt) { return -6; }
        @Override public int getRenderBoxBottom(PnjCarte.Pnj e, Object c, float pt) { return 6; }
        @Override public int getLeftSideLength(PnjCarte.Pnj e, Minecraft mc) { return 0; }
        @Override public String getMenuName(PnjCarte.Pnj e) { return ""; }
        @Override public String getFilterName(PnjCarte.Pnj e) { return ""; }
        @Override public int getMenuTextFillLeftPadding(PnjCarte.Pnj e) { return 0; }
        @Override public int getRightClickTitleBackgroundColor(PnjCarte.Pnj e) { return 0; }
        @Override public boolean shouldScaleBoxWithOptionalScale() { return false; }
    }
}
