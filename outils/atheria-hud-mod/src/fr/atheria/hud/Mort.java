package fr.atheria.hud;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.DeathScreen;
import net.minecraft.client.gui.screens.GenericMessageScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.TitleScreen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.FormattedCharSequence;
import net.neoforged.neoforge.client.event.ScreenEvent;

import java.lang.reflect.Field;
import java.util.List;

/**
 * Écran de mort (Mika 24/11) : fondu au noir rougeâtre, battement de cœur qui s'arrête, le jour atteint sur l'île, la cause
 * de la mort, puis deux choix. Remplace le « Vous êtes mort » rouge du jeu.
 */
final class Mort extends Screen {
    private final Component cause;
    private final long jour;
    private long ouverture;
    private int actifDans = 30; // comme le jeu : les boutons s'activent après un court instant
    private boolean envoye;
    private int survol = -1;

    // ce que le serveur dit de la mort (atheria_mort.js) : lieu (« à Kawéni »), qui (« un rôdeur », un pseudo), cause (msgId)
    private static String lieu = "", qui = "", causeId = "";
    private static boolean parJoueur, parFamille;

    static void recevoir(String l, String q, boolean joueur, boolean famille, String c) {
        lieu = l == null ? "" : l;
        qui = q == null ? "" : q;
        parJoueur = joueur;
        parFamille = famille;
        causeId = c == null ? "" : c;
    }

    private static String maj(String s) {
        return s == null || s.isEmpty() ? "" : Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    /** Légende du polaroid, comme une photo qu'on date : « À Kawéni, jour 12 ». */
    private String legende() {
        return lieu.isEmpty() ? "Jour " + jour + " sur l'île" : maj(lieu) + ", jour " + jour;
    }

    /** La phrase sous la photo, selon ce qui a tué (tournures sans accord, on ne connaît pas le genre du joueur). */
    private static String phrase() {
        if (!qui.isEmpty()) return maj(qui) + (qui.startsWith("des ") ? " ont eu ta peau." : " a eu ta peau.");
        String c = causeId;
        if (c.equals("fall")) return "Une chute de trop.";
        if (c.equals("flyIntoWall")) return "Un choc de trop.";
        if (c.equals("drown")) return "L'eau a eu raison de toi.";
        if (c.equals("lava") || c.equals("inFire") || c.equals("onFire") || c.equals("hotFloor") || c.equals("campfire")) return "Le feu a eu raison de toi.";
        if (c.startsWith("explosion") || c.equals("fireworks") || c.equals("badRespawnPoint")) return "L'explosion ne t'a laissé aucune chance.";
        if (c.equals("starve")) return "La faim a eu raison de toi.";
        if (c.equals("magic") || c.equals("indirectMagic") || c.equals("wither") || c.equals("dragonBreath")) return "L'air empoisonné a eu raison de toi.";
        if (c.equals("freeze")) return "Le froid a eu raison de toi.";
        if (c.equals("inWall") || c.equals("cramming") || c.equals("fallingBlock") || c.equals("anvil") || c.equals("fallingStalactite")) return "La roche a eu raison de toi.";
        if (c.equals("cactus") || c.equals("sweetBerryBush") || c.equals("stalagmite")) return "Les épines ont eu raison de toi.";
        if (c.equals("lightningBolt")) return "La foudre est tombée sur toi.";
        if (c.equals("outOfWorld") || c.equals("outsideBorder")) return "Le vide a eu raison de toi.";
        return "L'île a eu raison de toi.";
    }

    // la photo est prise un peu après la mort, caméra derrière le joueur : on voit son corps tomber (façon killcam)
    private static net.minecraft.client.CameraType cameraAvant;
    private boolean photoPrise;

    private Mort(Component cause, long jour) {
        super(Component.literal("Mort"));
        this.cause = cause;
        this.jour = jour;
        ouverture = Dessin.maintenant();
    }

    static void ouverture(ScreenEvent.Opening ev) {
        Dialogue.ouverture(ev);
        if (!(ev.getNewScreen() instanceof DeathScreen d)) return;
        try {
            Field f = DeathScreen.class.getDeclaredField("causeOfDeath");
            f.setAccessible(true);
            Field h = DeathScreen.class.getDeclaredField("hardcore");
            h.setAccessible(true);
            if (h.getBoolean(d)) return; // mode extrême : on laisse l'écran du jeu
            var mc = Minecraft.getInstance();
            long jour = mc.level == null ? 0 : mc.level.getDayTime() / 24000L + 1;
            Screen avant = ev.getCurrentScreen();
            if (avant instanceof Mort) {
                ev.setCanceled(true); // notre écran est déjà là
                return;
            }
            if (avant != null || enAttente != null) {
                // Un écran est ouvert (chargement du terrain à la connexion d'un joueur mort, inventaire, chat...) : pas de
                // photo possible, notre écran le remplace tout de suite. Annuler seulement laissait l'ancien écran à
                // l'image : joueur bloqué sur « Chargement du terrain » (test du 4/12). Et si la photo est déjà en
                // attente, le jeu qui redemande son écran ne remet pas l'attente à zéro.
                if (enAttente != null) {
                    ev.setCanceled(true);
                    return;
                }
                photo = null;
                Mort m = new Mort((Component) f.get(d), jour);
                m.photoPrise = true;
                ev.setNewScreen(m);
                AtheriaHud.LOG.info("[HUD] mort : écran ouvert à la place de {}", avant.getClass().getSimpleName());
                mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.WARDEN_HEARTBEAT, 0.6f, 0.9f));
                return;
            }
            // Caméra derrière le joueur seulement s'il était à la première personne. En vue de dos ou à l'épaule
            // (Shoulder Surfing), on n'y touche pas : la reposer au retour cassait la vue à l'épaule (test du 4/12 :
            // caméra collée au visage après « Revenir »)
            if (mc.options.getCameraType().isFirstPerson()) {
                cameraAvant = mc.options.getCameraType();
                mc.options.setCameraType(net.minecraft.client.CameraType.THIRD_PERSON_BACK);
            }
            photo = null;
            // l'écran n'ouvre qu'après la photo : sans écran ouvert, les mods d'animation (WATUT) ne mettent pas le
            // joueur en pose « dans un menu » ; on ne voit que son corps qui tombe
            enAttente = new Mort((Component) f.get(d), jour);
            attenteDepuis = Dessin.maintenant();
            cadrer(mc);
            ev.setCanceled(true);
            AtheriaHud.LOG.info("[HUD] mort : photo dans 0,6 s, caméra {} (avant {})", mc.options.getCameraType(), cameraAvant);
            mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.WARDEN_HEARTBEAT, 0.6f, 0.9f));
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] écran de mort : {}", e.toString());
        }
    }

    /** Regard posé sur le corps pour la photo (le joueur est mort, rien ne bouge plus sa tête). */
    private static final float REGARD_PHOTO = 38f;

    /**
     * La caméra (derrière le joueur) tourne autour de sa tête : on lui fait regarder un peu vers le bas pour que le corps
     * qui tombe soit au milieu de la photo. Test du 4/12 : un joueur qui regardait l'horizon, ou en l'air, n'avait que
     * le ciel et le décor sur le polaroïd, le corps tombait hors du cadre.
     */
    private static void cadrer(Minecraft mc) {
        if (mc.player == null) return;
        mc.player.setXRot(REGARD_PHOTO);
        mc.player.xRotO = REGARD_PHOTO;
    }

    /** Démonstration : l'écran tel qu'il s'ouvre à la mort. */
    static void demo() {
        var mc = Minecraft.getInstance();
        if (cameraAvant == null) cameraAvant = mc.options.getCameraType();
        mc.options.setCameraType(net.minecraft.client.CameraType.THIRD_PERSON_BACK);
        photo = null;
        recevoir("à Kawéni", "un rôdeur", false, true, "mob");
        enAttente = new Mort(Component.literal("Mika a été tué par un rôdeur"), 12);
        attenteDepuis = Dessin.maintenant();
    }

    private static Mort enAttente;
    private static long attenteDepuis;

    /** Pendant l'écran de mort (et la photo juste avant), le HUD est caché : rien ne passe sous le texte ni sur la photo. */
    static void cacherHud(net.neoforged.neoforge.client.event.RenderGuiLayerEvent.Pre ev) {
        if (enAttente != null || Minecraft.getInstance().screen instanceof Mort) ev.setCanceled(true);
    }

    /** Avant le dessin du HUD (le monde seul est à l'image) : 0,6 s après la mort (le corps tombe encore : à 1 s il part en fumée), la photo, puis l'écran. */
    static void avantHud(net.neoforged.neoforge.client.event.RenderGuiEvent.Pre ev) {
        if (enAttente == null) return;
        var mc = Minecraft.getInstance();
        if (mc.player == null || mc.level == null) { enAttente = null; return; }
        cadrer(mc);
        if (Dessin.maintenant() - attenteDepuis < 600) return;
        photographier();
        AtheriaHud.LOG.info("[HUD] mort : photo prise après {} ms, caméra {}", Dessin.maintenant() - attenteDepuis, mc.options.getCameraType());
        Mort m = enAttente;
        enAttente = null;
        m.photoPrise = true;
        m.ouverture = Dessin.maintenant() - 500;
        mc.setScreen(m);
    }

    /**
     * Secours : si l'image du HUD n'est jamais dessinée (un autre mod la coupe à la mort), l'écran s'ouvre quand même
     * au bout de 1,5 s, sans photo. Avant (test de Mika du 4/12), le joueur restait bloqué sur le monde sans écran de mort.
     */
    static void secours() {
        if (enAttente == null) return;
        var mc = Minecraft.getInstance();
        if (mc.level == null) {
            enAttente = null;
            return;
        }
        if (Dessin.maintenant() - attenteDepuis < 1500) return;
        AtheriaHud.LOG.warn("[HUD] mort : pas d'image du HUD depuis 1,5 s, écran ouvert sans photo");
        Mort m = enAttente;
        enAttente = null;
        m.photoPrise = true;
        m.ouverture = Dessin.maintenant() - 500;
        mc.setScreen(m);
    }

    @Override
    public void removed() {
        var mc = Minecraft.getInstance();
        if (cameraAvant != null) mc.options.setCameraType(cameraAvant);
        cameraAvant = null;
        lieu = qui = causeId = "";
    }

    @Override
    public boolean shouldCloseOnEsc() {
        return false;
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void tick() {
        if (actifDans > 0) actifDans--;
        var p = Minecraft.getInstance().player;
        if (envoye && p != null && !p.isDeadOrDying()) Minecraft.getInstance().setScreen(null);
        long age = Dessin.maintenant() - ouverture;
        if (age > 900 && age < 1000 || age > 1900 && age < 2000)
            Minecraft.getInstance().getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.WARDEN_HEARTBEAT, 0.5f, 0.6f));
    }

    // ------------------------------------------------------------------ planche C5 : le polaroid qui brûle
    private float S = 1, OX, OY;

    private void planche() {
        S = Math.min(width / 960f, height / 540f);
        OX = (width - 960 * S) / 2f;
        OY = (height - 540 * S) / 2f;
    }

    private static float px(float css) {
        return css / 11.5f;
    }

    /** Zones des deux choix, en pixels de l'écran : {x, y, l, h}. */
    private float[][] boutons() {
        planche();
        float e = px(16);
        float l0 = DA.l(DA.ARCHIVO_GRAS, espace("REVENIR")) * e + 12, l1 = DA.l(DA.ARCHIVO_GRAS, espace("QUITTER L'ÎLE")) * e + 12;
        float x0 = 480 - (l0 + 60 + l1) / 2f;
        float[][] b = {{x0, 450, l0, 40}, {x0 + l0 + 60, 450, l1, 40}};
        for (float[] z : b) {
            z[0] = OX + z[0] * S;
            z[1] = OY + z[1] * S;
            z[2] *= S;
            z[3] *= S;
        }
        return b;
    }

    private static String espace(String s) {
        return Dessin.espace(s).replace("   ", "  ");
    }

    // la photo : ce que le joueur voyait au moment de mourir
    private static final net.minecraft.resources.ResourceLocation PHOTO = AtheriaHud.rl("mort_photo");
    private static net.minecraft.client.renderer.texture.DynamicTexture photo;

    private static void photographier() {
        try {
            var mc = Minecraft.getInstance();
            com.mojang.blaze3d.platform.NativeImage tout = net.minecraft.client.Screenshot.takeScreenshot(mc.getMainRenderTarget());
            int H = tout.getHeight(), W = tout.getWidth();
            int ch = Math.round(H * 0.8f), cw = Math.min(W, Math.round(ch * 248f / 230f));
            com.mojang.blaze3d.platform.NativeImage petite = new com.mojang.blaze3d.platform.NativeImage(496, 460, false);
            tout.resizeSubRectTo((W - cw) / 2, (H - ch) / 2, cw, ch, petite);
            tout.close();
            if (photo != null) photo.close();
            photo = new net.minecraft.client.renderer.texture.DynamicTexture(petite);
            mc.getTextureManager().register(PHOTO, photo);
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] photo de la mort : {}", e.toString());
            photo = null;
        }
    }

    @Override
    public boolean mouseClicked(double x, double y, int b) {
        if (b != 0 || actifDans > 0 || envoye) return false;
        float[][] z = boutons();
        for (int i = 0; i < z.length; i++) {
            if (x >= z[i][0] && x < z[i][0] + z[i][2] && y >= z[i][1] && y < z[i][1] + z[i][3]) {
                choisir(i);
                return true;
            }
        }
        return false;
    }

    @Override
    public boolean keyPressed(int k, int s, int m) {
        if (actifDans <= 0 && !envoye && (k == 257 || k == 335 || k == 32)) {
            choisir(0);
            return true;
        }
        return super.keyPressed(k, s, m);
    }

    private void choisir(int i) {
        var mc = Minecraft.getInstance();
        mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK.value(), 1f, 0.5f));
        if (i == 0) {
            envoye = true;
            if (mc.player != null) mc.player.respawn();
        } else {
            boolean local = mc.isLocalServer();
            if (mc.level != null) mc.level.disconnect();
            if (local) mc.disconnect(new GenericMessageScreen(Component.translatable("menu.savingLevel")));
            else mc.disconnect();
            mc.setScreen(new TitleScreen());
        }
    }

    @Override
    public void renderBackground(GuiGraphics g, int mx, int my, float pt) {
        float a = Dessin.lisse((Dessin.maintenant() - ouverture) / 1800f);
        g.fill(0, 0, width, height, Dessin.argb(0x140C0B, 0.45f + 0.5f * a));
        Dessin.texture(g, Dessin.VIGNETTE, 0, 0, width, height, 0.35f, 0.08f, 0.06f, 0.5f * a);
    }

    @Override
    public void render(GuiGraphics g, int mx, int my, float pt) {
        float t0 = (Dessin.maintenant() - ouverture) / 1000f;
        renderBackground(g, mx, my, pt);
        planche();
        float t = t0 - 0.5f;
        g.pose().pushPose();
        g.pose().translate(OX, OY, 0);
        g.pose().scale(S, S, 1f);
        // le polaroid tombe sur la table
        float ap = Dessin.lisse((t - 0.4f) / 0.6f);
        float chute = 1f + (1f - ap) * 0.08f;
        g.pose().pushPose();
        g.pose().translate(480, 204, 0);
        g.pose().scale(chute, chute, 1f);
        g.pose().mulPose(com.mojang.math.Axis.ZP.rotationDegrees(-3f));
        g.pose().translate(-140, -170, 0);
        DA.rect(g, 4, 14, 280, 340, 0x000000, 0.45f * ap);
        DA.rect(g, 0, 0, 280, 340, 0xF2EEE4, ap);
        float fx = 16, fy = 16, fw = 248, fh = 230;
        DA.rect(g, fx, fy, fw, fh, 0x2B2F2C, ap);
        if (photo != null) {
            com.mojang.blaze3d.systems.RenderSystem.enableBlend();
            g.setColor(1f, 1f, 1f, ap);
            g.blit(PHOTO, (int) fx, (int) fy, (int) fw, (int) fh, 0f, 0f, 496, 460, 496, 460);
            g.setColor(1f, 1f, 1f, 1f);
        }
        // la photo se révèle (comme un vrai polaroid), avec le coin sombre de l'objectif
        Dessin.texture(g, Dessin.VIGNETTE, fx, fy, fw, fh, 0f, 0f, 0f, 0.6f * ap);
        float revele = Dessin.lisse((t - 0.6f) / 2.2f);
        DA.rect(g, fx, fy, fw, fh, 0xD9D2C2, (1f - revele) * 0.85f * ap);
        // le coin qui brûle et s'étend
        float b = Dessin.lisse((t - 1.4f) / 2.6f) * 1f + Math.max(0, t - 4f) * 0.03f;
        if (b > 0.01f) brulure(g, fx + fw - 25, fy + 25, 78 * Math.min(1.6f, b), fx, fy, fx + fw, fy + fh, ap, t);
        float ac = Dessin.lisse((t - 1.2f) / 1.0f) * ap;
        String leg = legende();
        float el = Math.min(px(32), 250f / Math.max(1f, DA.l(DA.CRAYON, leg)));
        DA.t(g, DA.CRAYON, leg, 140, fy + fh + 16 + (px(32) - el) * 5, 0x1C1A18, ac, el, 0.5f);
        g.pose().popPose();

        float a3 = Dessin.lisse((t - 2.0f) / 1.0f);
        {
            java.util.List<String> l = DA.lignes(DA.NARROW_GRAS, phrase(), 620, px(20));
            float yy = 398;
            for (String s : l) {
                DA.t(g, DA.NARROW_GRAS, s, 480, yy, 0xE6DDD4, a3, px(20), 0.5f);
                yy += 24;
            }
        }
        g.pose().popPose();

        float a4 = Dessin.lisse((t - 2.6f) / 0.8f);
        float[][] z = boutons();
        String[] txt = {espace("REVENIR"), espace("QUITTER L'ÎLE")};
        survol = -1;
        g.pose().pushPose();
        g.pose().translate(OX, OY, 0);
        g.pose().scale(S, S, 1f);
        for (int i = 0; i < 2; i++) {
            boolean s = actifDans <= 0 && !envoye && mx >= z[i][0] && mx < z[i][0] + z[i][2] && my >= z[i][1] && my < z[i][1] + z[i][3];
            if (s) survol = i;
            float bx = (z[i][0] - OX) / S, by = (z[i][1] - OY) / S, bl = z[i][2] / S;
            int c = s ? 0xFFFFFF : i == 0 ? 0xF2EEE4 : 0xB8AFA6;
            float aa = a4 * (actifDans > 0 ? 0.5f : 1f);
            DA.t(g, DA.ARCHIVO_GRAS, txt[i], bx + 6, by + 12, c, aa, px(16), 0);
            DA.rect(g, bx, by + 38, bl, 2, s ? Dessin.ROUGE : 0xF2EEE4, aa * (s ? 1f : i == 0 ? 1f : 0.35f));
        }
        g.pose().popPose();
    }

    /** Brûlure ronde (cœur charbonneux, bord brun, lisière orange qui vacille), coupée au cadre de la photo. */
    private static void brulure(GuiGraphics g, float cx, float cy, float R, float x0, float y0, float x1, float y1, float a, float t) {
        float vac = 0.85f + 0.15f * (float) Math.sin(t * 9f) * (float) Math.sin(t * 5.3f);
        disque(g, cx, cy, R * 0.72f, 0xC86E28, 0.6f * a * vac, x0, y0, x1, y1);
        disque(g, cx, cy, R * 0.65f, 0x6B2E12, a, x0, y0, x1, y1);
        disque(g, cx, cy, R * 0.52f, 0x3A170C, a, x0, y0, x1, y1);
        disque(g, cx, cy, R * 0.4f, 0x120806, a, x0, y0, x1, y1);
    }

    private static void disque(GuiGraphics g, float cx, float cy, float r, int rgb, float a, float x0, float y0, float x1, float y1) {
        if (a <= 0.01f || r < 0.5f) return;
        for (float dy = -r; dy <= r; dy += 1f) {
            float yy = cy + dy;
            if (yy < y0 || yy + 1 > y1) continue;
            float dx = (float) Math.sqrt(Math.max(0, r * r - dy * dy));
            float xa = Math.max(x0, cx - dx), xb = Math.min(x1, cx + dx);
            if (xb > xa) DA.rect(g, xa, yy, xb - xa, 1, rgb, a);
        }
    }
}
