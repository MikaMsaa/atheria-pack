package fr.atheria.hud;

import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ChatScreen;
import net.minecraft.util.Mth;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.Vec3;
import net.neoforged.neoforge.client.event.RenderLevelStageEvent;
import org.joml.Matrix4f;
import org.joml.Vector4f;

/**
 * Repère de l'étape dans le paysage (1.1.10, bêta du 5/12 : « les joueurs ne lisent pas forcément ce qui est écrit à
 * l'écran, il faut le prendre en compte pour le guidage »). Le losange ambre de la boussole est aussi posé là où se
 * trouve l'étape de quête, vu à travers les murs, avec la distance : on marche vers lui, sans rien lire.
 * Règle « aucun chevauchement » : il ne se dessine que dans le milieu de l'écran (jamais sur la boussole, les barres,
 * les panneaux des bords) ; ailleurs, la boussole fait le travail. Il s'efface à moins de 8 m (la bulle du PNJ prend le
 * relais). Coupure : config/atheria_hud/affichage.txt, ligne « repere=non ».
 */
final class Repere {
    private Repere() {
    }

    private static final Matrix4f PROJ = new Matrix4f(), VUE = new Matrix4f();
    private static Vec3 camera;
    private static long vuA;
    private static float presence;
    private static long avant;
    private static Boolean permis;

    private static boolean permis() {
        if (permis == null) {
            permis = true;
            try {
                var f = net.neoforged.fml.loading.FMLPaths.CONFIGDIR.get().resolve("atheria_hud").resolve("affichage.txt");
                if (java.nio.file.Files.isRegularFile(f))
                    for (String l : java.nio.file.Files.readAllLines(f))
                        if (l.replace(" ", "").equalsIgnoreCase("repere=non")) permis = false;
            } catch (Throwable e) {
                AtheriaHud.LOG.debug("[HUD] repère : {}", e.toString());
            }
        }
        return permis;
    }

    /** Les matrices exactes de l'image en cours (balancement de la marche et champ de vision compris). */
    static void monde(RenderLevelStageEvent ev) {
        if (ev.getStage() != RenderLevelStageEvent.Stage.AFTER_SKY) return;
        PROJ.set(ev.getProjectionMatrix());
        VUE.set(ev.getModelViewMatrix());
        camera = ev.getCamera().getPosition();
        vuA = Dessin.maintenant();
    }

    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.level == null || !permis()) return;
        long t = Dessin.maintenant();
        float pas = Math.min(0.1f, (t - avant) / 1000f);
        avant = t;
        float[] p = null;
        try {
            p = place(g, mc, t);
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] repère : {}", e.toString());
            permis = false;
        }
        presence = Mth.clamp(presence + (p != null ? pas : -pas) / 0.25f, 0f, 1f);
        if (p == null || presence < 0.02f) return;
        float a = Dessin.lisse(presence) * p[2];
        float bat = 0.82f + 0.18f * Mth.sin((t % 100000L) / 1000f * 4.2f);
        Boussole.losange(g, p[0], p[1], 3.6f, a * bat);
        int d = Math.round(p[3]);
        String dist = d >= 1000 ? String.format(java.util.Locale.FRENCH, "%.1f km", d / 1000f) : Math.round(d / 5f) * 5 + " m";
        DA.t(g, DA.NARROW_GRAS, dist, p[0] + 0.5f, p[1] + 7.6f, DA.NOIR, 0.55f * a, 0.62f, 0.5f);
        DA.t(g, DA.NARROW_GRAS, dist, p[0], p[1] + 7f, Dessin.AMBRE, 0.95f * a, 0.62f, 0.5f);
    }

    /** x, y à l'écran, opacité (bords de la zone permise), distance ; rien si le repère ne doit pas se voir. */
    private static float[] place(GuiGraphics g, Minecraft mc, long t) {
        if (camera == null || t - vuA > 500) return null;
        if (mc.options.hideGui || mc.getDebugOverlay().showDebugScreen()) return null;
        if (mc.screen != null && !(mc.screen instanceof ChatScreen)) return null;
        int[] c = Quete.cibleXZ(mc);
        if (c == null) return null;
        double x = c[0] + 0.5, z = c[1] + 0.5;
        double dx = x - mc.player.getX(), dz = z - mc.player.getZ();
        float d = (float) Math.sqrt(dx * dx + dz * dz);
        if (d < 8f) return null;
        // hauteur : le dessus de ce qui s'y trouve si le lieu est chargé, sinon l'horizon du joueur
        double y;
        if (mc.level.hasChunk(c[0] >> 4, c[1] >> 4)) y = mc.level.getHeight(Heightmap.Types.MOTION_BLOCKING, c[0], c[1]) + 2.2;
        else y = camera.y + 1.0;
        Vector4f v = new Vector4f((float) (x - camera.x), (float) (y - camera.y), (float) (z - camera.z), 1f);
        VUE.transform(v);
        PROJ.transform(v);
        if (v.w <= 0.05f) return null; // derrière
        float nx = v.x / v.w, ny = v.y / v.w;
        float L = g.guiWidth(), H = g.guiHeight();
        float sx = (nx * 0.5f + 0.5f) * L, sy = (1f - (ny * 0.5f + 0.5f)) * H;
        // zone permise : le milieu de l'écran, loin de la boussole (haut), des barres (bas) et des panneaux (côtés)
        float g0 = L * 0.2f, d0 = L * 0.8f, h0 = 30f, b0 = H * 0.7f, fondu = 14f;
        if (sx < g0 || sx > d0 || sy < h0 || sy > b0) return null;
        float bord = Math.min(Math.min(sx - g0, d0 - sx), Math.min(sy - h0, b0 - sy));
        float a = Mth.clamp(bord / fondu, 0f, 1f) * Mth.clamp((d - 8f) / 6f, 0f, 1f);
        // jamais sur le viseur : presque effacé quand on regarde droit dessus
        float viseur = (float) Math.hypot(sx - L / 2f, sy - H / 2f);
        a *= 0.25f + 0.75f * Mth.clamp((viseur - 6f) / 10f, 0f, 1f);
        return new float[]{sx, sy, a, d};
    }
}
