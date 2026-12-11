package fr.atheria.hud;

import com.mojang.blaze3d.platform.GlUtil;
import com.mojang.blaze3d.platform.InputConstants;
import com.mojang.blaze3d.platform.NativeImage;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.client.Screenshot;
import net.minecraft.client.gui.screens.ChatScreen;
import net.minecraft.client.gui.screens.PauseScreen;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.neoforged.neoforge.client.event.RegisterKeyMappingsEvent;
import net.neoforged.neoforge.network.PacketDistributor;
import org.lwjgl.glfw.GLFW;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.lang.reflect.Constructor;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Retours des testeurs (Mika 28/11) : « enregistrer les quelques secondes avant l'apparition d'un bug ».
 * Pour les opérateurs seulement (les bêta-testeurs), et seulement s'ils l'ont accepté (captures_bug=oui dans
 * config/atheria-confiance.properties ; un voyant « REC » le rappelle à l'écran) :
 *  - une petite capture d'écran toutes les 3 s pendant le jeu, les 5 dernières gardées (pas pendant le chat ni la pause) ;
 *  - la touche « Marquer un bug » (F8 par défaut) fige ces captures, en prend une plus grande tout de suite, prévient
 *    le serveur (qui fige de son côté les 90 dernières secondes du joueur) et ouvre le chat avec « /bug » déjà écrit ;
 *  - quand le serveur a enregistré le retour, il demande les captures : elles partent par le canal KubeJS
 *    « atheria_bug », en morceaux, avec quelques mesures du client (images par seconde, écran, distance de vue...).
 * Les autres joueurs (et un opérateur qui n'a pas accepté) n'ont rien de tout ça : F8 ouvre juste le chat avec « /bug ».
 * 1.1.9 (Mika 5/12 : « le /bug doit montrer aussi le REC sur la pov du joueur ») : tous les joueurs, plus seulement les
 * opérateurs. Le voyant « REC » reste affiché ; seul un refus écrit (captures_bug=non) coupe les captures. Elles ne
 * quittent le PC qu'au moment d'un /bug.
 */
final class BugCapture {
    static final KeyMapping TOUCHE = new KeyMapping("key.atheria_hud.bug", InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_F8, "key.categories.atheria_hud");

    private static final long PERIODE_MS = 3000, MARQUE_VALIDE_MS = 10 * 60 * 1000;
    private static final int GARDEES = 5, LARGEUR_PETITE = 640, LARGEUR_MARQUE = 1280, MORCEAU = 18000;
    private static final float QUALITE = 0.6f;

    record Image(String nom, long quand, byte[] jpg) {}

    private static final Deque<Image> TOURNANTES = new ArrayDeque<>();
    private static List<Image> figees = null;
    private static long figeesQuand = 0;
    private static long derniere = 0;
    private static boolean marqueDemandee = false;
    private static int mesures = 0;
    private static com.mojang.blaze3d.pipeline.TextureTarget reduit = null;
    private static boolean reduitKo = false;
    private static final Deque<CompoundTag> ENVOIS = new ArrayDeque<>();
    private static final int[] IPS = new int[90];
    private static int ipsN = 0;
    private static long ipsDerniere = 0;
    private static final ExecutorService CODEUR = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "Atheria HUD captures");
        t.setDaemon(true);
        t.setPriority(Thread.MIN_PRIORITY);
        return t;
    });
    private static int essaiDans = Integer.getInteger("atheria.hud.bugtest", 0) * 20;
    private static Constructor<?> charge = null;
    private static boolean chargeAbsente = false;

    static void touches(RegisterKeyMappingsEvent ev) {
        ev.register(TOUCHE);
    }

    /** Captures seulement pour un opérateur qui l'a accepté (captures_bug=oui dans config/atheria-confiance.properties). */
    private static boolean testeur(Minecraft mc) {
        return mc.player != null && Confiance.capturesBug();
    }

    /** Petit voyant « REC » quand le tampon de captures tourne : à droite de l'icône du micro du chat vocal, sous le chat. */
    static void voyant(net.minecraft.client.gui.GuiGraphics g, net.minecraft.client.DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.options.hideGui || mc.screen != null || mc.level == null || !testeur(mc)) return;
        int y = g.guiHeight() - 27;
        float a = 0.55f + 0.25f * (float) Math.sin(System.currentTimeMillis() / 400.0);
        g.fill(37, y + 1, 41, y + 5, Dessin.argb(0xD8352A, a));
        g.drawString(mc.font, "REC", 44, y, Dessin.argb(0xE8E2D4, 0.7f), true);
    }

    /** Chaque tick client : la touche, et un morceau de capture à envoyer s'il y en a. */
    static void tick() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null) {
            ENVOIS.clear();
            return;
        }
        long now = System.currentTimeMillis();
        if (now - ipsDerniere >= 1000) {
            ipsDerniere = now;
            IPS[ipsN++ % IPS.length] = mc.getFps();
        }
        // essais sur la copie cloud (sans clavier) : -Datheria.hud.bugtest=<secondes après l'arrivée>
        if (essaiDans > 0 && mc.level != null && --essaiDans == 0) {
            AtheriaHud.LOG.info("[HUD] essai : touche F8 simulée (testeur {})", testeur(mc));
            presser(mc);
        }
        while (TOUCHE.consumeClick()) {
            if (mc.screen == null) presser(mc);
        }
        CompoundTag d = ENVOIS.poll();
        if (d != null) envoyer(d);
    }

    private static void presser(Minecraft mc) {
        if (testeur(mc)) {
            marqueDemandee = true; // la capture se fait à la prochaine image, puis le chat s'ouvre
        } else {
            envoyer(marque(mc));
            mc.setScreen(new ChatScreen("/bug "));
        }
    }

    /** Après chaque image : capture tournante toutes les 3 s, ou capture de la marque. */
    static void image() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.level == null || !testeur(mc)) {
            marqueDemandee = false;
            return;
        }
        long now = System.currentTimeMillis();
        if (marqueDemandee) {
            marqueDemandee = false;
            figees = new ArrayList<>(TOURNANTES);
            figeesQuand = now;
            capturer(mc, LARGEUR_MARQUE, "marque", now, true);
            envoyer(marque(mc));
            mc.setScreen(new ChatScreen("/bug "));
            return;
        }
        if (now - derniere < PERIODE_MS) return;
        if (mc.screen instanceof ChatScreen || mc.screen instanceof PauseScreen || mc.isPaused()) return;
        derniere = now;
        capturer(mc, LARGEUR_PETITE, "avant", now, false);
    }

    private static void capturer(Minecraft mc, int largeur, String nom, long quand, boolean marque) {
        NativeImage plein = null, petit = null;
        long t0 = System.nanoTime();
        try {
            // 1.1.9 : relire toute l'image (2560 de large) coutait 40 a 80 ms toutes les 3 s, un a-coup visible.
            // La carte graphique reduit d'abord l'image dans un petit tampon, et on ne relit que ce petit tampon.
            com.mojang.blaze3d.pipeline.RenderTarget cible = mc.getMainRenderTarget();
            int w = Math.min(largeur, cible.width), h = Math.max(1, cible.height * w / cible.width);
            try {
                if (reduitKo) throw new IllegalStateException("deja en echec");
                if (reduit == null || reduit.width != w || reduit.height != h) {
                    if (reduit != null) reduit.destroyBuffers();
                    reduit = new com.mojang.blaze3d.pipeline.TextureTarget(w, h, false, Minecraft.ON_OSX);
                }
                com.mojang.blaze3d.platform.GlStateManager._glBindFramebuffer(org.lwjgl.opengl.GL30.GL_READ_FRAMEBUFFER, cible.frameBufferId);
                com.mojang.blaze3d.platform.GlStateManager._glBindFramebuffer(org.lwjgl.opengl.GL30.GL_DRAW_FRAMEBUFFER, reduit.frameBufferId);
                com.mojang.blaze3d.platform.GlStateManager._glBlitFrameBuffer(0, 0, cible.width, cible.height, 0, 0, w, h, org.lwjgl.opengl.GL11.GL_COLOR_BUFFER_BIT, org.lwjgl.opengl.GL11.GL_LINEAR);
                cible.bindWrite(true);
                petit = Screenshot.takeScreenshot(reduit);
            } catch (Throwable t) {
                if (!reduitKo) { reduitKo = true; AtheriaHud.LOG.warn("[HUD] capture reduite impossible, ancienne methode : {}", t.toString()); }
                cible.bindWrite(true);
                plein = Screenshot.takeScreenshot(cible);
                if (petit != null) petit.close();
                petit = new NativeImage(w, h, false);
                plein.resizeSubRectTo(0, 0, plein.getWidth(), plein.getHeight(), petit);
            }
            int[] px = new int[w * h];
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
                int c = petit.getPixelRGBA(x, y); // ABGR
                px[y * w + x] = ((c & 0xFF) << 16) | (c & 0xFF00) | ((c >> 16) & 0xFF);
            }
            final int fw = w, fh = h;
            CODEUR.execute(() -> {
                byte[] jpg = jpeg(px, fw, fh);
                if (jpg == null) return;
                Image im = new Image(nom, quand, jpg);
                AtheriaHud.LOG.debug("[HUD] capture {} {} octets", nom, jpg.length);
                Minecraft.getInstance().execute(() -> {
                    if (marque) {
                        if (figees != null && figeesQuand == quand) figees.add(im);
                    } else {
                        TOURNANTES.addLast(im);
                        while (TOURNANTES.size() > GARDEES) TOURNANTES.removeFirst();
                    }
                });
            });
        } catch (Throwable t) {
            AtheriaHud.LOG.warn("[HUD] capture du retour : {}", t.toString());
        } finally {
            if (plein != null) plein.close();
            if (petit != null) petit.close();
            long ms = (System.nanoTime() - t0) / 1_000_000;
            if (mesures < 8 || ms > 25) { mesures++; AtheriaHud.LOG.info("[HUD] capture du retour ({}) : {} ms sur le fil de rendu", nom, ms); }
        }
    }

    private static byte[] jpeg(int[] px, int w, int h) {
        try {
            BufferedImage bi = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
            bi.setRGB(0, 0, w, h, px, 0, w);
            ImageWriter wr = ImageIO.getImageWritersByFormatName("jpg").next();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            try (MemoryCacheImageOutputStream ios = new MemoryCacheImageOutputStream(out)) {
                wr.setOutput(ios);
                ImageWriteParam p = wr.getDefaultWriteParam();
                p.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                p.setCompressionQuality(QUALITE);
                wr.write(null, new IIOImage(bi, null, null), p);
            } finally {
                wr.dispose();
            }
            return out.toByteArray();
        } catch (Throwable t) {
            AtheriaHud.LOG.warn("[HUD] jpeg : {}", t.toString());
            return null;
        }
    }

    private static CompoundTag marque(Minecraft mc) {
        CompoundTag d = new CompoundTag();
        d.putString("t", "marque");
        d.putString("client", client(mc));
        return d;
    }

    /** Ce que le client sait et pas le serveur : images par seconde, écran, réglages. */
    private static String client(Minecraft mc) {
        StringBuilder s = new StringBuilder();
        int n = Math.min(ipsN, IPS.length), min = Integer.MAX_VALUE, somme = 0;
        for (int i = 0; i < n; i++) {
            int v = IPS[(ipsN - 1 - i) % IPS.length];
            min = Math.min(min, v);
            somme += v;
        }
        s.append("images/s ").append(mc.getFps());
        if (n > 0) s.append(" (moyenne ").append(somme / n).append(", plus bas ").append(min).append(" sur ").append(n).append(" s)");
        s.append(" ; écran ").append(mc.getWindow().getWidth()).append('x').append(mc.getWindow().getHeight());
        s.append(" ; distance de vue ").append(mc.options.renderDistance().get());
        s.append(" ; échelle ").append(mc.options.guiScale().get());
        Runtime r = Runtime.getRuntime();
        s.append(" ; mémoire ").append((r.totalMemory() - r.freeMemory()) >> 20).append('/').append(r.maxMemory() >> 20).append(" Mo");
        try {
            s.append(" ; carte graphique ").append(GlUtil.getRenderer());
        } catch (Throwable ignore) {
        }
        try {
            Object api = Class.forName("net.irisshaders.iris.api.v0.IrisApi").getMethod("getInstance").invoke(null);
            s.append(" ; shaders ").append((Boolean) api.getClass().getMethod("isShaderPackInUse").invoke(api) ? "oui" : "non");
        } catch (Throwable ignore) {
        }
        if (mc.screen != null) s.append(" ; écran ouvert ").append(mc.screen.getClass().getSimpleName());
        return s.toString();
    }

    /** Le serveur a enregistré le retour n : on lui envoie les captures (celles de la marque si elle est récente). */
    static void demande(int n) {
        Minecraft mc = Minecraft.getInstance();
        if (!testeur(mc)) return;
        long now = System.currentTimeMillis();
        List<Image> liste = figees != null && now - figeesQuand < MARQUE_VALIDE_MS ? figees : new ArrayList<>(TOURNANTES);
        figees = null;
        CompoundTag meta = new CompoundTag();
        meta.putString("t", "meta");
        meta.putInt("n", n);
        meta.putString("client", client(mc));
        meta.putInt("images", liste.size());
        ENVOIS.add(meta);
        int k = 0;
        for (Image im : liste) {
            k++;
            long avant = Math.round((now - im.quand()) / 1000.0);
            String nom = (im.nom().equals("marque") ? "marque" : k + "-avant") + "-" + avant + "s.jpg";
            byte[] b = im.jpg();
            int parts = (b.length + MORCEAU - 1) / MORCEAU;
            for (int i = 0; i < parts; i++) {
                CompoundTag d = new CompoundTag();
                d.putString("t", "image");
                d.putInt("n", n);
                d.putString("nom", nom);
                d.putInt("i", i);
                d.putInt("parts", parts);
                int a = i * MORCEAU, l = Math.min(MORCEAU, b.length - a);
                // en texte (base64) : le serveur KubeJS sait mieux écrire du texte que des octets
                d.putString("d", java.util.Base64.getEncoder().encodeToString(java.util.Arrays.copyOfRange(b, a, a + l)));
                ENVOIS.add(d);
            }
        }
    }

    private static void envoyer(CompoundTag d) {
        try {
            if (charge == null && !chargeAbsente) {
                charge = Class.forName("dev.latvian.mods.kubejs.net.SendDataFromClientPayload").getConstructor(String.class, CompoundTag.class);
            }
            if (charge == null) return;
            PacketDistributor.sendToServer((CustomPacketPayload) charge.newInstance("atheria_bug", d));
        } catch (ClassNotFoundException e) {
            chargeAbsente = true;
        } catch (Throwable t) {
            AtheriaHud.LOG.warn("[HUD] envoi au serveur : {}", t.toString());
        }
    }

    static void tout() {
        ENVOIS.clear();
        TOURNANTES.clear();
        figees = null;
    }
}
