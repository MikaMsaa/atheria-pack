package fr.atheria.hud;

import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;

import java.util.ArrayList;
import java.util.List;

/**
 * Aide de conduite : les touches propres à l'engin, sans fond, dans les deux coins bas de l'écran, de part et d'autre de
 * la barre d'objets. ZQSD n'est pas rappelé (tout le monde le connaît, Mika 24/11). Les touches sont dessinées comme de
 * vraies touches de clavier. Affichées tant que le joueur est aux commandes (retours des testeurs du 25/11 : « les
 * touches doivent rester à l'écran »), effacées à la descente ; F4 garde le détail.
 * Au-dessus des touches de gauche, sans fond non plus (Mika 1/12) : la vitesse en chiffres et une fine jauge d'essence.
 */
final class Conduite {
    private Conduite() {
    }

    private record Item(String[] touches, String action) {
        static Item de(String action, String... touches) {
            return new Item(touches, action);
        }
    }

    private record Engin(List<Item> gauche, List<Item> droite) {
    }

    private static final Item DETAILS = Item.de("Détails", "F4");
    private static final Engin VOITURE = new Engin(
            List.of(Item.de("Frein à main", "N"), Item.de("Phares", "G"), Item.de("Klaxon", "H")),
            List.of(Item.de("Vue", "X"), Item.de("Tableau de bord", "U"), DETAILS));
    private static final Engin AVION = new Engin(
            List.of(Item.de("Gaz", "↑", "↓"), Item.de("Lacet", "←", "→"), Item.de("Volets", "H", "O"), Item.de("Frein", "G")),
            List.of(Item.de("Frein à main", "N"), Item.de("Vue", "X"), Item.de("Tableau de bord", "U"), DETAILS));
    private static final Engin HELICO = new Engin(
            List.of(Item.de("Monter / descendre", "↑", "↓"), Item.de("Tourner", "←", "→"), Item.de("Stabiliser", "I")),
            List.of(Item.de("Vue", "X"), Item.de("Tableau de bord", "U"), DETAILS));

    private static Engin engin;
    private static long debut, fin = -1;

    private static long maintenant() {
        return Dessin.maintenant();
    }

    static void poser(String genre) {
        Engin e = genre == null ? null : switch (genre) {
            case "avion" -> AVION;
            case "helico" -> HELICO;
            default -> VOITURE;
        };
        if (e == null) {
            if (engin != null && fin < 0) fin = maintenant();
            return;
        }
        engin = e;
        debut = maintenant();
        fin = -1;
    }

    static void effacer() {
        engin = null;
    }

    static void tick() {
        if (engin != null) mesurer();
        if (engin != null && fin > 0 && maintenant() - fin > 600) engin = null;
    }

    // ------------------------------------------------------------------ dessin
    private static final int TH = 10; // hauteur d'une touche
    private static final int LIGNE = 14; // hauteur d'une rangée
    private static final int ECART = 9; // écart entre deux éléments d'une rangée

    /** Haut des touches du coin gauche à l'image en cours (la hauteur de l'écran s'il n'y en a pas). */
    static float hautGauche = Float.MAX_VALUE;
    /** Haut des touches de droite (la radio s'arrête au-dessus) ; la hauteur de l'écran s'il n'y en a pas. */
    static float hautDroite = Float.MAX_VALUE;
    /** Marge à gauche : l'icône de Simple Voice Chat (hud_icon_pos_x = 16, 16 px) est dans le coin en bas à gauche. */
    private static final int MARGE_VOIX = 36;

    // ------------------------------------------------------------------ vitesse et carburant (B4 v2 validée)
    private static double px, pz, py;
    private static boolean pos0;
    private static float vitesse, essence = -1;

    /** Vitesse mesurée au tick (déplacement du siège), carburant lu sur le véhicule MTS par réflexion. */
    private static void mesurer() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null) return;
        if (demoV >= 0) { vitesse = demoV; essence = demoE; return; }
        // 1.1.8 : la vitesse se lit sur le véhicule lui-même (déplacement entre deux ticks). La position du joueur assis
        // ne bougeait pas toujours d'un tick à l'autre côté client : le compteur restait à 0 en roulant.
        float vv = vitesseVehicule(mc.player.getVehicle());
        double x = mc.player.getX(), y = mc.player.getY(), z = mc.player.getZ();
        if (vv >= 0) {
            if (vv < 400) vitesse += (vv - vitesse) * 0.25f;
        } else if (pos0) {
            double d = Math.sqrt((x - px) * (x - px) + (y - py) * (y - py) + (z - pz) * (z - pz));
            float v = (float) (d * 20 * 3.6);
            if (v < 400) vitesse += (v - vitesse) * 0.25f;
        }
        if (vitesse < 0.5f) vitesse = 0;
        px = x; py = y; pz = z; pos0 = true;
        essence = carburant(mc.player.getVehicle());
    }

    private static float demoV = -1, demoE;

    static void demo(float v, float e) { demoV = v; demoE = e; vitesse = v; essence = e; }

    private static Object champ(Object o, String nom) throws Exception {
        for (Class<?> c = o.getClass(); c != null; c = c.getSuperclass()) {
            try {
                var f = c.getDeclaredField(nom);
                f.setAccessible(true);
                return f.get(o);
            } catch (NoSuchFieldException ignore) {
            }
        }
        return null;
    }

    /** Vitesse en km/h lue sur le véhicule MTS (position et position du tick d'avant), -1 si on ne peut pas la lire. */
    private static float vitesseVehicule(Object siege) {
        if (siege == null) return -1;
        try {
            Object e = champ(siege, "entity");
            Object v = e == null ? null : champ(e, "vehicleOn");
            Object a = v == null ? null : champ(v, "position"), b = v == null ? null : champ(v, "prevPosition");
            if (a == null || b == null) return -1;
            double dx = nombre(a, "x") - nombre(b, "x"), dy = nombre(a, "y") - nombre(b, "y"), dz = nombre(a, "z") - nombre(b, "z");
            return (float) (Math.sqrt(dx * dx + dy * dy + dz * dz) * 20 * 3.6);
        } catch (Throwable x) {
            return -1;
        }
    }

    private static double nombre(Object o, String nom) throws Exception {
        return ((Number) champ(o, nom)).doubleValue();
    }

    private static float carburant(Object siege) {
        if (siege == null) return -1;
        try {
            Object e = champ(siege, "entity");
            Object v = e == null ? null : champ(e, "vehicleOn");
            Object r = v == null ? null : champ(v, "fuelTank");
            if (r == null) return -1;
            double n = (double) r.getClass().getMethod("getFluidLevel").invoke(r);
            int max = (int) r.getClass().getMethod("getMaxLevel").invoke(r);
            return max <= 0 ? -1 : (float) Math.max(0, Math.min(1, n / max));
        } catch (Throwable x) {
            return -1;
        }
    }


    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        hautGauche = Float.MAX_VALUE;
        hautDroite = Float.MAX_VALUE;
        if (engin == null || mc.player == null || mc.options.hideGui || mc.screen != null) return;
        long t = maintenant();
        float age = (t - debut) / 1000f;
        float entree = Dessin.lisse(age / 0.5f);
        float sortie = fin > 0 ? 1f - Dessin.lisse((t - fin) / 500f) : 1f;
        float a = entree * sortie;
        if (a < 0.02f) return;
        int L = g.guiWidth(), H = g.guiHeight();
        int place = (L - 182) / 2 - 34; // place libre de chaque côté de la barre d'objets, main gauche et indicateur d'attaque compris
        int mts = Disposition.mtsLargeur(L);
        if (mts > 0) place = (L - mts) / 2 - 10; // au volant, le tableau de bord MTS remplace la barre d'objets
        float glisse = (1f - entree * sortie) * 6f;
        try {
            // le chat reste à sa place d'origine (bas à H - 40) : tout tient dessous, sur deux rangées (trois au volant
            // d'un MTS, le chat est alors remonté au-dessus du tableau de bord). À gauche : le compteur, puis les touches ;
            // le détecteur d'air, s'il est là, garde sa place contre la barre d'objets ; le reste des touches va à droite.
            float bas = H - 5 + glisse;
            float sw = tableau(g, MARGE_VOIX, bas, a);
            float xk = MARGE_VOIX + sw + 10;
            int pg = (int) (place + 6 - xk - (Air.visible() ? Air.LARGEUR + 8 : 0));
            List<Item> gauche = new ArrayList<>(engin.gauche()), droite = new ArrayList<>(engin.droite());
            int max = mts > 0 ? 3 : 2;
            while (!gauche.isEmpty() && (pg < 40 || rangees(gauche, pg) > max)) droite.add(0, gauche.remove(gauche.size() - 1));
            float hg = gauche.isEmpty() ? Float.MAX_VALUE : coin(g, gauche, xk, bas, pg, false, a);
            hautGauche = Math.min(hg, bas - 30);
            hautDroite = coin(g, droite, L - 6, bas, place, true, a);
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] aide de conduite : {}", e.toString());
            engin = null;
        }
    }

    /**
     * La vitesse et l'essence sur une ligne, posée sur « bas » : grands chiffres blancs, « km/h », puis une petite pompe et
     * huit segments ambre (rouges et clignotants sous 15 %). Rend le haut de la ligne.
     */
    private static float tableau(GuiGraphics g, float x, float bas, float a) {
        // deux rangées, comme les touches : la vitesse en haut, l'essence dessous ; rend la largeur du bloc
        float y = bas - 28;
        String v = String.valueOf(Math.round(vitesse));
        Dessin.ecrit(g, Dessin.TEXTE, v, x, y + 1, 0xF2EEE4, a, 1.6f, false);
        float xv = x + Dessin.largeur(Dessin.TEXTE, v) * 1.6f + 2;
        Dessin.ecrit(g, Dessin.TEXTE, "km/h", xv, y + 7.5f, 0xC9C4B8, a, 0.8f, false);
        float w = xv + Dessin.largeur(Dessin.TEXTE, "km/h") * 0.8f - x;
        if (essence >= 0) {
            boolean reserve = essence < 0.15f;
            int c = reserve ? 0xD8402F : 0xE8A317;
            float ca = a * (reserve && (maintenant() / 300) % 2 == 0 ? 0.35f : 1f);
            float py0 = y + 17;
            // la pompe : corps, vitre, pistolet
            DA.rect(g, x + 0.5f, py0 + 0.5f, 5, 7, 0x000000, 0.45f * a);
            DA.rect(g, x, py0, 5, 7, 0xF2EEE4, a);
            DA.rect(g, x + 1, py0 + 1, 3, 2, 0x2A2D30, a);
            DA.rect(g, x + 5, py0 + 1, 1.5f, 1, 0xF2EEE4, a);
            DA.rect(g, x + 6, py0 + 1, 1, 4, 0xF2EEE4, a);
            float sx = x + 10;
            for (int i = 0; i < 8; i++) {
                boolean plein = essence * 8 > i + 0.25f;
                DA.rect(g, sx + i * 4 + 0.5f, py0 + 2.5f, 3, 3, 0x000000, 0.4f * a);
                DA.rect(g, sx + i * 4, py0 + 2, 3, 3, plein ? c : 0xF2EEE4, plein ? ca : 0.25f * a);
            }
            w = Math.max(w, 10 + 32);
        }
        return w;
    }

    private static int largeurTouche(Font f, String s) {
        return Math.max(TH, Dessin.largeur(Dessin.TEXTE, s) + 5);
    }

    private static int largeur(Font f, Item it) {
        int w = 0;
        for (String s : it.touches()) w += largeurTouche(f, s) + 1;
        return w + 3 + Dessin.largeur(Dessin.TEXTE, it.action());
    }

    private static int rangees(List<Item> items, int place) {
        Font f = Minecraft.getInstance().font;
        int n = 0, w = 0;
        for (Item it : items) {
            int l = largeur(f, it);
            if (n == 0 || w + ECART + l > place) {
                n++;
                w = l;
            } else w += ECART + l;
        }
        return n;
    }

    /** Range les éléments en rangées qui tiennent dans « place », la dernière rangée posée sur le bas de l'écran. */
    private static float coin(GuiGraphics g, List<Item> items, float x0, float bas, int place, boolean droite, float a) {
        Font f = Minecraft.getInstance().font;
        List<List<Item>> rangees = new ArrayList<>();
        List<Item> r = new ArrayList<>();
        int w = 0;
        for (Item it : items) {
            int l = largeur(f, it);
            if (!r.isEmpty() && w + ECART + l > place) {
                rangees.add(r);
                r = new ArrayList<>();
                w = 0;
            }
            w += (r.isEmpty() ? 0 : ECART) + l;
            r.add(it);
        }
        if (!r.isEmpty()) rangees.add(r);
        float y = bas - rangees.size() * LIGNE;
        float haut = rangees.isEmpty() ? Float.MAX_VALUE : y - 2;
        for (List<Item> rg : rangees) {
            int lr = -ECART;
            for (Item it : rg) lr += ECART + largeur(f, it);
            float x = droite ? x0 - lr : x0;
            for (Item it : rg) {
                element(g, f, it, Math.round(x), Math.round(y), a);
                x += largeur(f, it) + ECART;
            }
            y += LIGNE;
        }
        return haut;
    }

    private static void element(GuiGraphics g, Font f, Item it, int x, int y, float a) {
        for (String s : it.touches()) {
            int tw = largeurTouche(f, s);
            Dessin.touche(g, x, y, tw, TH, 0.9f * a);
            g.drawString(f, Dessin.en(Dessin.TEXTE, s), x + (tw - Dessin.largeur(Dessin.TEXTE, s)) / 2 + 1, y, Dessin.argb(0xF2EEE4, a), false);
            x += tw + 1;
        }
        Dessin.ecrit(g, Dessin.TEXTE, it.action(), x + 2, y + 0.5f, 0xF2EEE4, a, 1f, false);
    }
}
