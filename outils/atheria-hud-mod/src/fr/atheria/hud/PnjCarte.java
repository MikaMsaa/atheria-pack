package fr.atheria.hud;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.Entity;

import java.util.ArrayList;
import java.util.List;

/**
 * PNJ à qui l'on peut parler, sur la boussole, la minicarte et la grande carte (Mika, 6/12 : « pour plus
 * d'accessibilité, rendre les PNJ avec qui on peut interagir visibles sur la world map et la minimap quand on est aux
 * alentours, pareil sur la boussole en haut au milieu »).
 * Le serveur (kubejs/server_scripts/atheria_pnj_parler.js) envoie toutes les 2 s, avec la liste « parler », la position
 * des PNJ à dialogue à moins de {@link #RAYON} blocs (champ « pos » : id:x:z,id:x:z...). Quand le PNJ est chargé chez le
 * client, on suit sa vraie position ; sinon celle du serveur. Sans message du serveur depuis 8 s, plus rien n'est montré.
 * Même icône partout, sans texte : une petite bulle papier à trois points, comme celle qui flotte au-dessus de leur tête ;
 * ambre pour le PNJ de l'étape de quête en cours.
 * Coupure : config/atheria_hud/affichage.txt, ligne « pnj_carte=non ».
 */
public final class PnjCarte {
    private PnjCarte() {
    }

    /** Rayon d'envoi du serveur (blocs, à plat). */
    public static final int RAYON = 80;

    public record Pnj(int id, double x, double z, double distance, boolean etape) {
    }

    private record Recu(int id, double x, double z) {
    }

    private static List<Recu> recus = List.of();
    private static long recu;
    private static Boolean permise;
    // la liste du moment, refaite au plus une fois par image (boussole, minicarte et carte la lisent)
    private static List<Pnj> cache = List.of();
    private static long cacheImage = -1;

    static boolean permise() {
        if (permise == null) {
            permise = true;
            try {
                var f = net.neoforged.fml.loading.FMLPaths.CONFIGDIR.get().resolve("atheria_hud").resolve("affichage.txt");
                if (java.nio.file.Files.isRegularFile(f))
                    for (String l : java.nio.file.Files.readAllLines(f))
                        if (l.replace(" ", "").equalsIgnoreCase("pnj_carte=non")) permise = false;
            } catch (Throwable e) {
                AtheriaHud.LOG.debug("[HUD] pnj carte : {}", e.toString());
            }
        }
        return permise;
    }

    /** « id:x:z,id:x:z » (positions arrondies au bloc). Une entrée mal formée est ignorée, pas le reste. */
    static void recevoir(String s) {
        List<Recu> l = new ArrayList<>();
        if (s != null && !s.isEmpty())
            for (String p : s.split(",")) {
                String[] c = p.split(":");
                if (c.length != 3) continue;
                try {
                    l.add(new Recu(Integer.parseInt(c[0].trim()), Double.parseDouble(c[1].trim()), Double.parseDouble(c[2].trim())));
                } catch (NumberFormatException ignored) {
                }
            }
        recus = l;
        recu = Dessin.maintenant();
        cacheImage = -1;
    }

    static void tout() {
        recus = List.of();
        cache = List.of();
        cacheImage = -1;
    }

    /** Les PNJ à montrer maintenant, du plus proche au plus loin. Jamais null. */
    public static List<Pnj> liste() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.level == null || recus.isEmpty() || !permise()) return List.of();
        if (Dessin.maintenant() - recu > 8000) { // le serveur ne dit plus rien : on n'invente pas
            tout();
            return List.of();
        }
        long image = mc.getFrameTimeNs();
        if (image == cacheImage) return cache;
        float pt = mc.getTimer().getGameTimeDeltaPartialTick(true);
        int[] c = Quete.cibleXZ(mc);
        double px = Mth.lerp(pt, mc.player.xo, mc.player.getX()), pz = Mth.lerp(pt, mc.player.zo, mc.player.getZ());
        List<Pnj> l = new ArrayList<>(recus.size());
        for (Recu r : recus) {
            double x = r.x(), z = r.z();
            Entity e = mc.level.getEntity(r.id());
            if (e != null) {
                if (!e.isAlive()) continue;
                x = Mth.lerp(pt, e.xo, e.getX());
                z = Mth.lerp(pt, e.zo, e.getZ());
            }
            double d = Math.hypot(x - px, z - pz);
            if (d > RAYON + 8) continue;
            boolean etape = c != null && Math.abs(x - c[0] - 0.5) < 5 && Math.abs(z - c[1] - 0.5) < 5;
            l.add(new Pnj(r.id(), x, z, d, etape));
        }
        l.sort((a, b) -> Double.compare(a.distance(), b.distance()));
        cache = l;
        cacheImage = image;
        return l;
    }

    /** Fondu vers le bord du rayon : un PNJ qui sort du rayon s'efface au lieu de disparaître d'un coup. */
    public static float fondu(Pnj p) {
        return Mth.clamp((float) (RAYON + 8 - p.distance()) / 16f, 0f, 1f);
    }

    /**
     * La bulle, pointe en (x, y), « u » pixels par unité (11 x 9 unités en tout). Contour sombre, fond papier (ambre pour
     * l'étape), trois points. Dessinée par rectangles : nette à toutes les tailles, de jour comme de nuit.
     */
    public static void bulle(GuiGraphics g, float x, float y, float u, boolean etape, float a) {
        if (a < 0.02f) return;
        int fond = etape ? Dessin.AMBRE : DA.PAPIER;
        // ombre portée légère, puis contour
        DA.rect(g, x - 5.5f * u + 0.6f * u, y - 9f * u + 0.6f * u, 11f * u, 7f * u, DA.NOIR, 0.35f * a);
        DA.rect(g, x - 5.5f * u, y - 9f * u, 11f * u, 7f * u, DA.NOIR, 0.9f * a);
        DA.rect(g, x - 2f * u, y - 2.2f * u, 4f * u, 1.4f * u, DA.NOIR, 0.9f * a);
        DA.rect(g, x - 1f * u, y - 1f * u, 2f * u, 1f * u, DA.NOIR, 0.9f * a);
        // fond
        DA.rect(g, x - 4.5f * u, y - 8f * u, 9f * u, 5f * u, fond, a);
        DA.rect(g, x - 1f * u, y - 3.1f * u, 2f * u, 1.3f * u, fond, a);
        // les trois points
        for (int n = -1; n <= 1; n++) DA.rect(g, x + n * 2.6f * u - 0.7f * u, y - 6.2f * u, 1.4f * u, 1.4f * u, DA.NOIR, a);
    }
}
