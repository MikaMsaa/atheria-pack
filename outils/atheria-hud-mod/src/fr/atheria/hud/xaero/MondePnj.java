package fr.atheria.hud.xaero;

import com.mojang.blaze3d.systems.RenderSystem;
import fr.atheria.hud.PnjCarte;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.renderer.MultiBufferSource.BufferSource;
import xaero.map.WorldMap;
import xaero.map.element.render.ElementReader;
import xaero.map.element.render.ElementRenderInfo;
import xaero.map.element.render.ElementRenderLocation;
import xaero.map.element.render.ElementRenderProvider;
import xaero.map.element.render.ElementRenderer;
import xaero.map.graphics.renderer.multitexture.MultiTextureRenderTypeRendererProvider;

import java.util.Iterator;
import java.util.List;

/**
 * Les PNJ à qui l'on peut parler sur la grande carte de Xaero (Mika, 6/12). Sur le serveur, la touche de la carte ouvre
 * la carte Atheria à brouillard (Carte, qui a ses propres bulles) ; la carte de Xaero reste celle des mondes solo et des
 * serveurs sans le script de la carte : elle montre les mêmes bulles, de la même taille à tous les zooms.
 */
public final class MondePnj extends ElementRenderer<PnjCarte.Pnj, Object, MondePnj> {
    private MondePnj() {
        super(new Object(), new Fournisseur(), new Lecteur());
    }

    private static boolean inscrit;

    public static boolean inscrire() {
        if (inscrit) return true;
        if (WorldMap.mapElementRenderHandler == null) return false;
        WorldMap.mapElementRenderHandler.add(new MondePnj());
        inscrit = true;
        return true;
    }

    @Override
    public int getOrder() {
        return 90;
    }

    @Override
    public void preRender(ElementRenderInfo info, BufferSource bs, MultiTextureRenderTypeRendererProvider p, boolean ombre) {
        bs.endBatch();
        RenderSystem.disableDepthTest();
    }

    @Override
    public void postRender(ElementRenderInfo info, BufferSource bs, MultiTextureRenderTypeRendererProvider p, boolean ombre) {
        bs.endBatch();
        RenderSystem.enableDepthTest();
    }

    @Override
    public void renderElementShadow(PnjCarte.Pnj e, boolean survol, float echelle, double px, double py, ElementRenderInfo info,
                                    GuiGraphics g, BufferSource bs, MultiTextureRenderTypeRendererProvider p) {
    }

    @Override
    public boolean renderElement(PnjCarte.Pnj e, boolean survol, double profondeur, float echelle, double px, double py,
                                 ElementRenderInfo info, GuiGraphics g, BufferSource bs, MultiTextureRenderTypeRendererProvider p) {
        float a = PnjCarte.fondu(e);
        if (a < 0.03f) return false;
        g.pose().pushPose();
        g.pose().translate(px, py, profondeur);
        float u = 2.2f; // l'échelle des icônes de la grande carte (la tête d'un joueur y fait 30)
        PnjCarte.bulle(g, 0f, 4.5f * u, u, e.etape(), a);
        g.pose().popPose();
        bs.endBatch();
        return true;
    }

    @Override
    public boolean shouldRender(ElementRenderLocation lieu, boolean ombre) {
        return lieu == ElementRenderLocation.WORLD_MAP && !ombre;
    }

    private static final class Fournisseur extends ElementRenderProvider<PnjCarte.Pnj, Object> {
        private Iterator<PnjCarte.Pnj> it = List.<PnjCarte.Pnj>of().iterator();

        @Override
        public void begin(ElementRenderLocation lieu, Object c) {
            List<PnjCarte.Pnj> l = new java.util.ArrayList<>(PnjCarte.liste());
            java.util.Collections.reverse(l);
            it = l.iterator();
        }

        @Override
        public boolean hasNext(ElementRenderLocation lieu, Object c) {
            return it.hasNext();
        }

        @Override
        public PnjCarte.Pnj getNext(ElementRenderLocation lieu, Object c) {
            return it.next();
        }

        @Override
        public void end(ElementRenderLocation lieu, Object c) {
            it = List.<PnjCarte.Pnj>of().iterator();
        }
    }

    private static final class Lecteur extends ElementReader<PnjCarte.Pnj, Object, MondePnj> {
        @Override public boolean isHidden(PnjCarte.Pnj e, Object c) { return false; }
        @Override public double getRenderX(PnjCarte.Pnj e, Object c, float pt) { return e.x(); }
        @Override public double getRenderZ(PnjCarte.Pnj e, Object c, float pt) { return e.z(); }
        @Override public int getInteractionBoxLeft(PnjCarte.Pnj e, Object c, float pt) { return -12; }
        @Override public int getInteractionBoxRight(PnjCarte.Pnj e, Object c, float pt) { return 12; }
        @Override public int getInteractionBoxTop(PnjCarte.Pnj e, Object c, float pt) { return -12; }
        @Override public int getInteractionBoxBottom(PnjCarte.Pnj e, Object c, float pt) { return 12; }
        @Override public int getRenderBoxLeft(PnjCarte.Pnj e, Object c, float pt) { return -14; }
        @Override public int getRenderBoxRight(PnjCarte.Pnj e, Object c, float pt) { return 14; }
        @Override public int getRenderBoxTop(PnjCarte.Pnj e, Object c, float pt) { return -14; }
        @Override public int getRenderBoxBottom(PnjCarte.Pnj e, Object c, float pt) { return 14; }
        @Override public int getLeftSideLength(PnjCarte.Pnj e, Minecraft mc) { return 0; }
        @Override public String getMenuName(PnjCarte.Pnj e) { return ""; }
        @Override public String getFilterName(PnjCarte.Pnj e) { return ""; }
        @Override public int getMenuTextFillLeftPadding(PnjCarte.Pnj e) { return 0; }
        @Override public int getRightClickTitleBackgroundColor(PnjCarte.Pnj e) { return 0; }
        @Override public boolean shouldScaleBoxWithOptionalScale() { return false; }
    }
}
