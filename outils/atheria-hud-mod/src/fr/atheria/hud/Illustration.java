package fr.atheria.hud;

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.math.Axis;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.inventory.InventoryScreen;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.TagParser;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.component.CustomData;
import net.minecraft.world.level.Level;
import com.mojang.blaze3d.pipeline.TextureTarget;
import com.mojang.blaze3d.platform.NativeImage;
import com.mojang.blaze3d.vertex.VertexSorting;
import org.joml.Matrix4f;
import org.joml.Matrix4fStack;
import org.joml.Quaternionf;
import org.joml.Vector3f;
import org.joml.Vector4f;
import org.lwjgl.opengl.GL11;

import java.util.HashMap;
import java.util.Map;

/**
 * Les illustrations du carnet du survivant : une photo scotchée pour chaque créature (le vrai modèle du jeu, vu de
 * trois quarts) et une vignette pour chaque objet. Format du texte du bloc : « e:id_entité » ou « i:id_objet » ou
 * « i:id_objet|{snbt} » (données de l'objet, par exemple l'arme TaCZ à montrer).
 * Tout est dessiné en unités de page (le carnet a déjà mis l'échelle) ; une illustration réserve sa hauteur dans la
 * mise en page, elle ne chevauche jamais le texte.
 */
final class Illustration {
    private Illustration() {
    }

    private static final Map<String, LivingEntity> ENTITES = new HashMap<>();
    private static final Map<String, ItemStack> OBJETS = new HashMap<>();
    /** Boîte du modèle dessiné (gauche, droite, haut, bas), en unités d'échelle autour du point des pieds. */
    private static final Map<String, float[]> BOITES = new HashMap<>();
    private static Level niveau;

    /** Hauteur réservée, en nombre de lignes du carnet. */
    static int lignes(String illu) {
        return illu.startsWith("e:") ? 7 : 3;
    }

    /** L'illustration existe dans ce jeu (mod présent) ? Sinon le carnet n'en met pas. */
    static boolean existe(String illu) {
        try {
            if (illu.startsWith("e:")) return BuiltInRegistries.ENTITY_TYPE.containsKey(ResourceLocation.parse(illu.substring(2)));
            if (illu.startsWith("i:")) return BuiltInRegistries.ITEM.containsKey(ResourceLocation.parse(illu.substring(2).split("\\|", 2)[0]));
        } catch (RuntimeException ignore) {
        }
        return false;
    }

    /** Tirages déjà développés (photo retouchée façon archive), par illustration. */
    private static final Map<String, ResourceLocation> TIRAGES = new HashMap<>();
    private static int developpesCetteImage;
    private static long imageCourante;
    private static final int PHOTO_L = 320, PHOTO_H = 200, VIGNETTE = 96;

    /**
     * Dessine l'illustration dans la bande [y, y+h] de la page (largeur pw). La créature ou l'objet est « développé »
     * une fois en photo d'archive (tons passés, grain, vignettage, ombre au sol), puis collée dans le carnet avec des
     * coins photo. {@code vivant} n'est plus utile pour le dessin : un tirage se voit aussi pendant que la page tourne.
     */
    static void dessiner(GuiGraphics g, String illu, float pw, float y, float h, float a, boolean vivant) {
        boolean creature = illu.startsWith("e:");
        float hh = h - 2.5f;
        float w = creature ? Math.min(pw - 40f, (hh - 7f) * PHOTO_L / (float) PHOTO_H + 7f) : hh;
        float x0 = (pw - w) / 2f, y0 = y + 1f;
        float penche = ((illu.hashCode() & 7) - 3.5f) * (creature ? 0.35f : 0.8f);
        float m = creature ? 3.5f : 3f;

        g.pose().pushPose();
        g.pose().translate(x0 + w / 2f, y0 + hh / 2f, 0);
        g.pose().mulPose(Axis.ZP.rotationDegrees(penche));
        g.pose().translate(-w / 2f, -hh / 2f, 0);
        // ombre douce sur le papier (trois couches), tirage à bord blanc cassé, liseré
        for (int i = 3; i >= 1; i--) fill(g, 0.5f * i, 0.7f * i, w + 0.5f * i, hh + 0.7f * i, 0x2A1E10, 0.07f * a);
        fill(g, 0, 0, w, hh, 0xEFE8D6, a);
        fill(g, 0, 0, w, 0.35f, 0xFFFFFF, 0.35f * a);
        fill(g, 0, hh - 0.35f, w, hh, 0x8C7B5E, 0.35f * a);
        float iw = w - 2 * m, ih = hh - 2 * m;
        fill(g, m - 0.4f, m - 0.4f, m + iw + 0.4f, m + ih + 0.4f, 0x5A4A34, 0.35f * a);
        ResourceLocation t = vivant || TIRAGES.containsKey(illu) ? tirage(illu) : null;
        if (t != null) {
            g.pose().pushPose();
            g.pose().translate(m, m, 0);
            int tw = creature ? PHOTO_L : VIGNETTE, th = creature ? PHOTO_H : VIGNETTE;
            g.pose().scale(iw / tw, ih / th, 1f);
            RenderSystem.enableBlend();
            RenderSystem.setShaderColor(1f, 1f, 1f, a);
            g.blit(t, 0, 0, 0, 0, tw, th, tw, th);
            RenderSystem.setShaderColor(1f, 1f, 1f, 1f);
            g.pose().popPose();
        } else fill(g, m, m, m + iw, m + ih, 0xBFAE8C, a);
        // tenu par du ruban de masquage, comme on colle une photo dans un carnet de terrain
        int h8 = (illu.hashCode() >>> 3) & 3;
        float rl = creature ? 19f : 11f, rh = creature ? 5.6f : 3.8f;
        if (!creature) ruban(g, w / 2f, -0.6f, rl, rh, -4f + h8 * 2.5f, a, illu.hashCode());
        else if (h8 == 0) {
            ruban(g, w / 2f + 6f, -0.8f, rl * 1.3f, rh, -3f, a, illu.hashCode());
        } else if (h8 == 1) {
            ruban(g, 2.5f, 2f, rl, rh, -38f, a, illu.hashCode());
            ruban(g, w - 2.5f, hh - 2f, rl, rh, -38f, a, illu.hashCode() * 31);
        } else {
            ruban(g, 2.5f, 2f, rl, rh, -40f + h8, a, illu.hashCode());
            ruban(g, w - 2.5f, 2f, rl, rh, 40f - h8, a, illu.hashCode() * 31);
        }
        if (creature && t != null) annoter(g, illu, w, hh, m, iw, ih, a);
        g.pose().popPose();
    }

    /** Un morceau de ruban de masquage translucide, bouts déchirés en dents, un peu froissé. */
    private static void ruban(GuiGraphics g, float cx, float cy, float l, float h, float deg, float a, int graine) {
        g.pose().pushPose();
        g.pose().translate(cx, cy, 0);
        g.pose().mulPose(Axis.ZP.rotationDegrees(deg));
        java.util.Random rnd = new java.util.Random(graine);
        float x1 = -l / 2f, x2 = l / 2f;
        fill(g, x1 + 0.3f, -h / 2f + 0.5f, x2 + 0.3f, h / 2f + 0.5f, 0x2A1E10, 0.10f * a);
        fill(g, x1, -h / 2f, x2, h / 2f, 0xE4D6AE, 0.80f * a);
        fill(g, x1, -h / 2f, x2, -h / 2f + 0.3f, 0xFFF6DC, 0.35f * a);
        fill(g, x1, h / 2f - 0.3f, x2, h / 2f, 0x9C8A62, 0.30f * a);
        // bouts déchirés : petites dents irrégulières
        int dents = Math.max(4, Math.round(h / 0.9f));
        float pas = h / dents;
        for (int i = 0; i < dents; i++) {
            float y = -h / 2f + i * pas;
            float e1 = rnd.nextFloat() * 0.9f, e2 = rnd.nextFloat() * 0.9f;
            fill(g, x1 - e1, y, x1, y + pas, 0xE4D6AE, 0.80f * a);
            fill(g, x2, y, x2 + e2, y + pas, 0xE4D6AE, 0.80f * a);
        }
        // plis du ruban
        for (int k = 0; k < 2; k++) {
            float x = x1 + l * (0.25f + 0.45f * rnd.nextFloat());
            fill(g, x, -h / 2f, x + 0.35f, h / 2f, 0xFFF4D8, 0.30f * a);
            fill(g, x + 0.35f, -h / 2f, x + 0.6f, h / 2f, 0x8C7A55, 0.18f * a);
        }
        g.pose().popPose();
    }

    private static final Map<String, String[]> NOTES = new HashMap<>();
    private static final int MINE = 0x3A3024, CRAYON_ROUGE = 0x9A2C1E;

    /**
     * Les annotations au crayon autour de la photo, comme les écrit un survivant : la taille de la bête avec une
     * accolade le long du tirage (dans la marge gauche) et ce qu'il en pense, griffonné en travers du coin bas droit
     * (rouge et souligné quand il faut fuir). Taille mesurée sur le modèle, danger tiré des attributs de la créature.
     */
    private static void annoter(GuiGraphics g, String illu, float w, float hh, float m, float iw, float ih, float a) {
        String id = illu.substring(2);
        String[] n = NOTES.computeIfAbsent(id, Illustration::noter);
        if (n == null) return;
        net.minecraft.client.gui.Font f = Minecraft.getInstance().font;
        net.minecraft.network.chat.Style st = net.minecraft.network.chat.Style.EMPTY.withFont(AtheriaHud.rl("da_caveat700"));
        float[] b = BOITES.get(id);
        // accolade de taille, de la tête aux pieds du modèle tel qu'il est cadré sur le tirage
        if (b != null && n[0] != null) {
            float bw = Math.max(0.05f, b[1] - b[0]), bh = Math.max(0.05f, b[3] - b[2]);
            float ech = Math.min(PHOTO_H * 0.80f / bh, PHOTO_L * 0.82f / bw);
            float part = ech * bh / PHOTO_H;
            float yt = m + ih * (0.52f - part / 2f), yb = m + ih * (0.52f + part / 2f);
            float x = -4.2f;
            boolean poisson = "1".equals(n[3]);
            if (!poisson) {
                trait(g, x, yt + 0.6f, x, yb - 0.6f, MINE, 0.75f * a);
                trait(g, x - 0.2f, yt, x + 1.9f, yt, MINE, 0.75f * a);
                trait(g, x - 0.2f, yb, x + 1.9f, yb, MINE, 0.75f * a);
            }
            net.minecraft.network.chat.Component c = net.minecraft.network.chat.Component.literal(n[0]).withStyle(st);
            float e = 0.58f, tl = f.width(c) * e;
            g.pose().pushPose();
            g.pose().translate(x - 1.6f, (yt + yb) / 2f + tl / 2f, 0);
            g.pose().mulPose(Axis.ZP.rotationDegrees(-90f));
            g.pose().scale(e, e, 1f);
            g.drawString(f, c, 0, -9, Dessin.argb(MINE, 0.88f * a), false);
            g.pose().popPose();
        }
        // l'avis du survivant, en travers du coin bas droit
        if (n[1] != null) {
            boolean rouge = "3".equals(n[2]) || "2".equals(n[2]);
            int col = rouge ? CRAYON_ROUGE : MINE;
            net.minecraft.network.chat.Component c = net.minecraft.network.chat.Component.literal(n[1]).withStyle(st);
            float e = 0.66f, tl = f.width(c) * e;
            g.pose().pushPose();
            g.pose().translate(w - tl - 1.5f, hh + 0.4f, 0);
            g.pose().mulPose(Axis.ZP.rotationDegrees(-5f));
            g.pose().scale(e, e, 1f);
            g.drawString(f, c, 0, -9, Dessin.argb(col, 0.9f * a), false);
            g.pose().popPose();
            if ("3".equals(n[2])) {
                // souligné deux fois, vite
                g.pose().pushPose();
                g.pose().translate(w - tl - 1.5f, hh + 0.4f, 0);
                g.pose().mulPose(Axis.ZP.rotationDegrees(-5f));
                trait(g, -0.5f, 1.6f, tl + 0.5f, 1.2f, col, 0.75f * a);
                trait(g, 1.0f, 2.9f, tl - 0.8f, 2.6f, col, 0.65f * a);
                g.pose().popPose();
            }
        }
    }

    /** Un trait de crayon entre deux points, un peu tremblé. */
    private static void trait(GuiGraphics g, float x1, float y1, float x2, float y2, int c, float a) {
        float l = (float) Math.hypot(x2 - x1, y2 - y1);
        int pas = Math.max(2, Math.round(l / 0.5f));
        for (int i = 0; i <= pas; i++) {
            float t = i / (float) pas;
            float o = (float) Math.sin(t * 9f + x1) * 0.12f;
            float x = x1 + (x2 - x1) * t + (y2 - y1) / Math.max(l, 0.01f) * o, y = y1 + (y2 - y1) * t - (x2 - x1) / Math.max(l, 0.01f) * o;
            fill(g, x - 0.28f, y - 0.28f, x + 0.28f, y + 0.28f, c, a);
        }
    }

    /** {taille, avis, niveau de danger 0..3, poisson 0/1} ; null si la créature n'existe pas. */
    private static String[] noter(String id) {
        LivingEntity e = entite(id);
        if (e == null) return null;
        float[] b = BOITES.get(id);
        // ce que dit le carnet l'emporte : un herbivore paisible n'est pas « à fuir » parce qu'il est gros
        String texte = INDICES.getOrDefault("e:" + id, "").toLowerCase(java.util.Locale.ROOT);
        boolean poisson = e instanceof net.minecraft.world.entity.animal.WaterAnimal || texte.startsWith("poisson");
        String taille = null;
        if (b != null) {
            float v = (poisson ? b[1] - b[0] : b[3] - b[2]) * etalon();
            taille = (poisson ? "long. " : "") + "~" + mesure(v);
        }
        double coup = 0, vie = e.getMaxHealth();
        try {
            var attr = e.getAttribute(net.minecraft.world.entity.ai.attributes.Attributes.ATTACK_DAMAGE);
            if (attr != null) coup = attr.getValue();
        } catch (RuntimeException ignore) {
        }
        int niveau;
        if (coup <= 0.01) niveau = 0;
        else if (coup < 4 && vie < 40) niveau = 1;
        else if (coup < 9 && vie < 120) niveau = 2;
        else niveau = 3;
        if (e instanceof net.minecraft.world.entity.monster.Enemy) niveau = Math.max(niveau, 2);
        if (texte.contains("paisible")) return new String[]{taille, "paisible", "0", poisson ? "1" : "0"};
        if (texte.startsWith("herbivore")) return new String[]{taille, "se défend", "1", poisson ? "1" : "0"};
        String avis = poisson ? (niveau >= 2 ? "il mord !" : "bon à manger") : switch (niveau) {
            case 0 -> "calme";
            case 1 -> "prudence";
            case 2 -> "dangereux !";
            default -> "fuis !!";
        };
        return new String[]{taille, avis, String.valueOf(niveau), poisson ? "1" : "0"};
    }

    /** Le texte de l'entrée, donné par le carnet, pour que l'annotation dise la même chose que lui. */
    private static final Map<String, String> INDICES = new HashMap<>();

    static void indice(String illu, String texte) {
        if (!texte.equals(INDICES.put(illu, texte))) NOTES.remove(illu.length() > 2 ? illu.substring(2) : illu);
    }

    private static float etalon = -1;

    /**
     * Les modèles mesurés sortent un peu plus grands que nature (cadrage de l'inventaire) : on mesure une fois un
     * zombie, qui fait 1,95 m, et on corrige toutes les tailles d'autant.
     */
    private static float etalon() {
        if (etalon > 0) return etalon;
        etalon = 1f;
        try {
            Minecraft mc = Minecraft.getInstance();
            if (mc.level != null && EntityType.ZOMBIE.create(mc.level) instanceof LivingEntity z) {
                float[] b = mesurer(z);
                float h = b[3] - b[2];
                if (h > 0.5f) etalon = Math.max(0.5f, Math.min(1.5f, 1.95f / h));
                AtheriaHud.LOG.debug("[HUD] étalon des tailles : zombie mesuré {} -> x{}", h, etalon);
            }
        } catch (RuntimeException err) {
            AtheriaHud.LOG.debug("[HUD] étalon : {}", err.toString());
        }
        return etalon;
    }

    /** 0,6 m -> « 60 cm », 1,84 -> « 1,8 m », 7,3 -> « 7 m ». */
    private static String mesure(float m) {
        if (m < 1f) return Math.max(10, Math.round(m * 10f) * 10) + " cm";
        if (m < 3f) return String.format(java.util.Locale.FRANCE, "%.1f m", m).replace(",0 m", " m");
        return Math.round(m) + " m";
    }

    /** Le tirage de l'illustration, développé à la demande (deux au plus par image pour ne pas figer l'écran). */
    private static ResourceLocation tirage(String illu) {
        ResourceLocation r = TIRAGES.get(illu);
        if (r != null || TIRAGES.containsKey(illu)) return r;
        long img = Minecraft.getInstance().getFrameTimeNs();
        if (img != imageCourante) {
            imageCourante = img;
            developpesCetteImage = 0;
        }
        if (developpesCetteImage >= 2) return null;
        developpesCetteImage++;
        try {
            NativeImage brut = illu.startsWith("e:") ? photographier(illu.substring(2)) : photographierObjet(illu.substring(2));
            if (brut != null) {
                developper(brut, illu.startsWith("e:"), illu.hashCode());
                DynamicTexture tex = new DynamicTexture(brut);
                tex.setFilter(true, false);
                r = AtheriaHud.rl("carnet/tirage_" + Integer.toHexString(illu.hashCode()));
                Minecraft.getInstance().getTextureManager().register(r, tex);
            }
        } catch (RuntimeException err) {
            AtheriaHud.LOG.debug("[HUD] tirage {} : {}", illu, err.toString());
        }
        TIRAGES.put(illu, r);
        return r;
    }

    /** Tons d'archive : couleurs passées et réchauffées, fond papier photo avec ombre au sol, grain, vignettage, rayures. */
    private static void developper(NativeImage im, boolean creature, int graine) {
        int W = im.getWidth(), H = im.getHeight();
        java.util.Random rnd = new java.util.Random(graine);
        // ombre au sol : sous le bas du modèle
        int bas = 0, gx = 0, gn = 0;
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) if (((im.getPixelRGBA(x, y) >>> 24) & 0xFF) > 40) { bas = Math.max(bas, y); gx += x; gn++; }
        float cx = gn > 0 ? gx / (float) gn : W / 2f;
        for (int y = 0; y < H; y++) {
            for (int x = 0; x < W; x++) {
                int c = im.getPixelRGBA(x, y); // ABGR
                float al = ((c >>> 24) & 0xFF) / 255f;
                float r = (c & 0xFF) / 255f, gg = ((c >> 8) & 0xFF) / 255f, b = ((c >> 16) & 0xFF) / 255f;
                // fond : papier photo clair, plus sombre vers le bas (sol), ombre ovale sous la bête
                float fy = y / (float) H;
                float fr = 0.80f - 0.10f * fy, fg = 0.74f - 0.11f * fy, fb = 0.62f - 0.12f * fy;
                if (creature && gn > 0) {
                    float dx = (x - cx) / (W * 0.30f), dy = (y - bas) / (H * 0.05f);
                    float o = Math.max(0, 1f - (dx * dx + dy * dy));
                    fr -= 0.22f * o; fg -= 0.22f * o; fb -= 0.2f * o;
                }
                r = r * al + fr * (1 - al);
                gg = gg * al + fg * (1 - al);
                b = b * al + fb * (1 - al);
                // couleurs passées (60 % de gris) et virage chaud
                float l = 0.3f * r + 0.59f * gg + 0.11f * b;
                r = l + (r - l) * 0.45f;
                gg = l + (gg - l) * 0.45f;
                b = l + (b - l) * 0.45f;
                // un peu plus d'exposition : les modèles sombres restent lisibles
                r = r * 1.12f + 0.07f;
                gg = gg * 1.06f + 0.05f;
                b = b * 0.92f + 0.02f;
                // contraste doux (courbe en S), vignettage, grain
                r = courbe(r); gg = courbe(gg); b = courbe(b);
                float vx = (x - W / 2f) / (W / 2f), vy = (y - H / 2f) / (H / 2f);
                float v = 1f - 0.32f * Math.min(1f, (vx * vx * 0.8f + vy * vy) * 0.75f);
                float n = (rnd.nextFloat() - 0.5f) * 0.075f;
                r = r * v + n; gg = gg * v + n; b = b * v + n * 0.9f;
                im.setPixelRGBA(x, y, 0xFF000000 | (o8(b) << 16) | (o8(gg) << 8) | o8(r));
            }
        }
        // quelques rayures fines et poussières claires
        for (int k = 0; k < (creature ? 3 : 1); k++) {
            int x = rnd.nextInt(W), y0 = rnd.nextInt(H / 2), l = H / 3 + rnd.nextInt(H / 2);
            for (int y = y0; y < Math.min(H, y0 + l); y++) {
                int xx = x + (int) ((y - y0) * 0.05f);
                if (xx >= 0 && xx < W) mel(im, xx, y, 0xE8DCC0, 0.35f);
            }
        }
        for (int k = 0; k < W * H / 4000; k++) mel(im, rnd.nextInt(W), rnd.nextInt(H), 0xF2E8D0, 0.6f);
    }

    private static float courbe(float v) {
        v = Math.max(0, Math.min(1, v));
        return v * v * (3 - 2 * v) * 0.35f + v * 0.65f;
    }

    private static int o8(float v) {
        return Math.max(0, Math.min(255, Math.round(v * 255)));
    }

    private static void mel(NativeImage im, int x, int y, int rgb, float a) {
        int c = im.getPixelRGBA(x, y);
        int r = (int) ((c & 0xFF) * (1 - a) + ((rgb >> 16) & 0xFF) * a), gg = (int) (((c >> 8) & 0xFF) * (1 - a) + ((rgb >> 8) & 0xFF) * a), b = (int) (((c >> 16) & 0xFF) * (1 - a) + (rgb & 0xFF) * a);
        im.setPixelRGBA(x, y, 0xFF000000 | (b << 16) | (gg << 8) | r);
    }

    private static void fill(GuiGraphics g, float x1, float y1, float x2, float y2, int rgb, float a) {
        g.pose().pushPose();
        // les rectangles se tracent en entiers : on travaille au dixième d'unité pour garder les détails fins
        g.pose().scale(0.1f, 0.1f, 1f);
        g.fill(Math.round(x1 * 10), Math.round(y1 * 10), Math.round(x2 * 10), Math.round(y2 * 10), Dessin.argb(rgb, a));
        g.pose().popPose();
    }

    private static void ciseaux(GuiGraphics g, float x, float y, float w, float h) {
        Vector4f p1 = g.pose().last().pose().transform(new Vector4f(x, y, 0, 1));
        Vector4f p2 = g.pose().last().pose().transform(new Vector4f(x + w, y + h, 0, 1));
        g.enableScissor((int) Math.floor(Math.min(p1.x, p2.x)), (int) Math.floor(Math.min(p1.y, p2.y)),
                (int) Math.ceil(Math.max(p1.x, p2.x)), (int) Math.ceil(Math.max(p1.y, p2.y)));
    }

    private static Quaternionf pose() {
        return new Quaternionf().rotateZ((float) Math.PI).mul(new Quaternionf().rotateX((float) Math.toRadians(-8)));
    }

    private static void tourner(LivingEntity e) {
        e.yBodyRot = e.yBodyRotO = 145f;
        e.setYRot(145f);
        e.yRotO = 145f;
        e.yHeadRot = e.yHeadRotO = 145f;
        e.setXRot(0f);
    }

    /** Dessine hors écran dans une image W x H transparente et la rend à l'endroit (null si impossible). */
    private static NativeImage horsEcran(int W, int H, java.util.function.Consumer<GuiGraphics> dessin) {
        Minecraft mc = Minecraft.getInstance();
        TextureTarget rt = null;
        NativeImage lu = null;
        Matrix4f proj = RenderSystem.getProjectionMatrix();
        VertexSorting tri = RenderSystem.getVertexSorting();
        try {
            rt = new TextureTarget(W, H, true, Minecraft.ON_OSX);
            rt.setClearColor(0, 0, 0, 0);
            rt.clear(Minecraft.ON_OSX);
            rt.bindWrite(true);
            RenderSystem.setProjectionMatrix(new Matrix4f().setOrtho(0, W, H, 0, 1000f, 21000f), VertexSorting.ORTHOGRAPHIC_Z);
            Matrix4fStack mv = RenderSystem.getModelViewStack();
            mv.pushMatrix();
            mv.translation(0, 0, -11000f);
            RenderSystem.applyModelViewMatrix();
            GuiGraphics g2 = new GuiGraphics(mc, mc.renderBuffers().bufferSource());
            dessin.accept(g2);
            g2.flush();
            mv.popMatrix();
            RenderSystem.applyModelViewMatrix();
            lu = new NativeImage(W, H, false);
            RenderSystem.bindTexture(rt.getColorTextureId());
            lu.downloadTexture(0, false);
            NativeImage droit = new NativeImage(W, H, false);
            for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) droit.setPixelRGBA(x, y, lu.getPixelRGBA(x, H - 1 - y));
            return droit;
        } catch (RuntimeException err) {
            AtheriaHud.LOG.debug("[HUD] dessin hors écran : {}", err.toString());
            return null;
        } finally {
            RenderSystem.setProjectionMatrix(proj, tri);
            if (lu != null) lu.close();
            if (rt != null) rt.destroyBuffers();
            mc.getMainRenderTarget().bindWrite(true);
        }
    }

    /** La créature entière, centrée, vue de trois quarts, dans une image PHOTO_L x PHOTO_H. */
    private static NativeImage photographier(String id) {
        LivingEntity e = entite(id);
        if (e == null) return null;
        tourner(e);
        float[] b = BOITES.computeIfAbsent(id, k -> mesurer(e));
        float bw = Math.max(0.05f, b[1] - b[0]), bh = Math.max(0.05f, b[3] - b[2]);
        float echelle = Math.min(PHOTO_H * 0.80f / bh, PHOTO_L * 0.82f / bw);
        float ax = PHOTO_L / 2f - echelle * (b[0] + b[1]) / 2f, ay = PHOTO_H * 0.52f - echelle * (b[2] + b[3]) / 2f;
        return horsEcran(PHOTO_L, PHOTO_H, g2 -> InventoryScreen.renderEntityInInventory(g2, ax, ay, echelle, new Vector3f(), pose(), null, e));
    }

    private static NativeImage photographierObjet(String spec) {
        ItemStack s = OBJETS.computeIfAbsent(spec, Illustration::pile);
        if (s.isEmpty()) return null;
        return horsEcran(VIGNETTE, VIGNETTE, g2 -> {
            float k = VIGNETTE * 0.7f / 16f;
            g2.pose().pushPose();
            g2.pose().translate(VIGNETTE / 2f - 8 * k, VIGNETTE / 2f - 8 * k, 0);
            g2.pose().scale(k, k, 1f);
            g2.renderItem(s, 0, 0);
            g2.pose().popPose();
        });
    }

    private static void creature(GuiGraphics g, String id, float x, float y, float w, float h) {
        LivingEntity e = entite(id);
        if (e == null) return;
        tourner(e);
        g.flush();
        float[] b = BOITES.computeIfAbsent(id, k -> mesurer(e));
        float bw = Math.max(0.05f, b[1] - b[0]), bh = Math.max(0.05f, b[3] - b[2]);
        // le modèle entier tient dans la photo, centré (les boîtes de collision de Jurassic Reborn ne suivent pas le modèle)
        float echelle = Math.min(h * 0.86f / bh, w * 0.86f / bw);
        float ax = x + w / 2f - echelle * (b[0] + b[1]) / 2f, ay = y + h / 2f - echelle * (b[2] + b[3]) / 2f;
        ciseaux(g, x, y, w, h);
        try {
            InventoryScreen.renderEntityInInventory(g, ax, ay, echelle, new Vector3f(), pose(), null, e);
        } catch (RuntimeException err) {
            AtheriaHud.LOG.debug("[HUD] illustration {} : {}", id, err.toString());
        }
        g.flush();
        g.disableScissor();
        RenderSystem.clear(GL11.GL_DEPTH_BUFFER_BIT, Minecraft.ON_OSX);
    }

    /**
     * Mesure le modèle une fois : dessin hors écran dans une image de 256 px, puis on cherche les pixels non
     * transparents. Si le modèle touche le bord, on recommence plus petit.
     */
    private static float[] mesurer(LivingEntity e) {
        Minecraft mc = Minecraft.getInstance();
        final int T = 256;
        float s0 = 160f / Math.max(1f, Math.max(e.getBbHeight(), e.getBbWidth()));
        float[] repli = {-0.6f, 0.6f, -Math.max(1f, e.getBbHeight()), 0f};
        TextureTarget rt = null;
        NativeImage img = null;
        Matrix4f proj = RenderSystem.getProjectionMatrix();
        VertexSorting tri = RenderSystem.getVertexSorting();
        try {
            rt = new TextureTarget(T, T, true, Minecraft.ON_OSX);
            for (int essai = 0; essai < 5; essai++) {
                rt.setClearColor(0, 0, 0, 0);
                rt.clear(Minecraft.ON_OSX);
                rt.bindWrite(true);
                RenderSystem.setProjectionMatrix(new Matrix4f().setOrtho(0, T, T, 0, 1000f, 21000f), VertexSorting.ORTHOGRAPHIC_Z);
                Matrix4fStack mv = RenderSystem.getModelViewStack();
                mv.pushMatrix();
                mv.translation(0, 0, -11000f);
                RenderSystem.applyModelViewMatrix();
                GuiGraphics g2 = new GuiGraphics(mc, mc.renderBuffers().bufferSource());
                InventoryScreen.renderEntityInInventory(g2, T / 2f, T * 0.6f, s0, new Vector3f(), pose(), null, e);
                g2.flush();
                mv.popMatrix();
                RenderSystem.applyModelViewMatrix();
                RenderSystem.setProjectionMatrix(proj, tri);
                if (img == null) img = new NativeImage(T, T, false);
                RenderSystem.bindTexture(rt.getColorTextureId());
                img.downloadTexture(0, false);
                int x1 = T, x2 = -1, y1 = T, y2 = -1;
                for (int yy = 0; yy < T; yy++)
                    for (int xx = 0; xx < T; xx++)
                        if (((img.getPixelRGBA(xx, yy) >>> 24) & 0xFF) > 8) {
                            if (xx < x1) x1 = xx;
                            if (xx > x2) x2 = xx;
                            if (yy < y1) y1 = yy;
                            if (yy > y2) y2 = yy;
                        }
                if (x2 < 0) { s0 *= 3f; continue; }        // rien de visible : trop petit (ou rien du tout)
                boolean bord = x1 <= 1 || y1 <= 1 || x2 >= T - 2 || y2 >= T - 2;
                if (bord) { s0 /= 2.5f; continue; }
                if (x2 - x1 < 24 && y2 - y1 < 24) { s0 *= 3f; continue; }
                // l'image lue est à l'envers (origine OpenGL en bas) : on retourne les lignes
                int haut = T - 1 - y2, bas = T - 1 - y1;
                return new float[]{(x1 - T / 2f) / s0, (x2 + 1 - T / 2f) / s0, (haut - T * 0.6f) / s0, (bas + 1 - T * 0.6f) / s0};
            }
        } catch (RuntimeException err) {
            AtheriaHud.LOG.debug("[HUD] mesure {} : {}", e.getType(), err.toString());
        } finally {
            RenderSystem.setProjectionMatrix(proj, tri);
            if (img != null) img.close();
            if (rt != null) rt.destroyBuffers();
            mc.getMainRenderTarget().bindWrite(true);
        }
        return repli;
    }

    private static void objet(GuiGraphics g, String spec, float x, float y, float w, float h) {
        ItemStack s = OBJETS.computeIfAbsent(spec, Illustration::pile);
        if (s.isEmpty()) return;
        float k = Math.min(w, h) / 16f * 0.9f;
        g.pose().pushPose();
        g.pose().translate(x + w / 2f - 8 * k, y + h / 2f - 8 * k, 0);
        g.pose().scale(k, k, 1f);
        g.renderItem(s, 0, 0);
        g.pose().popPose();
        g.flush();
        RenderSystem.clear(GL11.GL_DEPTH_BUFFER_BIT, Minecraft.ON_OSX);
    }

    private static ItemStack pile(String spec) {
        try {
            String[] p = spec.split("\\|", 2);
            ItemStack s = new ItemStack(BuiltInRegistries.ITEM.get(ResourceLocation.parse(p[0])));
            if (p.length > 1) s.set(DataComponents.CUSTOM_DATA, CustomData.of(TagParser.parseTag(p[1])));
            return s;
        } catch (Exception err) {
            return ItemStack.EMPTY;
        }
    }

    private static LivingEntity entite(String id) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.level == null) return null;
        if (niveau != mc.level) {
            ENTITES.clear();
            niveau = mc.level;
        }
        if (ENTITES.containsKey(id)) return ENTITES.get(id);
        LivingEntity e = null;
        try {
            var type = EntityType.byString(id);
            if (type.isPresent() && type.get().create(mc.level) instanceof LivingEntity le) {
                e = le;
                adulte(e);
            }
        } catch (RuntimeException err) {
            AtheriaHud.LOG.debug("[HUD] créature {} : {}", id, err.toString());
        }
        ENTITES.put(id, e);
        return e;
    }

    /** Les dinosaures de Jurassic Reborn naissent bébés : on montre l'adulte (par réflexion, le HUD ne dépend pas du mod). */
    private static void adulte(LivingEntity e) {
        try {
            Object espece = e.getClass().getMethod("getDinosaur").invoke(e);
            int max = (int) espece.getClass().getMethod("getMaximumAge").invoke(espece);
            e.getClass().getMethod("setAge", int.class).invoke(e, max);
            // sinon la boîte reste celle du bébé et le modèle adulte déborde de la photo
            e.refreshDimensions();
        } catch (ReflectiveOperationException | RuntimeException ignore) {
            // pas un dinosaure
        }
    }
}
