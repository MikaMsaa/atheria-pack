package fr.atheria.accueil.client;

import java.io.InputStream;
import java.lang.reflect.Field;
import java.nio.ByteBuffer;
import java.nio.IntBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Random;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;

import org.lwjgl.stb.STBImage;
import org.lwjgl.system.MemoryStack;
import org.lwjgl.system.MemoryUtil;

import com.mojang.blaze3d.platform.NativeImage;
import com.mojang.blaze3d.systems.RenderSystem;

import fr.atheria.accueil.AtheriaAccueil;
import net.minecraft.Util;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Renderable;
import net.minecraft.client.gui.components.events.GuiEventListener;
import net.minecraft.client.gui.screens.ConnectScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.client.gui.screens.LevelLoadingScreen;
import net.minecraft.client.gui.screens.LoadingOverlay;
import net.minecraft.client.gui.screens.ReceivingLevelScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.progress.StoringChunkProgressListener;
import net.minecraft.server.packs.resources.ReloadInstance;
import net.minecraft.util.Mth;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.fml.loading.FMLPaths;
import net.neoforged.neoforge.client.ClientHooks;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.ScreenEvent;

/**
 * Écrans de chargement d'Atheria : des cartes de lore (une photo de l'île, le nom du lieu, un thème,
 * un titre et un court texte), qui changent selon leur temps de lecture (8 à 16 s, fondu de 1,6 s,
 * zoom lent). Démarrage du jeu, connexion au serveur, réception du monde, chargement d'un monde solo.
 * Ordre mélangé, cartes vues mémorisées (config/atheria_accueil/chargement.txt) : toutes les cartes
 * passent avant qu'une revienne, même d'une session à l'autre. Trois photos au plus en mémoire : la suivante se décode pendant la lecture.
 * Les images sont décodées hors du gestionnaire de ressources (STB, déjà fourni par Minecraft) :
 * elles s'affichent donc aussi pendant le tout premier chargement du jeu.
 */
@EventBusSubscriber(modid = AtheriaAccueil.MODID, value = Dist.CLIENT)
public final class Chargement {
    private static final long FONDU = 1600;
    private static final float REF = 2880f;          // largeur de référence des images de texte
    private static final int MARGE = 24;             // marge d'ombre autour des textes
    private static final int AMBRE = 0xFFD9A35B;
    private static final String DOSSIER = "/assets/" + AtheriaAccueil.MODID + "/textures/gui/chargement/";

    /** Une carte : photo d'un lieu, nom du lieu, bloc de texte (thème, titre, lore), durée de lecture. */
    private static final class Carte {
        final String id;
        final long duree;
        final Image photo, lieu, texte;
        Carte(String id, long duree) {
            this.id = id;
            this.duree = duree;
            photo = new Image("photo_" + id + ".jpg");
            lieu = new Image("lieu_" + id + ".png");
            texte = new Image("carte_" + id + ".png");
        }
        Image[] images() { return new Image[] { photo, lieu, texte }; }
        boolean prete() { return photo.etat == PRETE && lieu.etat == PRETE && texte.etat == PRETE; }
        boolean ratee() { return photo.etat == RATEE || lieu.etat == RATEE || texte.etat == RATEE; }
    }

    private static final int VIDE = 0, EN_COURS = 1, DECODEE = 2, PRETE = 3, RATEE = 4;

    /** Une texture et sa taille, décodée en arrière-plan puis envoyée à la carte graphique. */
    private static final class Image {
        final String chemin;
        volatile int etat = VIDE;
        volatile NativeImage pixels;
        ResourceLocation id;
        int w, h;
        Image(String chemin) { this.chemin = chemin; }
    }

    private static final List<Carte> CARTES = new ArrayList<>();
    private static Image chiffres;
    private static ExecutorService fil;
    private static boolean lance;
    private static int compteur;
    // suite mélangée des cartes ; les cartes déjà vues sont gardées d'une session à l'autre :
    // on ne revoit une carte qu'après avoir vu toutes les autres
    private static final List<Carte> SUITE = new ArrayList<>();
    private static final Set<String> VUES = new LinkedHashSet<>();
    private static final Random HASARD = new Random();
    private static int pos;
    private static Carte avant;
    private static long debut, debutAvant, dernierDessin, pretDepuis = -1;
    private static float barre;

    private Chargement() {}

    // --- cartes et images ---
    private static void lancer() {
        if (lance) return;
        lance = true;
        fil = Executors.newSingleThreadExecutor(r -> {
            Thread t = new Thread(r, "Atheria chargement");
            t.setDaemon(true);
            t.setPriority(Thread.MIN_PRIORITY);
            return t;
        });
        try (InputStream in = Chargement.class.getResourceAsStream(DOSSIER + "cartes.txt")) {
            for (String l : new String(in.readAllBytes(), StandardCharsets.UTF_8).split("\\R")) {
                String[] p = l.trim().split(" ");
                if (p.length == 2) CARTES.add(new Carte(p[0], Long.parseLong(p[1])));
            }
        } catch (Throwable e) {
            AtheriaAccueil.LOG.warn("[Atheria accueil] liste des cartes de chargement illisible : {}", e.toString());
        }
        chiffres = new Image("chiffres.png");
        demander(chiffres);
        lireVues();
        if (!CARTES.isEmpty()) demander(carte(0));
    }

    private static Carte carte(int p) {
        while (p >= SUITE.size()) allonger();
        return SUITE.get(p);
    }

    /** Ajoute un tour mélangé de toutes les cartes lisibles, sans répéter la dernière carte. */
    private static void allonger() {
        List<Carte> l = new ArrayList<>();
        for (Carte c : CARTES) if (!c.ratee()) l.add(c);
        if (l.isEmpty()) l.add(CARTES.get(0));
        Collections.shuffle(l, HASARD);
        if (!SUITE.isEmpty() && l.size() > 1 && l.get(0) == SUITE.get(SUITE.size() - 1)) Collections.swap(l, 0, 1);
        SUITE.addAll(l);
    }

    private static Path fichierVues() {
        return FMLPaths.CONFIGDIR.get().resolve("atheria_accueil").resolve("chargement.txt");
    }

    /** Session précédente : les cartes pas encore vues de ce tour passent en premier. */
    private static void lireVues() {
        try {
            for (String l : Files.readAllLines(fichierVues(), StandardCharsets.UTF_8))
                for (Carte c : CARTES) if (c.id.equals(l.trim())) VUES.add(c.id);
        } catch (Throwable ignore) {
        }
        if (VUES.size() >= CARTES.size()) VUES.clear();
        List<Carte> l = new ArrayList<>();
        for (Carte c : CARTES) if (!VUES.contains(c.id)) l.add(c);
        Collections.shuffle(l, HASARD);
        SUITE.addAll(l);
    }

    /** Note la carte comme vue (petit fichier texte, écrit hors du fil de rendu). */
    private static void vue(Carte c) {
        int lisibles = 0;
        for (Carte k : CARTES) if (!k.ratee()) lisibles++;
        VUES.add(c.id);
        if (VUES.size() >= lisibles) {
            VUES.clear();
            VUES.add(c.id);
        }
        String s = String.join("\n", VUES) + "\n";
        Util.ioPool().execute(() -> {
            try {
                Files.createDirectories(fichierVues().getParent());
                Files.writeString(fichierVues(), s, StandardCharsets.UTF_8);
            } catch (Throwable ignore) {
            }
        });
    }

    private static void demander(Carte c) {
        for (Image im : c.images()) demander(im);
    }

    private static void demander(Image im) {
        if (im.etat != VIDE) return;
        im.etat = EN_COURS;
        fil.execute(() -> {
            try {
                lire(im);
                im.etat = DECODEE;
            } catch (Throwable e) {
                im.etat = RATEE;
                AtheriaAccueil.LOG.warn("[Atheria accueil] image de chargement illisible : {}", e.toString());
            }
        });
    }

    /** Fil de rendu : envoie à la carte graphique ce qui vient d'être décodé. */
    private static boolean envoyer(Image im) {
        if (im.etat == DECODEE) {
            DynamicTexture d = new DynamicTexture(im.pixels);
            im.pixels = null;
            d.setFilter(true, false);
            im.id = ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "chargement/dyn_" + compteur++);
            Minecraft.getInstance().getTextureManager().register(im.id, d);
            im.etat = PRETE;
        }
        return im.etat == PRETE;
    }

    private static boolean envoyer(Carte c) {
        boolean ok = true;
        for (Image im : c.images()) ok &= envoyer(im);
        return ok;
    }

    /** Libère la mémoire des cartes qui ne sont ni affichées ni la suivante (3 photos au plus). */
    private static void liberer(Carte garder1, Carte garder2, Carte garder3) {
        for (Carte c : CARTES) {
            if (c == garder1 || c == garder2 || c == garder3) continue;
            for (Image im : c.images()) {
                if (im.etat == PRETE) {
                    Minecraft.getInstance().getTextureManager().release(im.id);
                    im.etat = VIDE;
                } else if (im.etat == DECODEE) {
                    NativeImage n = im.pixels;
                    im.pixels = null;
                    if (n != null) n.close();
                    im.etat = VIDE;
                }
            }
        }
    }

    private static void lire(Image im) throws Exception {
        byte[] octets;
        try (InputStream in = Chargement.class.getResourceAsStream(DOSSIER + im.chemin)) {
            if (in == null) throw new IllegalStateException("absent : " + im.chemin);
            octets = in.readAllBytes();
        }
        ByteBuffer brut = MemoryUtil.memAlloc(octets.length);
        try (MemoryStack pile = MemoryStack.stackPush()) {
            brut.put(octets).flip();
            IntBuffer w = pile.mallocInt(1), h = pile.mallocInt(1), c = pile.mallocInt(1);
            ByteBuffer px = STBImage.stbi_load_from_memory(brut, w, h, c, 4);
            if (px == null) throw new IllegalStateException(im.chemin + " : " + STBImage.stbi_failure_reason());
            try {
                NativeImage n = new NativeImage(w.get(0), h.get(0), false);
                IntBuffer src = px.order(java.nio.ByteOrder.LITTLE_ENDIAN).asIntBuffer(); // octets R,G,B,A -> entier ABGR
                for (int y = 0, k = 0; y < n.getHeight(); y++)
                    for (int x = 0; x < n.getWidth(); x++, k++)
                        n.setPixelRGBA(x, y, src.get(k));
                im.w = n.getWidth();
                im.h = n.getHeight();
                im.pixels = n;
            } finally {
                STBImage.stbi_image_free(px);
            }
        } finally {
            MemoryUtil.memFree(brut);
        }
    }

    /**
     * Fait avancer les cartes : la suivante est décodée pendant qu'on lit la carte affichée, et
     * on ne change de carte que quand elle est prête (jamais d'écran vide). Après une pause de
     * plus d'une seconde (nouvel écran de chargement), on passe sans fondu à la carte suivante.
     */
    private static Carte avancer(long t) {
        if (CARTES.isEmpty()) return null;
        boolean pause = dernierDessin != 0 && t - dernierDessin > 1000;
        dernierDessin = t;
        Carte c = carte(pos);
        if (debut == 0) {
            demander(c);
            if (c.ratee()) {
                SUITE.remove(pos);
                return null;
            }
            if (!envoyer(c)) return null;
            debut = t;
            vue(c);
        }
        Carte n = carte(pos + 1);
        demander(n);
        envoyer(n);
        if (n.ratee()) SUITE.remove(pos + 1);
        else if (pause) {
            avant = null;
            if (n.prete()) {
                pos++;
                vue(n);
            }
            debut = t;                                    // sinon on garde la carte affichée
        } else if (t - debut >= c.duree && n.prete()) {
            avant = c;
            debutAvant = debut;
            pos++;
            debut = t;
            vue(n);
        }
        if (avant != null && t - debut >= FONDU) avant = null;
        Carte cour = carte(pos);
        liberer(cour, avant, carte(pos + 1));
        return cour;
    }

    // --- dessin commun ---
    /**
     * @param progres de 0 à 1, ou négatif si inconnu (barre qui défile)
     * @param alpha   opacité de l'ensemble (fondu de fin du démarrage)
     */
    static void dessiner(GuiGraphics g, int w, int h, float progres, float alpha) {
        g.fill(0, 0, w, h, ((int) (alpha * 255) << 24) | 0x0B0806);
        lancer();
        long t = System.currentTimeMillis();
        Carte c = avancer(t);
        if (c == null || !envoyer(chiffres)) return;
        if (pretDepuis < 0) pretDepuis = Util.getMillis();
        alpha *= Mth.clamp((Util.getMillis() - pretDepuis) / 600f, 0, 1);
        long s = t - debut;                               // temps depuis le début de cette carte
        Carte a = avant;
        RenderSystem.enableBlend();
        // photo précédente (pleine), puis la nouvelle par-dessus en fondu
        if (a != null) photo(g, w, h, a, t - debutAvant, alpha);
        photo(g, w, h, c, s, alpha * (a == null ? 1 : Mth.clamp(s / (float) FONDU, 0, 1)));
        // voile sombre du bas : #000d en bas, #0007 à 34 %, transparent à 60 %
        int a1 = (int) (0x77 * alpha), a2 = (int) (0xDD * alpha);
        g.fillGradient(0, (int) (h * 0.40f), w, (int) (h * 0.66f), 0, a1 << 24);
        g.fillGradient(0, (int) (h * 0.66f), w, h, a1 << 24, a2 << 24);
        // léger voile en haut pour lire le nom du lieu sur un ciel clair
        g.fillGradient(0, 0, w, (int) (h * 0.18f), ((int) (0x55 * alpha)) << 24, 0);
        float k = w / REF;
        // l'ancien texte s'efface, le nouveau apparaît après 0,5 s
        float sortie = 1 - Mth.clamp(s / 500f, 0, 1), entree = a == null ? Mth.clamp(s / 800f, 0, 1)
                : Mth.clamp((s - 500) / 800f, 0, 1);
        if (a != null && sortie > 0) textes(g, w, h, k, a, alpha * sortie);
        if (entree > 0) textes(g, w, h, k, c, alpha * entree);
        // barre fine ambre à 8 % du bas, pourcentage au-dessus à droite
        float bx = w * 0.06f, bw = w * 0.88f, by = h * 0.92f;
        float ep = Math.max(1f, h / 540f);
        RenderSystem.setShaderColor(1, 1, 1, alpha);
        rect(g, bx, by, bw, ep, 0x22FFFFFF);
        if (progres >= 0) {
            barre += (Mth.clamp(progres, 0, 1) - barre) * 0.15f;
            rect(g, bx, by, bw * barre, ep, AMBRE);
            pourcent(g, w * 0.94f, h * 0.905f, k, Math.round(barre * 100));
        } else {
            float q = (t % 1800) / 1800f;
            float e = q * q * (3 - 2 * q);
            float seg = bw * 0.22f, x0 = bx + (bw + seg) * e - seg;
            float x1 = Math.max(bx, x0), x2 = Math.min(bx + bw, x0 + seg);
            if (x2 > x1) rect(g, x1, by, x2 - x1, ep, AMBRE);
        }
        RenderSystem.setShaderColor(1, 1, 1, 1);
    }

    private static void photo(GuiGraphics g, int w, int h, Carte c, long s, float alpha) {
        if (alpha <= 0) return;
        Image im = c.photo;
        float z = 1 + 0.06f * s / 12000f;               // zoom lent (6 % en 12 s), continu pendant le fondu suivant
        float e = Math.max(w / (float) im.w, h / (float) im.h) * z;
        float lw = im.w * e, lh = im.h * e;
        RenderSystem.setShaderColor(1, 1, 1, alpha);
        blit(g, im, (w - lw) / 2, (h - lh) / 2, e);
        RenderSystem.setShaderColor(1, 1, 1, 1);
    }

    private static void textes(GuiGraphics g, int w, int h, float k, Carte carte, float alpha) {
        RenderSystem.setShaderColor(1, 1, 1, alpha);
        Image l = carte.lieu, c = carte.texte;
        blit(g, l, w * 0.06f - MARGE * k, h * 0.07f - MARGE * k, k);
        blit(g, c, w * 0.06f - MARGE * k, h * 0.84f - (c.h - MARGE) * k, k);
        RenderSystem.setShaderColor(1, 1, 1, 1);
    }

    /** Pourcentage aligné à droite : chiffres à chasse fixe (17 px), « % » à part (30 px), à 1,5 x 1920. */
    private static final int CD = 17, CP = 30;

    private static void pourcent(GuiGraphics g, float droite, float bas, float k, int v) {
        String txt = Integer.toString(v);
        Image c = chiffres;
        int hh = c.h - 2 * MARGE;
        float x = droite - (txt.length() * CD + CP) * k;
        float y = bas - (c.h - MARGE) * k + MARGE * k;
        for (char ch : txt.toCharArray()) {
            region(g, c, x, y, k, MARGE + (ch - '0') * CD, CD, hh);
            x += CD * k;
        }
        region(g, c, x, y, k, MARGE + 10 * CD, CP, hh);
    }

    private static void region(GuiGraphics g, Image im, float x, float y, float k, int u, int lw, int lh) {
        RenderSystem.enableBlend();
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(k, k, 1);
        g.blit(im.id, 0, 0, u, MARGE, lw, lh, im.w, im.h);
        g.pose().popPose();
    }

    private static void blit(GuiGraphics g, Image im, float x, float y, float e) {
        RenderSystem.enableBlend(); // un remplissage précédent a pu couper le mélange
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(e, e, 1);
        g.blit(im.id, 0, 0, 0, 0, im.w, im.h, im.w, im.h);
        g.pose().popPose();
    }

    private static void rect(GuiGraphics g, float x, float y, float lw, float lh, int couleur) {
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(lw, lh, 1);
        g.fill(0, 0, 1, 1, couleur);
        g.pose().popPose();
    }

    // --- écrans de connexion et de chargement de monde ---
    @SubscribeEvent(priority = EventPriority.LOWEST)
    static void rendu(ScreenEvent.Render.Pre e) {
        Screen ecran = e.getScreen();
        float progres;
        if (ecran instanceof LevelLoadingScreen) progres = progresMonde(ecran);
        else if (ecran instanceof ConnectScreen || ecran instanceof ReceivingLevelScreen) progres = -1;
        else return;
        e.setCanceled(true);
        GuiGraphics g = e.getGuiGraphics();
        if (respawn()) { g.fill(0, 0, ecran.width, ecran.height, 0xFF000000); return; }
        dessiner(g, ecran.width, ecran.height, progres, 1f);
        // Mika 3/12 : le bouton « Annuler » vanilla était au milieu de l'écran. Il reste cliquable (placé en haut
        // à droite par initConnexion), mais on le dessine discret, dans la police du menu.
        for (GuiEventListener l : ecran.children()) {
            if (l instanceof net.minecraft.client.gui.components.AbstractButton b && b.visible) annuler(g, b, e.getMouseX(), e.getMouseY());
            else if (l instanceof Renderable r) r.render(g, e.getMouseX(), e.getMouseY(), e.getPartialTick());
        }
    }

    @SubscribeEvent
    static void initConnexion(ScreenEvent.Init.Post e) {
        Screen ecran = e.getScreen();
        if (!(ecran instanceof ConnectScreen || ecran instanceof ReceivingLevelScreen)) return;
        Minecraft mc = Minecraft.getInstance();
        for (GuiEventListener l : ecran.children()) {
            if (!(l instanceof net.minecraft.client.gui.components.AbstractButton b)) continue;
            int lw = mc.font.width(texteAnnuler(b)) + 22, lh = 17;
            b.setRectangle(lw, lh, (int) (ecran.width * 0.94f) - lw, (int) (ecran.height * 0.07f));
        }
    }

    private static Component texteAnnuler(net.minecraft.client.gui.components.AbstractButton b) {
        return b.getMessage().copy().withStyle(net.minecraft.network.chat.Style.EMPTY.withFont(BoutonMenu.POLICE));
    }

    private static float annulerSurvol;
    private static long annulerDernier;

    /** Même animation que les boutons du menu (BoutonMenu) : ambre et léger glissement en 0,3 s au survol. */
    private static void annuler(GuiGraphics g, net.minecraft.client.gui.components.AbstractButton b, int mx, int my) {
        Minecraft mc = Minecraft.getInstance();
        long now = System.nanoTime();
        float dt = annulerDernier == 0 ? 0 : Math.min((now - annulerDernier) / 1e9f, 0.1f);
        annulerDernier = now;
        boolean actif = b.isHovered() || b.isFocused();
        annulerSurvol = Mth.clamp(annulerSurvol + (actif ? dt : -dt) / 0.3f, 0, 1);
        float e = annulerSurvol * annulerSurvol * (3 - 2 * annulerSurvol);
        Component t = texteAnnuler(b);
        int tw = mc.font.width(t);
        int couleur = net.minecraft.util.FastColor.ARGB32.lerp(e, 0x99E9E4D8, 0xFFD9A35B);
        float x = b.getX() + b.getWidth() - tw - 4 - e * 4f;
        float y = b.getY() + (b.getHeight() - 9) / 2f;
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.drawString(mc.font, t, 0, 0, couleur, false);
        g.pose().popPose();
    }

    private static Field champProgres;

    private static float progresMonde(Screen ecran) {
        try {
            if (champProgres == null) {
                champProgres = LevelLoadingScreen.class.getDeclaredField("progressListener");
                champProgres.setAccessible(true);
            }
            return ((StoringChunkProgressListener) champProgres.get(ecran)).getProgress() / 100f;
        } catch (Throwable t) {
            return -1;
        }
    }

    // --- arrivée dans le monde : on garde la carte affichée le temps que le monde se stabilise, puis fondu ---
    // Test Mika 3/12 : juste après le chargement, JEI, MTS (préchargement des modèles), Sodium et Distant Horizons
    // bloquent le jeu plusieurs secondes ; la vidéo d'intro partait en plein dedans et saccadait. Le client garde
    // donc la carte jusqu'à ce que les images s'enchaînent sans à-coup pendant 3 s, prévient le serveur (qui lance
    // alors la vidéo, atheria_intro_video.js), et ne s'efface que quand la vidéo couvre l'écran.
    private static boolean etaitChargement, videoAttendue, pretEnvoye;
    private static long maintienDebut = -1, fonduDebut = -1, derniereImage = -1, calmeDepuis = -1, pretDepuis2 = -1;
    private static int imagesFluides;
    private static final long MAINTIEN_MIN = 800, CALME_VIDEO = 2000, ATTENTE_VIDEO = 25000 /* 1.0.7 : le lecteur vidéo met 10 à 13 s à s'ouvrir ; à 12 s la carte s'effaçait et on voyait la case avant la vidéo */, MAINTIEN_MAX = 6000, MAINTIEN_MAX_VIDEO = 60000, FONDU_SORTIE = 900;

    // 1.0.8 (Mika 5/12 : « que le joueur ne voie pas le jeu avant la vidéo, et la vidéo au maximum de ses images »).
    // Mesuré sur le serveur : le jeu finit de charger pendant 30 à 45 s après l'arrivée (14 i/s, puis 25, 36, 62, 72).
    // L'ancien critère (« 2 s sans image de plus de 70 ms », 12 s au plus) lançait la vidéo en plein dedans. La carte
    // reste donc affichée tant que la cadence monte encore : on relève chaque seconde la cadence et la pire image des
    // 5 dernières secondes ; le monde est prêt quand il n'y a plus d'image de plus de 100 ms et que la cadence n'a plus
    // gagné 15 % en 5 s, deux fois de suite. 60 s au plus (PC qui ne se stabilise jamais).
    private static final java.util.ArrayDeque<long[]> IMAGES = new java.util.ArrayDeque<>();   // {ms, durée en ns}
    private static final java.util.ArrayList<float[]> RELEVES = new java.util.ArrayList<>();  // {cadence, pire image en ms}, un par seconde
    private static long releveA = -1;
    private static void videStabilite() { IMAGES.clear(); RELEVES.clear(); releveA = -1; }
    private static boolean stable(long now, long dureeNs) {
        if (dureeNs > 0) IMAGES.addLast(new long[] { now, dureeNs });
        while (!IMAGES.isEmpty() && now - IMAGES.peekFirst()[0] > 5000) IMAGES.removeFirst();
        if (releveA < 0) { releveA = now; return false; }
        if (now - releveA < 1000) return false;
        releveA = now;
        long pire = 0;
        for (long[] im : IMAGES) pire = Math.max(pire, im[1]);
        RELEVES.add(new float[] { IMAGES.size() / 5f, pire / 1_000_000f });
        int n = RELEVES.size();
        if (n < 15) return false;                       // 5 s de fenêtre pleine + 10 s de recul
        // deux paliers de suite (essai solo du 5/12 : un palier de 5 s à 36 i/s avant de remonter à 55)
        float[] m = RELEVES.get(n - 1), avant = RELEVES.get(n - 6), avant2 = RELEVES.get(n - 11);
        return m[1] < 100f && m[0] <= avant[0] * 1.15f && avant[0] <= avant2[0] * 1.15f;
    }

    // Mika 4/12 : après la mort, l'écran de chargement revenait (avec la musique) alors que le respawn est presque
    // instantané. Une fois en jeu sur ce serveur, les écrans de chargement suivants (respawn, dimension) sont noirs.
    private static boolean enJeu, respawn;

    /** Déjà en jeu : écran de chargement d'un respawn ou d'un changement de dimension. */
    static boolean respawn() { return respawn || enJeu && ecranDeChargement(Minecraft.getInstance().screen); }

    /** Le bloc sous les pieds du joueur est affiché (sinon on ne verrait que le ciel ou du noir). */
    private static boolean terrainVisible(Minecraft mc) {
        try { return mc.player != null && mc.levelRenderer.isSectionCompiled(mc.player.blockPosition()); } catch (Throwable t) { return true; }
    }

    /**
     * Mika 4/12 : bloqué « sur l'écran de chargement » alors qu'il était en jeu (le serveur n'a jamais reçu
     * « terrain chargé »). On note dans le journal l'état à la sortie de la carte, puis pendant 1 min si le terrain
     * n'apparaît pas, pour comprendre la prochaine fois (mémoire, images, terrain).
     */
    private static long diagDernier;
    private static void diagnostic(Minecraft mc, long dure) {
        Runtime r = Runtime.getRuntime();
        AtheriaAccueil.LOG.info("[Atheria accueil] arrivée : carte retirée après {} ms, images fluides {}, terrain visible {}, vidéo {}, mémoire libre {} Mo / {} Mo",
                dure, imagesFluides, terrainVisible(mc), videoAttendue, (r.maxMemory() - r.totalMemory() + r.freeMemory()) >> 20, r.maxMemory() >> 20);
        diagDernier = Util.getMillis();
        suiviTerrain = 6;
    }
    private static int suiviTerrain;

    /** Toutes les 10 s pendant 1 min après l'arrivée, si le terrain n'est toujours pas affiché. */
    static void suiviTerrain(Minecraft mc) {
        if (suiviTerrain <= 0 || mc.level == null || Util.getMillis() - diagDernier < 10_000) return;
        diagDernier = Util.getMillis();
        suiviTerrain--;
        if (terrainVisible(mc)) { suiviTerrain = 0; return; }
        Runtime r = Runtime.getRuntime();
        AtheriaAccueil.LOG.warn("[Atheria accueil] terrain toujours pas affiché sous le joueur ({} {} {}), écran {}, mémoire libre {} Mo",
                mc.player == null ? "?" : mc.player.getBlockX(), mc.player == null ? "?" : mc.player.getBlockY(), mc.player == null ? "?" : mc.player.getBlockZ(),
                mc.screen == null ? "aucun" : mc.screen.getClass().getSimpleName(), (r.maxMemory() - r.totalMemory() + r.freeMemory()) >> 20);
    }

    /** Paquet du serveur à la connexion. */
    public static void arrivee(boolean video) { videoAttendue = video; Masque.arrivee(video); }

    private static void demarrerMaintien() {
        maintienDebut = Util.getMillis(); fonduDebut = -1; derniereImage = -1; imagesFluides = 0;
        calmeDepuis = -1; pretEnvoye = false; videStabilite(); etaitChargement = false;
    }

    /** Écran du lecteur vidéo (Conditional Videos). */
    static boolean estVideo(Screen s) { return s != null && s.getClass().getName().contains("conditionalvideos"); }

    /** La carte couvre le monde en attendant la vidéo d'intro : rien du jeu ne doit se voir (Masque). */
    static boolean attenteVideo() { return maintenue() && videoAttendue; }

    /** Redessine la carte par-dessus tout ce que d'autres mods ont dessiné après les calques. */
    static void couvrir(GuiGraphics g) {
        g.flush();
        g.pose().pushPose();
        g.pose().translate(0, 0, 5000);
        dessiner(g, g.guiWidth(), g.guiHeight(), -1f, 1f);
        g.pose().popPose();
        g.flush();
    }

    static boolean ecranDeChargement(Screen s) {
        return s instanceof ConnectScreen || s instanceof ReceivingLevelScreen || s instanceof LevelLoadingScreen;
    }

    /** La carte de chargement est encore affichée par-dessus le monde (la musique continue). */
    static boolean maintenue() { return maintienDebut >= 0 && fonduDebut < 0; }

    /** Appelée à chaque image par le calque « chargement_sortie » (ClientAccueil). */
    static void sortie(GuiGraphics g, net.minecraft.client.DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        // 1.0.8 : l'écran de chargement se ferme pendant un tick et la carte ne repartait qu'au tick suivant : une image
        // du monde pouvait passer entre les deux. La carte repart ici, dès la première image sans écran.
        if (maintienDebut < 0 && etaitChargement && mc.level != null && mc.screen == null && !respawn && !(enJeu)) demarrerMaintien();
        if (maintienDebut < 0) return;
        long now = Util.getMillis();
        if (mc.level == null) { maintienDebut = -1; return; }
        if (mc.screen != null && !ecranDeChargement(mc.screen)) {
            // la vidéo d'intro couvre tout : on s'arrête derrière elle. Sans vidéo attendue, tout écran prend la main.
            // 1.0.8 : vidéo attendue et autre écran (menu Échap) : la carte reste dessous, le jeu ne doit pas apparaître.
            if (!videoAttendue) { maintienDebut = -1; return; }
            if (estVideo(mc.screen)) { maintienDebut = -1; videoAttendue = false; return; }
        }
        long ns = System.nanoTime();
        long imageNs = derniereImage > 0 ? ns - derniereImage : 0;
        boolean fluide = derniereImage > 0 && imageNs < 70_000_000L;
        derniereImage = ns;
        imagesFluides = fluide ? imagesFluides + 1 : 0;
        if (!fluide) calmeDepuis = -1;
        else if (calmeDepuis < 0) calmeDepuis = now;
        long dure = now - maintienDebut;
        if (fonduDebut < 0) {
            if (videoAttendue) {
                boolean stab = !pretEnvoye && stable(now, imageNs);
                if (!pretEnvoye && (stab || dure > MAINTIEN_MAX_VIDEO)) {
                    pretEnvoye = true;
                    float[] der = RELEVES.isEmpty() ? new float[] { 0, 0 } : RELEVES.get(RELEVES.size() - 1);
                    AtheriaAccueil.LOG.info("[Atheria accueil] monde prêt après {} ms ({}) : {} i/s, pire image {} ms sur 5 s",
                            dure, stab ? "cadence stable" : "délai maximum", Math.round(der[0]), Math.round(der[1]));
                    pretDepuis2 = now;
                    net.neoforged.neoforge.network.PacketDistributor.sendToServer(fr.atheria.accueil.Paquets.MondePret.INSTANCE);
                }
                // la vidéo n'est pas venue (serveur sans le script) : on s'efface quand même
                if (pretEnvoye && now - pretDepuis2 > ATTENTE_VIDEO) fonduDebut = now;
            } else if (dure > MAINTIEN_MIN && (imagesFluides >= 12 && terrainVisible(mc) || dure > MAINTIEN_MAX)) {
                fonduDebut = now;
            }
            if (fonduDebut >= 0) diagnostic(mc, dure);
        }
        float alpha = 1;
        if (fonduDebut >= 0) {
            float q = Mth.clamp((now - fonduDebut) / (float) FONDU_SORTIE, 0, 1);
            alpha = 1 - q * q * (3 - 2 * q);
            if (q >= 1) { maintienDebut = -1; return; }
        }
        dessiner(g, g.guiWidth(), g.guiHeight(), -1f, alpha);
    }

    // --- démarrage du jeu (et rechargements des ressources) : notre surcouche remplace la vanilla ---
    @SubscribeEvent
    static void tick(ClientTickEvent.Pre e) {
        Minecraft mc = Minecraft.getInstance();
        fr.atheria.accueil.mixin.Plugin.sansFantome();
        synchroFenetre(mc);
        Touches.appliquer(mc);
        boolean chargement = ecranDeChargement(mc.screen);
        suiviTerrain(mc);
        if (mc.level == null || mc.getConnection() == null) { if (!chargement) enJeu = false; }
        else if (!chargement && maintienDebut < 0 && mc.screen == null) enJeu = true;
        if (etaitChargement && !chargement && mc.level != null && mc.screen == null && !respawn && maintienDebut < 0) demarrerMaintien();
        if (chargement) maintienDebut = -1;
        respawn = chargement && enJeu;
        if (mc.level == null && !chargement) { videoAttendue = false; Masque.arrivee(false); } // revenu au menu
        etaitChargement = chargement;
        if (!(mc.getOverlay() instanceof LoadingOverlay lo) || lo instanceof Surcouche || refusee == lo) return;
        try {
            Surcouche s = Surcouche.depuis(mc, lo);
            if (s != null) mc.setOverlay(s);
            else refusee = lo;
        } catch (Throwable t) {
            refusee = lo;
            AtheriaAccueil.LOG.warn("[Atheria accueil] écran de chargement non remplacé : {}", t.toString());
        }
    }

    private static Object refusee;

    // 1.0.9 (bêta du 5/12, capture de Yuno) : fenêtre agrandie pendant « Loading mods », puis tout le chargement
    // dessiné dans un quart de la fenêtre sur fond rouge. Le jeu gardait la taille de départ (854 x 480) parce
    // qu'aucun événement de taille n'arrive après le passage de la fenêtre de démarrage au jeu. On compare la taille
    // réelle à celle que le jeu croit avoir, et on lui signale l'écart.
    private static java.lang.reflect.Method mTaille, mCadre;
    static void synchroFenetre(Minecraft mc) {
        try {
            var w = mc.getWindow();
            long h = w.getWindow();
            int[] a = new int[1], b = new int[1];
            org.lwjgl.glfw.GLFW.glfwGetFramebufferSize(h, a, b);
            if (a[0] <= 0 || b[0] <= 0 || (a[0] == w.getWidth() && b[0] == w.getHeight())) return;
            if (mTaille == null) {
                mTaille = com.mojang.blaze3d.platform.Window.class.getDeclaredMethod("onResize", long.class, int.class, int.class);
                mCadre = com.mojang.blaze3d.platform.Window.class.getDeclaredMethod("onFramebufferResize", long.class, int.class, int.class);
                mTaille.setAccessible(true); mCadre.setAccessible(true);
            }
            int[] c = new int[1], d = new int[1];
            org.lwjgl.glfw.GLFW.glfwGetWindowSize(h, c, d);
            mTaille.invoke(w, h, c[0], d[0]);
            mCadre.invoke(w, h, a[0], b[0]);
            AtheriaAccueil.LOG.info("[Atheria accueil] taille de fenêtre resynchronisée : {} x {}", a[0], b[0]);
        } catch (Throwable t) {
            // le jeu garde sa taille
        }
    }

    /** Surcouche de démarrage : le chargement vanilla continue dessous, on dessine par-dessus. */
    static final class Surcouche extends LoadingOverlay {
        private static Field fReload, fFin, fFadeIn, fProgres, fSortie, fEntree;

        private Surcouche(Minecraft mc, ReloadInstance r, Consumer<Optional<Throwable>> fin, boolean fadeIn) {
            super(mc, r, fin, fadeIn);
        }

        @SuppressWarnings("unchecked")
        static Surcouche depuis(Minecraft mc, LoadingOverlay lo) throws Exception {
            fReload = champ("reload");
            fFin = champ("onFinish");
            fFadeIn = champ("fadeIn");
            fProgres = champ("currentProgress");
            fSortie = champ("fadeOutStart");
            fEntree = champ("fadeInStart");
            if ((long) fSortie.get(lo) != -1L) return null; // déjà en train de finir
            return new Surcouche(mc, (ReloadInstance) fReload.get(lo), (Consumer<Optional<Throwable>>) fFin.get(lo),
                    (boolean) fFadeIn.get(lo));
        }

        private static Field champ(String n) throws Exception {
            Field f = LoadingOverlay.class.getDeclaredField(n);
            f.setAccessible(true);
            return f;
        }

        /**
         * Vanilla : 1 s opaque après la fin du chargement, puis 1 s de fondu sur l'écran suivant.
         * Pendant ce fondu, on ne laisse pas le vanilla dessiner son logo : on affiche nous-mêmes
         * l'écran suivant puis notre image qui s'efface, et on retire la surcouche à la fin.
         */
        @Override
        public void render(GuiGraphics g, int mx, int my, float pt) {
            Minecraft mc = Minecraft.getInstance();
            long sortie = -1, entree = -1;
            boolean fondu = false;
            float p = -1;
            try {
                sortie = (long) fSortie.get(this);
                entree = (long) fEntree.get(this);
                fondu = (boolean) fFadeIn.get(this);
                p = (float) fProgres.get(this);
            } catch (Throwable ignore) {
            }
            long now = Util.getMillis();
            try { if (((ReloadInstance) fReload.get(this)).isDone()) MenuAtheria.precharger(mc); } catch (Throwable ignore) {}
            float f = sortie > -1L ? (now - sortie) / 1000f : -1f;
            if (f >= 1f) {
                // l'écran suivant passe par les événements NeoForge (notre menu se dessine lui-même)
                if (mc.screen != null) ClientHooks.drawScreen(mc.screen, g, mx, my, pt);
                parDessus(g, 1f, 1 - Mth.clamp(f - 1, 0, 1));
                if (f >= 2f) mc.setOverlay(null);
                return;
            }
            super.render(g, mx, my, pt);
            float a = 1;
            if (fondu) a = entree > -1L ? Mth.clamp((now - entree) / 500f, 0, 1) : 0;
            // Mika 4/12 : la barre restait à 100 % de longues secondes (les mods finissent leur travail après le
            // chargement des ressources). Au-delà de 97 %, on passe à la barre qui défile, sans pourcentage.
            if (sortie > -1L) p = 1f;
            else if (p >= 0.97f) p = -1f;
            parDessus(g, p, a);
        }

        /** Notre image toujours au-dessus, quel que soit l'état laissé par l'écran dessous. */
        private static void parDessus(GuiGraphics g, float p, float a) {
            g.flush();
            RenderSystem.setShaderColor(1, 1, 1, 1);
            RenderSystem.disableDepthTest();
            RenderSystem.enableBlend();
            RenderSystem.defaultBlendFunc();
            dessiner(g, g.guiWidth(), g.guiHeight(), p, a);
            g.flush();
            RenderSystem.enableDepthTest();
        }
    }
}
