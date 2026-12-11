package fr.atheria.hud;

import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ChatScreen;
import net.minecraft.util.Mth;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

/**
 * Repère de direction des bruits (Mika 24/11) : quand un tir, une explosion, un moteur ou un siphon attire les infectés,
 * les joueurs qui l'entendent voient une petite flèche autour du viseur, tournée vers la source. Elle suit la tête du
 * joueur et s'efface en trois secondes. Autour du viseur seulement : la colonne du centre s'arrête au-dessus.
 */
final class Bruit {
    private Bruit() {
    }

    private record Source(double x, double z, String genre, int n, long debut) {
    }

    private static final List<Source> SOURCES = new ArrayList<>();
    private static final float DUREE = 3.2f;
    static final float RAYON = 22;
    /** Distance maximale du viseur occupée par un repère (pointe du chevron, explosion, à l'arrivée). */
    static final float PORTEE = RAYON * 1.15f * 1.15f * 1.41f;

    static void recevoir(double x, double z, String genre, int n) {
        long t = Dessin.maintenant();
        // le même bruit qui continue (moteur) relance son repère au lieu d'en ajouter un
        SOURCES.removeIf(s -> Math.hypot(s.x() - x, s.z() - z) < 8);
        while (SOURCES.size() >= 4) SOURCES.remove(0);
        SOURCES.add(new Source(x, z, genre == null ? "tir" : genre, n, t));
    }

    static void tout() {
        SOURCES.clear();
    }

    private static int couleur(String g) {
        return switch (g) {
            case "explosion" -> Dessin.ROUGE;
            case "moteur" -> 0xC8B8A0;
            case "siphon" -> 0x9CC8D8;
            default -> Dessin.AMBRE;
        };
    }

    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (SOURCES.isEmpty() || mc.player == null || mc.options.hideGui) return;
        if (mc.screen != null && !(mc.screen instanceof ChatScreen)) return;
        long t = Dessin.maintenant();
        float cx = g.guiWidth() / 2f, cy = g.guiHeight() / 2f;
        float yaw = mc.player.getViewYRot(dt.getGameTimeDeltaPartialTick(true));
        try {
            for (Iterator<Source> it = SOURCES.iterator(); it.hasNext(); ) {
                Source s = it.next();
                float age = (t - s.debut()) / 1000f;
                if (age > DUREE) {
                    it.remove();
                    continue;
                }
                float a = Dessin.lisse(age / 0.15f) * (1f - Dessin.lisse((age - DUREE + 1.2f) / 1.2f));
                // angle de la source par rapport au regard : 0 devant (en haut), 90 à droite
                double dx = s.x() - mc.player.getX(), dz = s.z() - mc.player.getZ();
                float cap = (float) (Mth.atan2(dz, dx) * 180 / Math.PI) - 90f;
                float ang = Mth.wrapDegrees(cap - yaw);
                float rad = (float) Math.toRadians(ang);
                float k = s.genre().equals("explosion") ? 1.15f : 1f;
                // l'onde : un petit battement à l'arrivée
                float onde = 1f + (1f - Dessin.lisse(age / 0.35f)) * 0.15f;
                repere(g, cx, cy, rad, RAYON * onde * k, couleur(s.genre()), 0.95f * a);
            }
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] repère de bruit : {}", e.toString());
            SOURCES.clear();
        }
    }

    private static final net.minecraft.resources.ResourceLocation TEXTURE = AtheriaHud.rl("textures/gui/bruit.png");

    /** Arc et chevron (texture adoucie), tournés vers « rad » (0 en haut, sens horaire), à « r » du viseur. */
    private static void repere(GuiGraphics g, float cx, float cy, float rad, float r, int rgb, float a) {
        float d = r / 0.42f;
        g.pose().pushPose();
        g.pose().translate(cx, cy, 0);
        g.pose().mulPose(com.mojang.math.Axis.ZP.rotation(rad));
        Dessin.texture(g, TEXTURE, -d / 2f, -0.62f * d, d, d, (rgb >> 16 & 255) / 255f, (rgb >> 8 & 255) / 255f, (rgb & 255) / 255f, a);
        g.pose().popPose();
    }
}
