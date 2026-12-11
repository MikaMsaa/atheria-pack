package fr.atheria.hud;

import com.mojang.blaze3d.platform.NativeImage;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.resources.ResourceLocation;

import java.util.Random;

/**
 * Le papier kraft du carnet du survivant, vieilli : fibres, taches d'humidité, rond de tasse, trace de doigt sale,
 * piqûres de rousseur sur les bords, pli, et sur une page de temps en temps deux gouttes de sang séché.
 * Quatre feuilles différentes, développées une fois (texture de 2 px par unité de page) ; les taches restent
 * claires et surtout dans les marges pour que l'écriture reste lisible.
 */
final class Papeterie {
    private Papeterie() {
    }

    static final int L = 300, H = 375, VARIANTES = 4;
    private static final ResourceLocation[] FEUILLES = new ResourceLocation[VARIANTES];
    private static final boolean[] ESSAYE = new boolean[VARIANTES];

    /** La feuille n (selon le numéro de page), ou null si elle n'a pas pu être fabriquée. */
    static ResourceLocation feuille(int n) {
        int v = Math.floorMod(n * 7 + 3, VARIANTES);
        if (!ESSAYE[v]) {
            ESSAYE[v] = true;
            try {
                NativeImage im = fabriquer(v);
                DynamicTexture t = new DynamicTexture(im);
                t.setFilter(true, false);
                FEUILLES[v] = AtheriaHud.rl("carnet/kraft_" + v);
                Minecraft.getInstance().getTextureManager().register(FEUILLES[v], t);
            } catch (RuntimeException err) {
                AtheriaHud.LOG.debug("[HUD] papier kraft : {}", err.toString());
            }
        }
        return FEUILLES[v];
    }

    private static NativeImage fabriquer(int v) {
        Random rnd = new Random(0xA7E1A + v * 977L);
        float[] r = new float[L * H], g = new float[L * H], b = new float[L * H];
        float[] bruit = nuage(rnd, 6), bruit2 = nuage(rnd, 23);
        for (int y = 0; y < H; y++) {
            for (int x = 0; x < L; x++) {
                int i = y * L + x;
                // kraft de base, marbrures larges et fines
                float m = 1f + (bruit[i] - 0.5f) * 0.10f + (bruit2[i] - 0.5f) * 0.05f + (rnd.nextFloat() - 0.5f) * 0.035f;
                r[i] = 0.785f * m;
                g[i] = 0.655f * m;
                b[i] = 0.478f * m;
                // bords plus sombres et roussis
                float dx = Math.min(x, L - 1 - x) / (float) L, dy = Math.min(y, H - 1 - y) / (float) H;
                float bord = Math.max(0, 1f - Math.min(dx, dy) / 0.06f);
                float t = bord * bord * 0.22f;
                r[i] *= 1 - t * 0.8f;
                g[i] *= 1 - t;
                b[i] *= 1 - t * 1.25f;
            }
        }
        // fibres claires et sombres
        for (int k = 0; k < 900; k++) {
            int x = rnd.nextInt(L), y = rnd.nextInt(H), l = 2 + rnd.nextInt(6);
            float s = rnd.nextBoolean() ? 1.07f : 0.92f;
            double ang = rnd.nextDouble() * Math.PI;
            for (int j = 0; j < l; j++) mul(r, g, b, x + (int) Math.round(Math.cos(ang) * j), y + (int) Math.round(Math.sin(ang) * j), s, s, s);
        }
        // piqûres de rousseur près des bords
        for (int k = 0; k < 70; k++) {
            int x, y;
            if (rnd.nextBoolean()) { x = rnd.nextInt(L); y = rnd.nextBoolean() ? rnd.nextInt(28) : H - 1 - rnd.nextInt(28); }
            else { y = rnd.nextInt(H); x = rnd.nextBoolean() ? rnd.nextInt(24) : L - 1 - rnd.nextInt(24); }
            tache(r, g, b, x, y, 0.6f + rnd.nextFloat() * 1.8f, 0.55f, 0.36f, 0.18f, 0.25f + rnd.nextFloat() * 0.25f);
        }
        // une marque différente par feuille, dans un coin
        switch (v) {
            case 0 -> rondDeTasse(r, g, b, L - 62, H - 70, 34, rnd);
            case 1 -> humidite(r, g, b, 40, 52, 46, rnd);
            case 2 -> doigt(r, g, b, L - 40, 60, rnd);
            default -> {
                sang(r, g, b, 34, H - 46, rnd);
                rondDeTasse(r, g, b, L - 30, 26, 26, rnd);
            }
        }
        // un pli horizontal (la feuille a été pliée en deux un jour)
        int yp = (int) (H * (0.44f + v * 0.03f));
        for (int x = 0; x < L; x++) {
            int w = (int) Math.round(Math.sin(x * 0.05f + v) * 1.2f);
            mul(r, g, b, x, yp + w, 0.9f, 0.9f, 0.9f);
            mul(r, g, b, x, yp + w + 1, 1.05f, 1.05f, 1.04f);
        }
        NativeImage im = new NativeImage(L, H, false);
        for (int y = 0; y < H; y++)
            for (int x = 0; x < L; x++) {
                int i = y * L + x;
                im.setPixelRGBA(x, y, 0xFF000000 | o8(b[i]) << 16 | o8(g[i]) << 8 | o8(r[i]));
            }
        return im;
    }

    /** Bruit de valeur lissé (cellules de « taille » px), entre 0 et 1. */
    private static float[] nuage(Random rnd, int taille) {
        int cl = L / taille + 2, ch = H / taille + 2;
        float[] c = new float[cl * ch];
        for (int i = 0; i < c.length; i++) c[i] = rnd.nextFloat();
        float[] o = new float[L * H];
        for (int y = 0; y < H; y++)
            for (int x = 0; x < L; x++) {
                float fx = x / (float) taille, fy = y / (float) taille;
                int ix = (int) fx, iy = (int) fy;
                float tx = lisse(fx - ix), ty = lisse(fy - iy);
                float a = c[iy * cl + ix], bb = c[iy * cl + ix + 1], cc = c[(iy + 1) * cl + ix], d = c[(iy + 1) * cl + ix + 1];
                o[y * L + x] = (a + (bb - a) * tx) + ((cc + (d - cc) * tx) - (a + (bb - a) * tx)) * ty;
            }
        return o;
    }

    private static float lisse(float t) {
        return t * t * (3 - 2 * t);
    }

    /** Rond de tasse : un anneau brun irrégulier, ouvert d'un côté, intérieur à peine teinté. */
    private static void rondDeTasse(float[] r, float[] g, float[] b, int cx, int cy, int rayon, Random rnd) {
        double trou = rnd.nextDouble() * Math.PI * 2;
        for (int y = cy - rayon - 4; y <= cy + rayon + 4; y++)
            for (int x = cx - rayon - 4; x <= cx + rayon + 4; x++) {
                double d = Math.hypot(x - cx, y - cy), ang = Math.atan2(y - cy, x - cx);
                double ouv = Math.abs(Math.IEEEremainder(ang - trou, Math.PI * 2));
                float force = (float) Math.min(1, ouv / 1.1);
                float rr = rayon + (float) Math.sin(ang * 5 + rayon) * 1.2f;
                float anneau = (float) Math.max(0, 1 - Math.abs(d - rr) / 1.6);
                if (d < rr) anneau += 0.12f;
                if (anneau > 0) tache(r, g, b, x, y, 0, 0.42f, 0.26f, 0.12f, 0.32f * anneau * force);
            }
    }

    /** Tache d'eau séchée : zone un peu plus claire avec une auréole sombre sur son bord. */
    private static void humidite(float[] r, float[] g, float[] b, int cx, int cy, int rayon, Random rnd) {
        float[] k = new float[7];
        for (int i = 0; i < k.length; i++) k[i] = 0.75f + rnd.nextFloat() * 0.35f;
        for (int y = cy - rayon * 2; y <= cy + rayon * 2; y++)
            for (int x = cx - rayon * 2; x <= cx + rayon * 2; x++) {
                double ang = Math.atan2(y - cy, x - cx);
                int s = (int) Math.floor((ang + Math.PI) / (Math.PI * 2) * k.length) % k.length;
                float rr = rayon * k[s];
                double d = Math.hypot(x - cx, (y - cy) * 1.2);
                if (d < rr) mul(r, g, b, x, y, 1.035f, 1.03f, 1.02f);
                float aur = (float) Math.max(0, 1 - Math.abs(d - rr) / 2.2);
                if (aur > 0) tache(r, g, b, x, y, 0, 0.5f, 0.36f, 0.2f, 0.28f * aur);
            }
    }

    /** Trace de doigt sale : ellipse grise striée de crêtes concentriques. */
    private static void doigt(float[] r, float[] g, float[] b, int cx, int cy, Random rnd) {
        double rot = 0.5 + rnd.nextDouble() * 0.6;
        for (int y = cy - 22; y <= cy + 22; y++)
            for (int x = cx - 22; x <= cx + 22; x++) {
                double px = (x - cx) * Math.cos(rot) + (y - cy) * Math.sin(rot), py = -(x - cx) * Math.sin(rot) + (y - cy) * Math.cos(rot);
                double d = Math.hypot(px / 11, py / 15);
                if (d > 1) continue;
                float crete = (float) (0.5 + 0.5 * Math.sin(Math.hypot(px, py * 0.8) * 1.9));
                float a = (float) (1 - d) * 0.55f * crete;
                tache(r, g, b, x, y, 0, 0.30f, 0.26f, 0.22f, a * 0.5f);
            }
    }

    /** Deux ou trois gouttes de sang séché, brun-rouge, avec une éclaboussure. */
    private static void sang(float[] r, float[] g, float[] b, int cx, int cy, Random rnd) {
        tache(r, g, b, cx, cy, 4.2f, 0.36f, 0.08f, 0.05f, 0.55f);
        tache(r, g, b, cx + 9, cy + 5, 2.2f, 0.36f, 0.08f, 0.05f, 0.5f);
        tache(r, g, b, cx - 6, cy + 9, 1.4f, 0.36f, 0.08f, 0.05f, 0.45f);
        for (int k = 0; k < 9; k++) {
            double ang = rnd.nextDouble() * Math.PI * 2, d = 6 + rnd.nextDouble() * 9;
            tache(r, g, b, cx + (int) (Math.cos(ang) * d), cy + (int) (Math.sin(ang) * d), 0.5f + rnd.nextFloat(), 0.36f, 0.08f, 0.05f, 0.4f);
        }
    }

    /** Mélange un disque de couleur (ou un seul pixel si rayon 0). */
    private static void tache(float[] r, float[] g, float[] b, int cx, int cy, float rayon, float tr, float tg, float tb, float a) {
        int e = (int) Math.ceil(rayon);
        for (int y = cy - e; y <= cy + e; y++)
            for (int x = cx - e; x <= cx + e; x++) {
                if (x < 0 || y < 0 || x >= L || y >= H) continue;
                float d = rayon <= 0 ? 0 : (float) Math.hypot(x - cx, y - cy) / rayon;
                if (d > 1) continue;
                float k = a * (rayon <= 0 ? 1 : 1 - d * d * 0.6f);
                int i = y * L + x;
                // multiplicatif : la tache assombrit le papier sans le recouvrir
                r[i] = r[i] * (1 - k) + r[i] * tr / 0.785f * k;
                g[i] = g[i] * (1 - k) + g[i] * tg / 0.655f * k;
                b[i] = b[i] * (1 - k) + b[i] * tb / 0.478f * k;
            }
    }

    private static void mul(float[] r, float[] g, float[] b, int x, int y, float kr, float kg, float kb) {
        if (x < 0 || y < 0 || x >= L || y >= H) return;
        int i = y * L + x;
        r[i] *= kr;
        g[i] *= kg;
        b[i] *= kb;
    }

    private static int o8(float v) {
        return Math.max(0, Math.min(255, Math.round(v * 255)));
    }
}
