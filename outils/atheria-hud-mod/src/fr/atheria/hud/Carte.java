package fr.atheria.hud;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.blaze3d.platform.NativeImage;
import com.mojang.math.Axis;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.Mth;
import net.neoforged.neoforge.client.event.ScreenEvent;
import net.neoforged.fml.loading.FMLPaths;
import org.lwjgl.glfw.GLFW;

import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Carte Atheria à brouillard de guerre (lot de gameplay 2, Mika 27/11 et 30/11) : remplace la grande carte Xaero.
 * L'île est grise, seules ses formes se lisent ; elle prend ses couleurs là où le joueur est passé (cases de 64 blocs
 * suivies par le serveur, kubejs/server_scripts/atheria_carte.js). Les lieux sont des « ??? » jusqu'à leur découverte ;
 * un lieu découvert depuis la dernière ouverture se révèle avec une petite animation, puis son nom s'écrit.
 * La touche de la grande carte Xaero (M) ouvre cette carte dès que le serveur l'annonce (message « carte_active »).
 */
final class Carte extends Screen {
    private static final ResourceLocation FOND = AtheriaHud.rl("textures/carte/ile.png");
    private static final ResourceLocation INFOS = AtheriaHud.rl("textures/carte/ile.json");
    private static final ResourceLocation TEX_BROUILLARD = AtheriaHud.rl("carte_brouillard");
    private static final ResourceLocation TEX_COULEUR = AtheriaHud.rl("carte_couleur");
    private static final int AMBRE = Dessin.AMBRE, CLAIR = 0xF2EEE4, GRIS = Dessin.GRIS_CLAIR, SOMBRE = 0x8A8478, FOND_ECRAN = 0x14171D; // la mer profonde grise, comme le bord de l'image
    private static final long REVELATION = 1400;

    /** Le serveur a le script de la carte : la touche M ouvre la carte Atheria au lieu de celle de Xaero. */
    static boolean active;

    // image de l'île, chargée une fois : couleurs d'origine, et coin haut-gauche / blocs par pixel
    private static NativeImage couleurs;
    private static DynamicTexture texCouleur, texBrouillard;
    private static int largeur, hauteur;
    private static double x0, z0, bpp = 8;
    private static boolean fondAbsent;

    private final JsonObject d;
    private final int n, cellule;
    private final double cx0, cz0;
    private final boolean[] vus;
    private final List<Lieu> lieux = new ArrayList<>();
    private final List<Lieu> nouveaux = new ArrayList<>();
    private final long ouverture = Dessin.maintenant();
    private double vx, vz, echelle; // centre de la vue (monde) et pixels d'interface par bloc
    private double sx, sy; // souris au clic, pour le glisser
    private boolean glisse;

    private record Lieu(String id, String nom, int x1, int z1, int x2, int z2, boolean connu) {
        double cx() { return (x1 + x2) / 2.0; }
        double cz() { return (z1 + z2) / 2.0; }
    }

    private Carte(JsonObject d) {
        super(Component.literal("Carte"));
        this.d = d;
        n = d.get("n").getAsInt();
        cellule = d.get("cellule").getAsInt();
        cx0 = d.get("x0").getAsDouble();
        cz0 = d.get("z0").getAsDouble();
        vus = new boolean[n * n];
        String hex = d.get("vus").getAsString();
        for (int j = 0; j * 8 + 8 <= hex.length(); j++) {
            long v = Long.parseLong(hex.substring(j * 8, j * 8 + 8), 16);
            for (int b = 0; b < 32; b++) if ((v >>> b & 1) != 0 && j * 32 + b < vus.length) vus[j * 32 + b] = true;
        }
        Set<String> anims = dejaRevele();
        if (d.has("allies")) lireAllies(d.getAsJsonArray("allies"));
        for (JsonElement e : d.getAsJsonArray("lieux")) {
            JsonArray l = e.getAsJsonArray();
            Lieu li = new Lieu(l.get(0).getAsString(), l.get(1).getAsString(), l.get(2).getAsInt(), l.get(3).getAsInt(), l.get(4).getAsInt(), l.get(5).getAsInt(), l.get(6).getAsBoolean());
            lieux.add(li);
            if (li.connu && !anims.contains(li.id)) nouveaux.add(li);
        }
    }

    // ------------------------------------------------------------------ ouverture
    /** Message du serveur : les cases vues et les lieux, puis l'écran s'ouvre. */
    static void recevoir(String json) {
        try {
            active = true;
            if (!charger()) return;
            Carte c = new Carte(JsonParser.parseString(json).getAsJsonObject());
            c.composer();
            Minecraft.getInstance().setScreen(c);
            Menus.son(SoundEvents.BOOK_PAGE_TURN, 0.9f, 0.8f);
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] carte : {}", e.toString());
        }
    }

    /** La grande carte Xaero s'ouvre (touche M, ou depuis la minicarte) : on demande la nôtre au serveur. */
    static void ouverture(ScreenEvent.Opening ev) {
        if (!active || ev.getNewScreen() == null) return;
        if (!ev.getNewScreen().getClass().getName().equals("xaero.map.gui.GuiMap")) return;
        ev.setCanceled(true);
        AtheriaHud.LOG.info("[HUD] grande carte Xaero remplacée par la carte Atheria");
        var p = Minecraft.getInstance().player;
        if (p != null) p.connection.sendCommand("carte");
    }

    static void tout() {
        active = false;
    }

    private static boolean charger() {
        if (couleurs != null) return true;
        if (fondAbsent) return false;
        var rm = Minecraft.getInstance().getResourceManager();
        try (InputStream in = rm.getResource(FOND).orElseThrow().open();
             InputStreamReader r = new InputStreamReader(rm.getResource(INFOS).orElseThrow().open(), StandardCharsets.UTF_8)) {
            JsonObject i = JsonParser.parseReader(r).getAsJsonObject();
            x0 = i.get("x0").getAsDouble();
            z0 = i.get("z0").getAsDouble();
            bpp = i.get("blocsParPixel").getAsDouble();
            couleurs = NativeImage.read(in);
            largeur = couleurs.getWidth();
            hauteur = couleurs.getHeight();
            texCouleur = new DynamicTexture(copie(couleurs));
            texCouleur.setFilter(true, false);
            Minecraft.getInstance().getTextureManager().register(TEX_COULEUR, texCouleur);
            texBrouillard = new DynamicTexture(largeur, hauteur, false);
            texBrouillard.setFilter(true, false);
            Minecraft.getInstance().getTextureManager().register(TEX_BROUILLARD, texBrouillard);
            return true;
        } catch (Throwable e) {
            fondAbsent = true;
            AtheriaHud.LOG.warn("[HUD] image de la carte absente : {}", e.toString());
            return false;
        }
    }

    private static NativeImage copie(NativeImage src) {
        NativeImage c = new NativeImage(src.getWidth(), src.getHeight(), false);
        c.copyFrom(src);
        return c;
    }

    // ------------------------------------------------------------------ brouillard
    /** 1 si la case est vue (ou dans un lieu connu, sauf ceux qui vont se révéler), 0 sinon. */
    private float vu(int i, int j) {
        if (i < 0 || j < 0 || i >= n || j >= n) return 0f;
        return vus[j * n + i] ? 1f : 0f;
    }

    /** Compose l'image grise et colorée selon les cases vues ; les nouveaux lieux restent gris pour l'animation. */
    private void composer() {
        // masque à la résolution des cases, avec les lieux connus (marge d'une demi-case)
        float[] m = new float[n * n];
        masqueM = m;
        viderTuiles();
        for (int j = 0; j < n; j++) for (int i = 0; i < n; i++) m[j * n + i] = vu(i, j);
        for (Lieu l : lieux) {
            if (!l.connu) continue;
            boolean nouveau = nouveaux.contains(l);
            int i1 = (int) Math.floor((l.x1 - cx0) / cellule), i2 = (int) Math.floor((l.x2 - cx0) / cellule);
            int j1 = (int) Math.floor((l.z1 - cz0) / cellule), j2 = (int) Math.floor((l.z2 - cz0) / cellule);
            for (int j = Math.max(0, j1); j <= Math.min(n - 1, j2); j++)
                for (int i = Math.max(0, i1); i <= Math.min(n - 1, i2); i++) m[j * n + i] = nouveau ? 0f : 1f;
        }
        NativeImage out = texBrouillard.getPixels();
        for (int y = 0; y < hauteur; y++) {
            double wz = z0 + (y + 0.5) * bpp, fj = (wz - cz0) / cellule - 0.5;
            int j = (int) Math.floor(fj);
            float tj = (float) (fj - j);
            for (int x = 0; x < largeur; x++) {
                double wx = x0 + (x + 0.5) * bpp, fi = (wx - cx0) / cellule - 0.5;
                int i = (int) Math.floor(fi);
                float ti = (float) (fi - i);
                float a = masque(m, i, j), b = masque(m, i + 1, j), c = masque(m, i, j + 1), e = masque(m, i + 1, j + 1);
                float k = Mth.lerp(tj, Mth.lerp(ti, a, b), Mth.lerp(ti, c, e));
                k = k * k * (3f - 2f * k); // bord doux
                int px = melange(couleurs.getPixelRGBA(x, y), k);
                // brouillard au crayon : hachures en diagonale sur ce qui n'est pas encore vu
                if (k < 0.95f && (x + y) % 7 == 0) px = assombrir(px, 0.78f + 0.22f * k);
                out.setPixelRGBA(x, y, px);
            }
        }
        texBrouillard.upload();
    }

    private static int assombrir(int abgr, float f) {
        int r = (int) ((abgr & 0xFF) * f), g = (int) ((abgr >> 8 & 0xFF) * f), b = (int) ((abgr >> 16 & 0xFF) * f);
        return 0xFF000000 | b << 16 | g << 8 | r;
    }

    // ------------------------------------------------------------------ tuiles de détail (bêta du 5/12 : « la carte zoomée est trop pixélisée »)
    // L'image d'ensemble fait 6 blocs par pixel. Au zoom, on pose par-dessus des tuiles à 2 blocs par pixel
    // (config/atheria_hud/carte/tuile_<colonne>_<ligne>.png, 1024 px, 2048 blocs de côté, même cadrage), lues sur le disque
    // seulement quand elles sont à l'écran, une par image au plus, six en mémoire au plus, toutes rendues à la fermeture.
    private static final int TUILE_PX = 1024, TUILE_BLOCS = 2048, TUILES_MAX = 6;
    private static final java.util.LinkedHashMap<Integer, DynamicTexture> TUILES = new java.util.LinkedHashMap<>(16, 0.75f, true);
    private static final Set<Integer> TUILES_ABSENTES = new HashSet<>();
    private float[] masqueM;
    private long tuileImage = -1;

    private static ResourceLocation rlTuile(int cle) {
        return AtheriaHud.rl("carte_tuile_" + cle);
    }

    private static void viderTuiles() {
        var tm = Minecraft.getInstance().getTextureManager();
        for (Integer cle : TUILES.keySet()) tm.release(rlTuile(cle));
        TUILES.clear();
    }

    private void dessinerTuiles(GuiGraphics g, float a) {
        if (masqueM == null) return;
        int nc = (int) Math.ceil(largeur * bpp / TUILE_BLOCS), nl = (int) Math.ceil(hauteur * bpp / TUILE_BLOCS);
        float k = (float) (echelle * TUILE_BLOCS / TUILE_PX);
        boolean chargee = false;
        for (int l = 0; l < nl; l++) {
            for (int c = 0; c < nc; c++) {
                double wx = x0 + c * (double) TUILE_BLOCS, wz = z0 + l * (double) TUILE_BLOCS;
                double sx = ecranX(wx), sy = ecranY(wz), cote = TUILE_BLOCS * echelle;
                if (sx > width || sy > height || sx + cote < 0 || sy + cote < 0) continue;
                int cle = l * 100 + c;
                DynamicTexture t = TUILES.get(cle);
                if (t == null) {
                    if (chargee || TUILES_ABSENTES.contains(cle)) continue;
                    chargee = true;
                    t = chargerTuile(c, l, wx, wz);
                    if (t == null) {
                        TUILES_ABSENTES.add(cle);
                        continue;
                    }
                    if (TUILES.size() >= TUILES_MAX) {
                        Integer vieux = TUILES.keySet().iterator().next();
                        TUILES.remove(vieux);
                        Minecraft.getInstance().getTextureManager().release(rlTuile(vieux));
                    }
                    Minecraft.getInstance().getTextureManager().register(rlTuile(cle), t);
                    TUILES.put(cle, t);
                }
                g.pose().pushPose();
                g.pose().translate((float) sx, (float) sy, 0);
                g.pose().scale(k, k, 1f);
                g.setColor(1f, 1f, 1f, a);
                g.blit(rlTuile(cle), 0, 0, 0f, 0f, TUILE_PX, TUILE_PX, TUILE_PX, TUILE_PX);
                g.setColor(1f, 1f, 1f, 1f);
                g.pose().popPose();
            }
        }
    }

    /** Lit une tuile et lui applique le même brouillard que l'image d'ensemble (rien de plus n'est révélé). */
    private DynamicTexture chargerTuile(int c, int l, double wx0, double wz0) {
        Path f = FMLPaths.CONFIGDIR.get().resolve("atheria_hud").resolve("carte").resolve("tuile_" + c + "_" + l + ".png");
        if (!Files.isRegularFile(f)) return null;
        try (InputStream in = Files.newInputStream(f)) {
            NativeImage img = NativeImage.read(in);
            if (img.getWidth() != TUILE_PX || img.getHeight() != TUILE_PX) {
                img.close();
                return null;
            }
            double pas = TUILE_BLOCS / (double) TUILE_PX;
            float[] m = masqueM;
            for (int y = 0; y < TUILE_PX; y++) {
                double wz = wz0 + (y + 0.5) * pas, fj = (wz - cz0) / cellule - 0.5;
                int j = (int) Math.floor(fj);
                float tj = (float) (fj - j);
                for (int x = 0; x < TUILE_PX; x++) {
                    double wx = wx0 + (x + 0.5) * pas, fi = (wx - cx0) / cellule - 0.5;
                    int i = (int) Math.floor(fi);
                    float ti = (float) (fi - i);
                    float k = Mth.lerp(tj, Mth.lerp(ti, masque(m, i, j), masque(m, i + 1, j)), Mth.lerp(ti, masque(m, i, j + 1), masque(m, i + 1, j + 1)));
                    k = k * k * (3f - 2f * k);
                    if (k > 0.999f) continue; // vu : la couleur d'origine reste
                    int px = melange(img.getPixelRGBA(x, y), k);
                    if (k < 0.95f && (x + y) % 21 < 3) px = assombrir(px, 0.78f + 0.22f * k);
                    img.setPixelRGBA(x, y, px);
                }
            }
            DynamicTexture t = new DynamicTexture(img);
            t.setFilter(true, false);
            if (TUILES.isEmpty()) AtheriaHud.LOG.info("[HUD] carte : tuile de détail {} {} lue", c, l);
            return t;
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] tuile de carte {} {} : {}", c, l, e.toString());
            return null;
        }
    }

    private float masque(float[] m, int i, int j) {
        return i < 0 || j < 0 || i >= n || j >= n ? 0f : m[j * n + i];
    }

    /** Pixel ABGR : gris (formes seules, mer plus sombre) mêlé à la couleur selon k. */
    private static int melange(int abgr, float k) {
        int r = abgr & 0xFF, g = abgr >> 8 & 0xFF, b = abgr >> 16 & 0xFF;
        boolean mer = b > r + 18 && b >= g;
        float lum = 0.3f * r + 0.59f * g + 0.11f * b;
        int gr, gg, gb;
        if (mer) {
            float v = 14 + lum * 0.16f;
            gr = (int) v; gg = (int) (v + 3); gb = (int) (v + 9);
        } else {
            float v = 46 + lum * 0.42f;
            gr = (int) v; gg = (int) v; gb = (int) (v + 4);
        }
        int rr = (int) Mth.lerp(k, gr, r), rg = (int) Mth.lerp(k, gg, g), rb = (int) Mth.lerp(k, gb, b);
        return 0xFF000000 | rb << 16 | rg << 8 | rr;
    }

    // ------------------------------------------------------------------ lieux déjà révélés (fichier local, par serveur)
    private static Path fichier() {
        var srv = Minecraft.getInstance().getCurrentServer();
        String nom = srv == null ? "solo" : srv.ip.replaceAll("[^A-Za-z0-9._-]", "_");
        return FMLPaths.CONFIGDIR.get().resolve("atheria_hud").resolve("carte-" + nom + ".txt");
    }

    private static Set<String> dejaRevele() {
        Set<String> s = new HashSet<>();
        try {
            Path f = fichier();
            if (Files.exists(f)) for (String l : Files.readAllLines(f, StandardCharsets.UTF_8)) if (!l.isBlank()) s.add(l.trim());
        } catch (Throwable ignored) {
        }
        return s;
    }

    private void retenirRevele() {
        try {
            Set<String> s = dejaRevele();
            for (Lieu l : nouveaux) s.add(l.id);
            Path f = fichier();
            Files.createDirectories(f.getParent());
            Files.write(f, s, StandardCharsets.UTF_8);
        } catch (Throwable ignored) {
        }
    }

    // ------------------------------------------------------------------ vue
    @Override
    protected void init() {
        if (echelle > 0) return;
        if (demoZoom > 0) {
            var p = Minecraft.getInstance().player;
            echelle = demoZoom;
            vx = p.getX() + 400;
            vz = p.getZ() - 200;
            return;
        }
        double ajuste = Math.min((width - 24) / (largeur * bpp), (height - 56) / (hauteur * bpp));
        echelle = ajuste;
        vx = x0 + largeur * bpp / 2;
        vz = z0 + hauteur * bpp / 2;
        // un lieu à révéler : on s'en approche un peu
        if (!nouveaux.isEmpty()) {
            echelle = Math.max(ajuste, Math.min(ajuste * 3, 0.12));
            vx = nouveaux.get(0).cx();
            vz = nouveaux.get(0).cz();
        }
    }

    private double ecranX(double wx) { return width / 2.0 + (wx - vx) * echelle; }
    private double ecranY(double wz) { return height / 2.0 + (wz - vz) * echelle; }

    @Override
    public boolean isPauseScreen() { return false; }

    @Override
    public void renderBackground(GuiGraphics g, int mx, int my, float pt) {
        g.fill(0, 0, width, height, Dessin.argb(0x1E2124, 1f));
    }

    @Override
    public void render(GuiGraphics g, int mx, int my, float pt) {
        renderBackground(g, mx, my, pt);
        long t = Dessin.maintenant() - ouverture;
        float a = Dessin.lisse(t / 250f);
        try {
            reperes.clear();
            dessinerCarte(g, t, a);
            dessinerAllies(g, a);
            dessinerJoueur(g, a);
            dessinerPnj(g, a);
            dessinerLieux(g, t, a);
            echelleBarre(g, a);
            dessinerCadre(g, mx, my, a);
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] carte : {}", e.toString());
            onClose();
        }
        if (!nouveaux.isEmpty() && t > 600 + REVELATION * nouveaux.size() + 400 && !retenu) {
            retenu = true;
            retenirRevele();
        }
    }

    private boolean retenu;

    private void dessinerCarte(GuiGraphics g, long t, float a) {
        double px = ecranX(x0), py = ecranY(z0);
        float e = (float) (echelle * bpp);
        // la carte routière pliée : le papier déborde un peu autour de l'île, avec son ombre
        float W = (float) (largeur * e), Hc = (float) (hauteur * e), m = 6;
        DA.rect(g, (float) px - m + 3, (float) py - m + 8, W + 2 * m, Hc + 2 * m, 0x000000, 0.45f * a);
        DA.rect(g, (float) px - m, (float) py - m, W + 2 * m, Hc + 2 * m, 0xE9E1CC, a);
        // les plis du papier
        for (int i = 1; i < 3; i++) DA.rect(g, (float) px + W * i / 3f, (float) py - m, 1, Hc + 2 * m, 0x000000, 0.12f * a);
        DA.rect(g, (float) px - m, (float) py + Hc / 2f, W + 2 * m, 1, 0x000000, 0.12f * a);
        g.pose().pushPose();
        g.pose().translate((float) px, (float) py, 0);
        g.pose().scale(e, e, 1f);
        g.setColor(1f, 1f, 1f, a);
        g.blit(TEX_BROUILLARD, 0, 0, 0f, 0f, largeur, hauteur, largeur, hauteur);
        g.setColor(1f, 1f, 1f, 1f);
        g.pose().popPose();
        if (e > 1.25f && (nouveaux.isEmpty() || retenu)) dessinerTuiles(g, a);
        // les lieux découverts depuis la dernière fois : la couleur s'étend depuis le centre
        for (int k = 0; k < nouveaux.size(); k++) {
            Lieu l = nouveaux.get(k);
            float p = Mth.clamp((t - 600 - k * REVELATION) / (float) (REVELATION * 0.7), 0f, 1f);
            if (p <= 0f) continue;
            float q = Dessin.lisse(p);
            double hx = (l.x2 - l.x1) / 2.0 * q + cellule / 2.0, hz = (l.z2 - l.z1) / 2.0 * q + cellule / 2.0;
            int sx1 = (int) Math.floor(ecranX(l.cx() - hx)), sy1 = (int) Math.floor(ecranY(l.cz() - hz));
            int sx2 = (int) Math.ceil(ecranX(l.cx() + hx)), sy2 = (int) Math.ceil(ecranY(l.cz() + hz));
            g.enableScissor(sx1, sy1, sx2, sy2);
            g.pose().pushPose();
            g.pose().translate((float) px, (float) py, 0);
            g.pose().scale(e, e, 1f);
            g.setColor(1f, 1f, 1f, a * Math.min(1f, p * 1.6f));
            g.blit(TEX_COULEUR, 0, 0, 0f, 0f, largeur, hauteur, largeur, hauteur);
            g.setColor(1f, 1f, 1f, 1f);
            g.pose().popPose();
            g.disableScissor();
            if (p < 1f) {
                int c = Dessin.argb(AMBRE, (1f - p) * a);
                g.fill(sx1, sy1, sx2, sy1 + 1, c);
                g.fill(sx1, sy2 - 1, sx2, sy2, c);
                g.fill(sx1, sy1, sx1 + 1, sy2, c);
                g.fill(sx2 - 1, sy1, sx2, sy2, c);
            }
        }
    }

    // ------------------------------------------------------------------ planche C2 v3 : noms Fortnite, alliés en direct
    /** Les villes (gros lettrage) ; les autres lieux sont des lieux-dits (point blanc, visibles en zoomant). */
    private static final Set<String> VILLES = Set.of("longoni", "majicavo", "mamoudzou", "coconi", "kaweni", "sada", "dembeni", "chirongui", "vahibe", "handrema", "mtsamboro");
    private static final int TOI = DA.TOI, ALLIE = DA.ALLIE, CERNE = 0x15140F;

    private float S() {
        return Math.min(width / 960f, height / 540f);
    }

    private static float px(float css) {
        return css / 11.5f;
    }

    /** Zoom en paliers : 0 l'île entière, 1 la région, 2 le quartier. */
    private int palier() {
        double ajuste = Math.min((width - 24) / (largeur * bpp), (height - 56) / (hauteur * bpp));
        return echelle < ajuste * 1.8 ? 0 : echelle < ajuste * 4.5 ? 1 : 2;
    }

    private boolean libre(List<float[]> pris, float[] r) {
        if (r[0] < 4 || r[1] < 26 || r[2] > width - 4 || r[3] > height - 22) return false;
        for (float[] p : pris) if (r[0] < p[2] + 3 && r[2] + 3 > p[0] && r[1] < p[3] + 2 && r[3] + 2 > p[1]) return false;
        return true;
    }

    /**
     * Noms des lieux : villes, puis lieux-dits, puis « ? ? ? ». Chacun essaie plusieurs côtés de son point ; s'il touche un
     * nom déjà posé, un repère ou le bord, il change de côté, sinon il se cache (le moins important cède).
     */
    private void dessinerLieux(GuiGraphics g, long t, float a) {
        float S = S();
        int palier = palier();
        List<float[]> pris = new ArrayList<>(reperes);
        List<Lieu> ordre = new ArrayList<>(lieux);
        ordre.sort((u, v) -> Integer.compare(rang(u), rang(v)));
        for (Lieu l : ordre) {
            int k = nouveaux.indexOf(l);
            boolean ville = VILLES.contains(l.id);
            boolean inconnu = !l.connu || (k >= 0 && t < 600 + k * REVELATION + REVELATION * 0.55f);
            if (!inconnu && !ville && palier == 0) continue; // les lieux-dits n'apparaissent qu'en zoomant
            String nom = inconnu ? "? ? ?" : ville ? l.nom.toUpperCase(java.util.Locale.ROOT) : l.nom;
            if (!inconnu && k >= 0) {
                float p = Mth.clamp((t - 600 - k * REVELATION - REVELATION * 0.55f) / (REVELATION * 0.45f), 0f, 1f);
                nom = nom.substring(0, Math.max(1, Math.round(nom.length() * p)));
            }
            net.minecraft.network.chat.Style st = inconnu || ville ? DA.CARTE : DA.NARROW_GRAS;
            float e = px(inconnu ? (palier == 0 ? 13 : 17) : ville ? (palier == 0 ? 16 : 24) : 14) * S;
            float w = DA.l(st, nom) * e, h = 11 * e;
            float cx = (float) ecranX(l.cx()), cy = (float) ecranY(l.cz());
            if (cx < -200 || cy < -50 || cx > width + 200 || cy > height + 50) continue;
            boolean point = !inconnu && !ville;
            float d = point ? 8 * S : 0;
            float[][] essais = point
                    ? new float[][]{{cx + d, cy - h / 2}, {cx - d - w, cy - h / 2}, {cx - w / 2, cy - d - h}, {cx - w / 2, cy + d}}
                    : new float[][]{{cx - w / 2, cy - h / 2}, {cx - w / 2, cy - h - 6 * S}, {cx - w / 2, cy + 6 * S}, {cx + 6 * S, cy - h / 2}, {cx - w - 6 * S, cy - h / 2}};
            float[] pose = null;
            for (float[] es : essais) {
                float[] r = {es[0] - 2, es[1] - 2, es[0] + w + 2, es[1] + h + 2};
                if (libre(pris, r)) {
                    pose = es;
                    pris.add(r);
                    break;
                }
            }
            if (pose == null) continue;
            if (point) {
                pris.add(new float[]{cx - 4 * S, cy - 4 * S, cx + 4 * S, cy + 4 * S});
                disque(g, cx, cy, 4 * S, CERNE, a);
                disque(g, cx, cy, 2.6f * S, 0xFFFFFF, a);
            }
            int c = inconnu ? 0xD8D1BE : k >= 0 && t < 600 + (k + 1) * REVELATION ? DA.TOI : 0xFFFFFF;
            int contour = inconnu ? 0x3A362E : CERNE;
            DA.cerne(g, st, nom, pose[0], pose[1], c, contour, a, e, 0, (inconnu || !ville ? 1.5f : 2f) * S);
        }
    }

    /** Ordre de priorité : villes connues, lieux-dits connus, puis inconnus. */
    private int rang(Lieu l) {
        if (!l.connu) return 2;
        return VILLES.contains(l.id) ? 0 : 1;
    }

    private static void disque(GuiGraphics g, float cx, float cy, float r, int rgb, float a) {
        for (float dy = -r; dy < r; dy += 0.5f) {
            float dx = (float) Math.sqrt(Math.max(0, r * r - (dy + 0.25f) * (dy + 0.25f)));
            DA.rect(g, cx - dx, cy + dy, 2 * dx, 0.5f, rgb, a);
        }
    }

    /** Places prises par toi et tes alliés : les noms se posent autour. */
    private final List<float[]> reperes = new ArrayList<>();

    // ------------------------------------------------------------------ alliés en direct
    /** Un allié, ou une cible de soirée live (la Reine de Zamani) : marque rouge, visible de tous. */
    private record Allie(String nom, double x, double z, java.util.UUID id, boolean cible) {
    }

    private static List<Allie> allies = new ArrayList<>();
    private int ticks;

    private static void lireAllies(JsonArray l) {
        List<Allie> n = new ArrayList<>();
        for (JsonElement e : l) {
            JsonArray a = e.getAsJsonArray();
            java.util.UUID id = null;
            try {
                if (a.size() > 3) id = java.util.UUID.fromString(a.get(3).getAsString());
            } catch (Throwable ignored) {
            }
            boolean cible = a.size() > 4 && "cible".equals(a.get(4).getAsString());
            n.add(new Allie(a.get(0).getAsString(), a.get(1).getAsDouble(), a.get(2).getAsDouble(), id, cible));
        }
        allies = n;
    }

    /** Réponse du serveur à /carte_allies (toutes les 2 secondes, carte ouverte). */
    static void recevoirAllies(String json) {
        try {
            lireAllies(JsonParser.parseString(json).getAsJsonArray());
        } catch (Throwable e) {
            AtheriaHud.LOG.debug("[HUD] carte : alliés illisibles", e);
        }
    }

    @Override
    public void tick() {
        if (ticks++ % 40 == 20) {
            var p = Minecraft.getInstance().player;
            if (p != null && active && !demo) p.connection.sendCommand("carte_allies");
        }
    }

    /** Position d'un allié : celle de son corps s'il est chargé autour de toi (fluide), sinon la dernière envoyée. */
    private static double[] position(Allie al) {
        var lv = Minecraft.getInstance().level;
        if (lv != null && al.id() != null) {
            var e = lv.getPlayerByUUID(al.id());
            if (e != null) return new double[]{e.getX(), e.getZ()};
        }
        return new double[]{al.x(), al.z()};
    }

    private void dessinerAllies(GuiGraphics g, float a) {
        float S = S(), c = 16 * S;
        var moi = Minecraft.getInstance().player;
        // regroupe les alliés trop proches l'un de l'autre à l'écran : une pastille avec leur nombre
        List<float[]> pos = new ArrayList<>();
        List<Allie> dans = new ArrayList<>();
        for (Allie al : allies) {
            double[] p = position(al);
            float x = (float) ecranX(p[0]), y = (float) ecranY(p[1]);
            boolean dedans = x > 10 && y > 30 && x < width - 10 && y < height - 26;
            if (al.cible()) {
                if (dedans) cible(g, al, x, y, p, moi, a);
                else horsVue(g, al, x, y, p, moi, a);
                continue;
            }
            if (!dedans) {
                horsVue(g, al, x, y, p, moi, a);
                continue;
            }
            pos.add(new float[]{x, y});
            dans.add(al);
        }
        boolean[] fait = new boolean[dans.size()];
        for (int i = 0; i < dans.size(); i++) {
            if (fait[i]) continue;
            int n = 1;
            for (int j = i + 1; j < dans.size(); j++)
                if (!fait[j] && Math.abs(pos.get(j)[0] - pos.get(i)[0]) < c && Math.abs(pos.get(j)[1] - pos.get(i)[1]) < c) {
                    fait[j] = true;
                    n++;
                }
            float x = pos.get(i)[0], y = pos.get(i)[1];
            reperes.add(new float[]{x - c / 2 - 2, y - c / 2 - 2, x + c / 2 + 2, y + c / 2 + 2});
            if (n > 1) {
                disque(g, x, y, c / 2, CERNE, a);
                disque(g, x, y, c / 2 - 2 * S, ALLIE, a);
                DA.t(g, DA.ARCHIVO_NOIR, String.valueOf(n), x, y - 4.5f * S, 0x0B2328, a, px(10) * S, 0.5f);
            } else {
                DA.rect(g, x - c / 2, y - c / 2 + S, c, c, 0x000000, 0.4f * a);
                DA.rect(g, x - c / 2, y - c / 2, c, c, ALLIE, a);
                DA.tete(g, dans.get(i).id(), dans.get(i).nom(), x - c / 2 + 2 * S, y - c / 2 + 2 * S, c - 4 * S, a);
            }
        }
    }

    /** Cible de soirée live dans la vue : losange rouge qui pulse, son nom et sa distance à côté. */
    private void cible(GuiGraphics g, Allie al, float x, float y, double[] p, net.minecraft.world.entity.player.Player moi, float a) {
        float S = S(), c = 16 * S;
        float pouls = 1 + 0.12f * (float) Math.sin(System.currentTimeMillis() / 180.0);
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().mulPose(Axis.ZP.rotationDegrees(45));
        g.pose().scale(pouls, pouls, 1);
        DA.rect(g, -c / 2 - S, -c / 2 - S, c + 2 * S, c + 2 * S, CERNE, a);
        DA.rect(g, -c / 2, -c / 2, c, c, DA.ROUGE, a);
        g.pose().popPose();
        DA.t(g, DA.ARCHIVO_NOIR, "!", x, y - 4.5f * S, 0xFFFFFF, a, px(11) * S, 0.5f);
        String d = al.nom();
        if (moi != null) {
            double dist = Math.hypot(p[0] - moi.getX(), p[1] - moi.getZ());
            d += " · " + (dist >= 1000 ? String.format("%.1f km", dist / 1000).replace('.', ',') : Math.round(dist / 10) * 10 + " m");
        }
        float e = px(12) * S, w = DA.l(DA.NARROW_GRAS, d) * e;
        float tx = x + c * 0.8f + 4 * S + w > width - 4 ? x - c * 0.8f - 4 * S - w : x + c * 0.8f + 4 * S;
        DA.cerne(g, DA.NARROW_GRAS, d, tx, y - 5 * S, 0xFFE1DC, CERNE, a, e, 0, 1.5f * S);
        reperes.add(new float[]{Math.min(tx, x - c * 0.8f), y - c * 0.8f, Math.max(tx + w, x + c * 0.8f), y + c * 0.8f});
    }

    /** Allié hors de la vue : collé au bord, une flèche turquoise et sa distance. */
    private void horsVue(GuiGraphics g, Allie al, float x, float y, double[] p, net.minecraft.world.entity.player.Player moi, float a) {
        float S = S(), c = 16 * S;
        float bx = Mth.clamp(x, 14, width - 14), by = Mth.clamp(y, 34, height - 30);
        int fond = al.cible() ? DA.ROUGE : ALLIE;
        DA.rect(g, bx - c / 2, by - c / 2, c, c, fond, a);
        if (al.cible()) DA.t(g, DA.ARCHIVO_NOIR, "!", bx, by - 4.5f * S, 0xFFFFFF, a, px(11) * S, 0.5f);
        else DA.tete(g, al.id(), al.nom(), bx - c / 2 + 2 * S, by - c / 2 + 2 * S, c - 4 * S, a);
        float ang = (float) Math.atan2(y - by, x - bx);
        float fx = bx + (float) Math.cos(ang) * (c / 2 + 6 * S), fy = by + (float) Math.sin(ang) * (c / 2 + 6 * S);
        g.pose().pushPose();
        g.pose().translate(fx, fy, 0);
        g.pose().mulPose(Axis.ZP.rotation(ang - (float) Math.PI / 2));
        for (int i = 0; i < 6; i++) DA.rect(g, -(6 - i) * S, i * S, 2 * (6 - i) * S, S, i < 5 ? fond : CERNE, a);
        g.pose().popPose();
        if (moi != null) {
            double dist = Math.hypot(p[0] - moi.getX(), p[1] - moi.getZ());
            String d = al.nom() + " · " + (dist >= 1000 ? String.format("%.1f km", dist / 1000).replace('.', ',') : Math.round(dist / 10) * 10 + " m");
            float e = px(12) * S, w = DA.l(DA.NARROW_GRAS, d) * e;
            float tx = bx + c / 2 + 6 * S + w > width - 4 ? bx - c / 2 - 6 * S - w : bx + c / 2 + 6 * S;
            DA.cerne(g, DA.NARROW_GRAS, d, tx, by - 5 * S, al.cible() ? 0xFFE1DC : 0xDFF6FA, CERNE, a, e, 0, 1.5f * S);
            reperes.add(new float[]{Math.min(tx, bx - c / 2), by - c / 2, Math.max(tx + w, bx + c / 2), by + c / 2});
        }
    }

    /**
     * 1.1.12 (Mika, 6/12) : les PNJ à qui l'on peut parler, à moins de 80 m de toi, en bulles papier (ambre : celui de
     * l'étape de quête). Sans texte. Une bulle ne se pose jamais sur ta flèche, un allié ou une autre bulle : de loin,
     * quand tout se tasse autour de toi, elles se taisent ; en zoomant, elles apparaissent.
     */
    private void dessinerPnj(GuiGraphics g, float a) {
        var l = PnjCarte.liste();
        if (l.isEmpty()) return;
        float S = S(), u = 1.25f * S;
        List<float[]> pris = new ArrayList<>(reperes);
        // l'étape d'abord : si deux bulles se gênent, c'est elle qui reste
        List<PnjCarte.Pnj> ordre = new ArrayList<>(l);
        ordre.sort((p, q) -> Boolean.compare(q.etape(), p.etape()));
        for (PnjCarte.Pnj p : ordre) {
            float x = (float) ecranX(p.x()), y = (float) ecranY(p.z());
            if (x < 10 || y < 34 || x > width - 10 || y > height - 26) continue;
            float[] boite = {x - 6 * u, y - 10 * u, x + 6 * u, y + 0.5f * u};
            boolean libre = true;
            for (float[] r : pris)
                if (boite[0] < r[2] && boite[2] > r[0] && boite[1] < r[3] && boite[3] > r[1]) {
                    libre = false;
                    break;
                }
            if (!libre) continue;
            pris.add(boite);
            reperes.add(boite);
            PnjCarte.bulle(g, x, y, u, p.etape(), a * PnjCarte.fondu(p));
        }
    }

    /** Ta flèche : 14 px, jaune cernée, de la même taille à tous les zooms, pointe là où tu regardes. */
    private void dessinerJoueur(GuiGraphics g, float a) {
        var p = Minecraft.getInstance().player;
        if (p == null) return;
        float x = (float) ecranX(p.getX()), y = (float) ecranY(p.getZ());
        if (x < 0 || y < 26 || x > width || y > height - 22) return;
        float S = S();
        reperes.add(new float[]{x - 8 * S, y - 8 * S, x + 8 * S, y + 8 * S});
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().mulPose(Axis.ZP.rotationDegrees(p.getYRot() + 180f));
        g.pose().scale(S, S, 1f);
        g.pose().translate(-7, -7, 0);
        fleche(g, 1.3f, CERNE, a);
        fleche(g, 1f, TOI, a);
        g.pose().popPose();
    }

    /** La flèche de la planche (M7 0.8 L12.6 12.8 L7 9.6 L1.4 12.8 Z), remplie ligne à ligne, agrandie de « e » autour de son centre. */
    private static void fleche(GuiGraphics g, float e, int rgb, float a) {
        float[][] p = {{7, 0.8f}, {12.6f, 12.8f}, {7, 9.6f}, {1.4f, 12.8f}};
        for (float[] q : p) {
            q[0] = 7 + (q[0] - 7) * e;
            q[1] = 7.6f + (q[1] - 7.6f) * e;
        }
        for (float y = -1; y < 15; y += 0.25f) {
            List<Float> xs = new ArrayList<>();
            for (int i = 0; i < 4; i++) {
                float[] u = p[i], v = p[(i + 1) % 4];
                if ((u[1] <= y && v[1] > y) || (v[1] <= y && u[1] > y)) xs.add(u[0] + (y - u[1]) / (v[1] - u[1]) * (v[0] - u[0]));
            }
            xs.sort(Float::compare);
            for (int i = 0; i + 1 < xs.size(); i += 2) DA.rect(g, xs.get(i), y, xs.get(i + 1) - xs.get(i), 0.25f, rgb, a);
        }
    }

    /** Échelle : une barre blanche cernée, d'une longueur ronde. */
    private void echelleBarre(GuiGraphics g, float a) {
        float S = S();
        double[] pas = {100, 250, 500, 1000, 2000};
        double m = pas[pas.length - 1];
        for (double v : pas) if (v * echelle >= 40 * S) { m = v; break; }
        float l = (float) (m * echelle), x = 12, y = height - 22 - 16 * S;
        DA.rect(g, x - 1.5f * S, y - 1.5f * S, l + 3 * S, 4 * S + 3 * S, CERNE, a);
        DA.rect(g, x, y, l, 4 * S, 0xFFFFFF, a);
        String s = m >= 1000 ? (int) (m / 1000) + " km" : (int) m + " m";
        DA.cerne(g, DA.NARROW_GRAS, s, x + l + 6 * S, y - 3 * S, 0xFFFFFF, CERNE, a, px(12) * S, 0, 1.5f * S);
    }

    private void dessinerCadre(GuiGraphics g, int mx, int my, float a) {
        float S = S();
        g.fill(0, 0, width, 22, Dessin.argb(0x121315, 0.85f * a));
        g.fill(0, height - 18, width, height, Dessin.argb(0x121315, 0.85f * a));
        DA.t(g, DA.NARROW_GRAS, Dessin.espace("CARTE DE L'ÎLE").replace("   ", "  "), 10, 6, 0xE9B45A, a, px(14), 0);
        long connus = lieux.stream().filter(Lieu::connu).count();
        String c = "Lieux découverts : " + connus + " / " + lieux.size();
        DA.t(g, DA.NARROW_GRAS, c, width - 10, 6, 0xECE8E1, a, px(14), 1f);
        String aide = "Molette : zoom   ·   Glisser : déplacer   ·   M ou Échap : fermer";
        DA.t(g, DA.ARCHIVO, aide, 10, height - 13, 0xC9C3B8, a, px(12), 0);
        if (my > 22 && my < height - 18) {
            double wx = vx + (mx - width / 2.0) / echelle, wz = vz + (my - height / 2.0) / echelle;
            String pos = "x " + Math.round(wx) + "   z " + Math.round(wz);
            if (DA.l(DA.ARCHIVO, aide) * px(12) + 30 + DA.l(DA.ARCHIVO, pos) * px(12) < width)
                DA.t(g, DA.ARCHIVO, pos, width - 10, height - 13, 0xC9C3B8, a, px(12), 1f);
        }
    }

    // ------------------------------------------------------------------ souris et clavier
    @Override
    public boolean mouseScrolled(double mx, double my, double dx, double dy) {
        double min = Math.min((width - 24) / (largeur * bpp), (height - 56) / (hauteur * bpp)) * 0.8, max = 0.6;
        double avant = echelle;
        echelle = Mth.clamp(echelle * (dy > 0 ? 1.25 : 0.8), min, max);
        // le point sous la souris reste sous la souris
        double wx = vx + (mx - width / 2.0) / avant, wz = vz + (my - height / 2.0) / avant;
        vx = wx - (mx - width / 2.0) / echelle;
        vz = wz - (my - height / 2.0) / echelle;
        return true;
    }

    @Override
    public boolean mouseClicked(double mx, double my, int b) {
        sx = mx;
        sy = my;
        glisse = b == 0;
        return true;
    }

    @Override
    public boolean mouseReleased(double mx, double my, int b) {
        glisse = false;
        return true;
    }

    @Override
    public boolean mouseDragged(double mx, double my, int b, double dx, double dy) {
        if (!glisse) return false;
        vx -= dx / echelle;
        vz -= dy / echelle;
        vx = Mth.clamp(vx, x0, x0 + largeur * bpp);
        vz = Mth.clamp(vz, z0, z0 + hauteur * bpp);
        return true;
    }

    @Override
    public boolean keyPressed(int key, int scan, int mods) {
        if (key == GLFW.GLFW_KEY_M) {
            onClose();
            return true;
        }
        return super.keyPressed(key, scan, mods);
    }

    @Override
    public void removed() {
        viderTuiles();
        super.removed();
    }

    @Override
    public void onClose() {
        if (!nouveaux.isEmpty() && !retenu) {
            retenu = true;
            retenirRevele();
        }
        super.onClose();
    }

    /** Démonstration : ouvre la carte avec des données d'essai. */
    private static boolean demo;
    private static double demoZoom = 0;

    /** Démonstration zoomée autour du joueur (0 : l'île entière). */
    static void demoZoom(double e) {
        demoZoom = e;
    }

    static void demo(String json) {
        demo = true;
        recevoir(json);
    }
}
