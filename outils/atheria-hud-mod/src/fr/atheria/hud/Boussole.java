package fr.atheria.hud;

import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ChatScreen;
import net.minecraft.util.Mth;

/**
 * Boussole du HUD (bêta du 5/12, Mika : « les bêta-testeurs sont encore assez perdus en rejoignant le serveur, peut-être
 * rajouter une boussole sur le HUD » ; « les joueurs ne lisent pas forcément ce qui est écrit à l'écran »).
 * Un ruban fin tout en haut au centre : les points cardinaux défilent avec le regard, et un losange ambre montre la
 * direction de l'étape de quête en cours, avec sa distance. Aucun texte à lire : on tourne jusqu'à mettre le losange au
 * milieu, puis on avance. Si l'étape est derrière, un chevron au bord du ruban dit de quel côté tourner.
 * Règle « aucun chevauchement » : le ruban tient dans les 18 premiers pixels ; l'infobulle de Jade est descendue
 * d'autant (config/jade/jade.json) et le ruban s'efface tant qu'une barre de boss est affichée (elle prend sa place).
 * Coupure : config/atheria_hud/affichage.txt, ligne « boussole=non ».
 */
final class Boussole {
    private Boussole() {
    }

    private static final String[] LETTRES = {"S", "SO", "O", "NO", "N", "NE", "E", "SE"}; // lacet 0 = sud, 90 = ouest
    private static float presence;
    private static long avant;
    private static Boolean permise;

    private static boolean permise() {
        if (permise == null) {
            permise = true;
            try {
                var f = net.neoforged.fml.loading.FMLPaths.CONFIGDIR.get().resolve("atheria_hud").resolve("affichage.txt");
                if (java.nio.file.Files.isRegularFile(f))
                    for (String l : java.nio.file.Files.readAllLines(f))
                        if (l.replace(" ", "").equalsIgnoreCase("boussole=non")) permise = false;
            } catch (Throwable e) {
                AtheriaHud.LOG.debug("[HUD] boussole : {}", e.toString());
            }
        }
        return permise;
    }

    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.level == null || !permise()) return;
        long t = Dessin.maintenant();
        float pas = Math.min(0.1f, (t - avant) / 1000f);
        avant = t;
        boolean voulu = !mc.options.hideGui && (mc.screen == null || mc.screen instanceof ChatScreen)
                && !mc.getDebugOverlay().showDebugScreen() && Disposition.barresBoss() == 0;
        presence = Mth.clamp(presence + (voulu ? pas : -pas) / 0.3f, 0f, 1f);
        if (presence < 0.02f) return;
        try {
            ruban(g, mc, dt.getGameTimeDeltaPartialTick(true), Dessin.lisse(presence));
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] boussole : {}", e.toString());
            permise = false;
        }
    }

    private static void ruban(GuiGraphics g, Minecraft mc, float pt, float a) {
        int L = g.guiWidth();
        float demi = Math.min(96f, L * 0.2f);       // demi-largeur du ruban, pour 90° de chaque côté
        float ppd = demi / 90f, cx = L / 2f, y = 3f;
        float lacet = Mth.wrapDegrees(mc.gameRenderer.getMainCamera().getYRot());
        // graduations tous les 15°, lettres tous les 45°
        for (int k = 0; k < 24; k++) {
            float ecart = Mth.wrapDegrees(k * 15f - lacet);
            if (Math.abs(ecart) > 90f) continue;
            float x = cx + ecart * ppd, bord = bord(ecart);
            boolean lettre = k % 3 == 0, cardinal = k % 6 == 0;
            if (lettre) {
                String s = LETTRES[k / 3];
                float e = cardinal ? 0.9f : 0.62f;
                DA.t(g, DA.NARROW_GRAS, s, x + 0.5f, y + (cardinal ? 5f : 6.6f) + 0.6f, DA.NOIR, 0.55f * a * bord, e, 0.5f);
                DA.t(g, DA.NARROW_GRAS, s, x, y + (cardinal ? 5f : 6.6f), "N".equals(s) ? Dessin.ROUGE : DA.PAPIER, (cardinal ? 0.95f : 0.7f) * a * bord, e, 0.5f);
            }
            float h = lettre ? 3.5f : 2f;
            DA.rect(g, x - 0.5f + 0.5f, y + 0.5f, 1f, h, DA.NOIR, 0.45f * a * bord);
            DA.rect(g, x - 0.5f, y, 1f, h, DA.PAPIER, (lettre ? 0.9f : 0.55f) * a * bord);
        }
        // le milieu : là où l'on regarde
        DA.rect(g, cx - 0.5f, y - 2f, 1f, 2f, DA.PAPIER, 0.9f * a);
        int[] c = Quete.cibleXZ(mc);
        pnj(g, mc, c, cx, ppd, lacet, a);
        // l'étape de quête
        if (c == null) return;
        double dx = c[0] + 0.5 - mc.player.getX(), dz = c[1] + 0.5 - mc.player.getZ();
        double d = Math.sqrt(dx * dx + dz * dz);
        if (d < 6) return; // on y est
        float cap = (float) (Mth.atan2(-dx, dz) * 180 / Math.PI);
        float ecart = Mth.wrapDegrees(cap - lacet);
        float bat = 0.82f + 0.18f * Mth.sin(t() * 4.2f);
        String dist = d >= 1000 ? String.format(java.util.Locale.FRENCH, "%.1f km", d / 1000) : Math.round(d / 5) * 5 + " m";
        if (Math.abs(ecart) <= 84f) {
            float x = cx + ecart * ppd;
            losange(g, x, y + 1.8f, 3.3f, a * bat);
            DA.t(g, DA.NARROW_GRAS, dist, x + 0.5f, y + 14.6f, DA.NOIR, 0.55f * a, 0.62f, 0.5f);
            DA.t(g, DA.NARROW_GRAS, dist, x, y + 14f, Dessin.AMBRE, 0.95f * a, 0.62f, 0.5f);
        } else {
            // derrière : chevron au bord, du côté où tourner
            float s = ecart > 0 ? 1f : -1f, x = cx + s * (demi + 7f), ym = y + 3f;
            for (int p = 0; p < 2; p++) {
                float o = p == 0 ? 0.6f : 0f;
                int rgb = p == 0 ? DA.NOIR : Dessin.AMBRE;
                float al = (p == 0 ? 0.5f : 1f) * a * bat;
                DA.trait(g, x - s * 2.5f + o, ym - 3.5f + o, x + s * 1.5f + o, ym + o, 1.4f, rgb, al);
                DA.trait(g, x + s * 1.5f + o, ym + o, x - s * 2.5f + o, ym + 3.5f + o, 1.4f, rgb, al);
            }
            DA.t(g, DA.NARROW_GRAS, dist, x + 0.5f, y + 9.6f, DA.NOIR, 0.55f * a, 0.62f, 0.5f);
            DA.t(g, DA.NARROW_GRAS, dist, x, y + 9f, Dessin.AMBRE, 0.95f * a, 0.62f, 0.5f);
        }
    }

    /**
     * 1.1.12 (Mika, 6/12) : les PNJ à qui l'on peut parler, à moins de 80 m, en petites bulles sur la ligne des
     * graduations (au-dessus des lettres, jamais sur la distance de l'étape). Le PNJ de l'étape n'a pas de bulle ici : le
     * losange ambre le montre déjà. Deux bulles qui se toucheraient n'en font qu'une (la plus proche).
     */
    private static void pnj(GuiGraphics g, Minecraft mc, int[] c, float cx, float ppd, float lacet, float a) {
        var l = PnjCarte.liste();
        if (l.isEmpty()) return;
        double px = mc.player.getX(), pz = mc.player.getZ();
        float losange = Float.NaN;
        if (c != null) {
            double dx = c[0] + 0.5 - px, dz = c[1] + 0.5 - pz;
            float e = Mth.wrapDegrees((float) (Mth.atan2(-dx, dz) * 180 / Math.PI) - lacet);
            if (Math.abs(e) <= 84f && dx * dx + dz * dz >= 36) losange = cx + e * ppd;
        }
        float[] faits = new float[l.size()];
        int n = 0;
        suivant:
        for (PnjCarte.Pnj p : l) {
            if (p.etape() || p.distance() < 2.5) continue; // l'étape a son losange ; collé au PNJ, la bulle de sa tête suffit
            float e = Mth.wrapDegrees((float) (Mth.atan2(-(p.x() - px), p.z() - pz) * 180 / Math.PI) - lacet);
            if (Math.abs(e) > 84f) continue;
            float x = cx + e * ppd;
            if (!Float.isNaN(losange) && Math.abs(x - losange) < 9f) continue;
            for (int i = 0; i < n; i++) if (Math.abs(faits[i] - x) < 9f) continue suivant;
            faits[n++] = x;
            float al = a * bord(e) * PnjCarte.fondu(p) * (p.distance() < 40 ? 1f : 0.8f);
            PnjCarte.bulle(g, x, 7.4f, 0.72f, false, al); // pointe sur les graduations, haut à 1 px du bord
        }
    }

    private static float t() {
        return (Dessin.maintenant() % 100000L) / 1000f;
    }

    /** Les graduations s'effacent vers les bords du ruban. */
    private static float bord(float ecart) {
        return Mth.clamp((90f - Math.abs(ecart)) / 22f, 0f, 1f);
    }

    static void losange(GuiGraphics g, float cx, float cy, float r, float a) {
        for (int p = 0; p < 2; p++) {
            float rr = p == 0 ? r + 1f : r;
            g.pose().pushPose();
            g.pose().translate(cx, cy, 0);
            g.pose().mulPose(com.mojang.math.Axis.ZP.rotationDegrees(45f));
            DA.rect(g, -rr * 0.7f, -rr * 0.7f, rr * 1.4f, rr * 1.4f, p == 0 ? DA.NOIR : Dessin.AMBRE, (p == 0 ? 0.6f : 1f) * a);
            g.pose().popPose();
        }
    }
}
