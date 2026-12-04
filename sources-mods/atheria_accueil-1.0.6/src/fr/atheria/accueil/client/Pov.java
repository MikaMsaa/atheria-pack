package fr.atheria.accueil.client;

import fr.atheria.accueil.AtheriaAccueil;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.util.Mth;
import net.minecraft.world.phys.Vec3;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.client.event.RenderFrameEvent;
import net.neoforged.neoforge.client.event.ViewportEvent;

/**
 * Court plan « POV » (Mika 3/12) : le regard du joueur se tourne vers le chien, l'image se resserre (zoom doux,
 * bandes noires fines), puis le joueur reprend la main en regardant le chien. Les 3,4 s sont jouées côté client.
 */
@EventBusSubscriber(modid = AtheriaAccueil.MODID, value = Dist.CLIENT)
public final class Pov {
    private static final float TOURNER = 1.1f, TENIR = 2.5f, RELACHER = 0.9f;
    private static long debut = -1;
    private static Vec3 cible;
    private static float yaw0, pitch0;

    private Pov() {}

    public static void lancer(double x, double y, double z) {
        var p = Minecraft.getInstance().player;
        if (p == null) return;
        cible = new Vec3(x, y, z);
        yaw0 = p.getYRot();
        pitch0 = p.getXRot();
        debut = System.nanoTime();
    }

    private static float t() { return (System.nanoTime() - debut) / 1e9f; }

    /** 0 = vue normale, 1 = plein zoom. */
    private static float zoom() {
        if (debut < 0) return 0;
        float t = t();
        if (t < TOURNER) return ClientAccueil.lisse(t / TOURNER);
        if (t < TENIR) return 1;
        return 1 - ClientAccueil.lisse((t - TENIR) / RELACHER);
    }

    @SubscribeEvent
    static void image(RenderFrameEvent.Pre e) {
        if (debut < 0) return;
        float t = t();
        if (t > TENIR + RELACHER) { debut = -1; return; }
        var p = Minecraft.getInstance().player;
        if (p == null) { debut = -1; return; }
        if (t > TENIR) return; // le joueur reprend la souris, toujours tourné vers le chien
        Vec3 oeil = p.getEyePosition();
        double dx = cible.x - oeil.x, dy = cible.y - oeil.y, dz = cible.z - oeil.z;
        float yaw = (float) (Mth.atan2(dz, dx) * Mth.RAD_TO_DEG) - 90f;
        float pitch = (float) (-Mth.atan2(dy, Math.sqrt(dx * dx + dz * dz)) * Mth.RAD_TO_DEG);
        float k = t < TOURNER ? ClientAccueil.lisse(t / TOURNER) : 1;
        float y = Mth.rotLerp(k, yaw0, yaw), x = Mth.lerp(k, pitch0, pitch);
        p.setYRot(y); p.setXRot(x);
        p.yRotO = y; p.xRotO = x;
        p.setYHeadRot(y);
    }

    @SubscribeEvent
    static void champ(ViewportEvent.ComputeFov e) {
        float z = zoom();
        if (z > 0) e.setFOV(e.getFOV() * (1 - 0.5f * z));
    }

    /** Bandes noires fines pendant le plan. */
    static void bandes(GuiGraphics g, DeltaTracker dt) {
        // mêmes bandes que les cinématiques Récit 1.1.0 : 9,5 %, entrée 1 s, sortie 0,8 s, lissage 3k² − 2k³
        if (debut < 0) return;
        float t = t();
        float z = t < 1f ? ClientAccueil.lisse(t) : t < TENIR ? 1 : 1 - ClientAccueil.lisse((t - TENIR) / 0.8f);
        if (z <= 0) return;
        int w = g.guiWidth(), h = g.guiHeight(), b = (int) (h * 0.095f * z);
        g.fill(0, 0, w, b, 0xFF000000);
        g.fill(0, h - b, w, h, 0xFF000000);
    }
}
