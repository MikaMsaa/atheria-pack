package fr.atheria.accueil.client;

import java.util.ArrayList;
import java.util.List;

import com.mojang.blaze3d.platform.GlStateManager;
import com.mojang.blaze3d.systems.RenderSystem;

import fr.atheria.accueil.AtheriaAccueil;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.components.events.GuiEventListener;
import net.minecraft.client.gui.screens.ConfirmLinkScreen;
import net.minecraft.client.gui.screens.ConnectScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.TitleScreen;
import net.minecraft.client.gui.screens.options.OptionsScreen;
import net.minecraft.client.gui.screens.worldselection.SelectWorldScreen;
import net.minecraft.client.multiplayer.ServerData;
import net.minecraft.client.multiplayer.resolver.ServerAddress;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;
import net.minecraft.util.RandomSource;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.ScreenEvent;

/**
 * Menu principal d'Atheria (menu D) : la fenêtre en ruine, en profondeur.
 * Quatre plans qui glissent à des vitesses différentes selon la souris, avec un lissage
 * (le décor suit la souris avec un léger retard), et qui « respirent » tout seuls quand la
 * souris ne bouge plus. Soleil qui pulse, oiseaux, rayons, poussière, boutons animés.
 * Tout est calculé en coordonnées flottantes : aucun saut d'un pixel à l'autre (60 images/s,
 * la limite de Minecraft dans les menus).
 */
@EventBusSubscriber(modid = AtheriaAccueil.MODID, value = Dist.CLIENT)
public final class MenuAtheria {
    static final String SERVEUR_NOM = "Atheria Zombie Edition";
    static final String SERVEUR_ADRESSE = "91.197.6.18:28416";
    static final String LIEN_CONFIANCE = "https://github.com/MikaMsaa/atheria-pack/blob/main/CONFIANCE.md";

    private static final ResourceLocation VILLE = tex("ville"), AVANT = tex("avant"), SOLEIL = tex("soleil"),
            RAYONS = tex("rayons"), VIGNETTE = tex("vignette"), POUSSIERE = tex("poussiere"), OISEAU = tex("oiseau"),
            LOGO = tex("logo"), LOGO_OMBRE = tex("logo_ombre");
    private static final float IW = 1672, IH = 941;          // taille des images de la fenêtre
    private static final float SOLEIL_X = 950, SOLEIL_Y = 352; // le soleil dans l'image

    // état de l'animation (le menu peut être rouvert : on garde la position lissée)
    private static long debut = -1, dernierRendu, dernierMouvement;
    private static double sourisX = -1, sourisY = -1;
    private static float cx, cy;
    private static final float[][] grains = new float[55][6];
    private static SonMenu son;

    private MenuAtheria() {}

    private static boolean precharge;

    /**
     * Mika 4/12 : saccade à l'apparition du menu (les grandes images du menu étaient décodées pendant la 1re image).
     * Appelée par l'écran de chargement dès que les ressources sont prêtes : les images sont décodées en tâche de fond
     * pendant le fondu, le menu s'ouvre ensuite sans à-coup.
     */
    static void precharger(Minecraft mc) {
        if (precharge) return;
        precharge = true;
        for (ResourceLocation r : new ResourceLocation[] { VILLE, AVANT, SOLEIL, RAYONS, VIGNETTE, POUSSIERE, OISEAU, LOGO, LOGO_OMBRE }) {
            try { mc.getTextureManager().preload(r, net.minecraft.Util.backgroundExecutor()); } catch (Throwable ignore) {}
        }
    }

    private static ResourceLocation tex(String n) {
        return ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "textures/gui/menu/" + n + ".png");
    }

    // --- boutons : on remplace ceux du menu vanilla et des autres mods ---
    @SubscribeEvent(priority = EventPriority.LOWEST)
    static void init(ScreenEvent.Init.Post e) {
        if (!(e.getScreen() instanceof TitleScreen ecran)) return;
        List<GuiEventListener> retirer = new ArrayList<>(e.getListenersList());
        retirer.forEach(e::removeListener);
        Minecraft mc = Minecraft.getInstance();
        int w = ecran.width, h = ecran.height;
        float taille = w * 0.019f;                 // 1,9 % de la largeur, comme l'aperçu
        float pas = taille * 1.45f + w * 0.008f;
        List<BoutonMenu> b = new ArrayList<>();
        b.add(new BoutonMenu("menu.atheria_accueil.rejoindre", taille, true, () -> rejoindre(ecran)));
        b.add(new BoutonMenu("menu.atheria_accueil.solo", taille, false, () -> mc.setScreen(new SelectWorldScreen(ecran))));
        b.add(new BoutonMenu("menu.atheria_accueil.options", taille, false, () -> mc.setScreen(new OptionsScreen(ecran, mc.options))));
        if (garderobe() != null)
            b.add(new BoutonMenu("menu.atheria_accueil.apparence", taille, false, () -> ouvrirGarderobe(mc)));
        b.add(new BoutonMenu("menu.atheria_accueil.quitter", taille, false, mc::stop));
        float y = h * 0.88f - pas * b.size();
        for (BoutonMenu bm : b) {
            bm.placer(w * 0.06f, y);
            y += pas;
            e.addListener(bm);
        }
        float petit = Mth.clamp(w * 0.011f, 6f, 9f);
        BoutonMenu pied = new BoutonMenu("menu.atheria_accueil.confiance", petit, false,
                () -> ConfirmLinkScreen.confirmLinkNow(ecran, LIEN_CONFIANCE));
        pied.discret();
        pied.placer(w * 0.97f - pied.largeurTexte(), h * 0.96f - petit * 2.6f);
        e.addListener(pied);
        if (debut < 0) debut = System.nanoTime();
        demarrerSon(mc);
    }

    /** Certains mods ajoutent leur bouton après l'ouverture : on le rend invisible et inactif. */
    @SubscribeEvent
    static void tick(ClientTickEvent.Post e) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.screen instanceof TitleScreen t) {
            for (GuiEventListener l : t.children())
                if (l instanceof AbstractWidget w && !(l instanceof BoutonMenu) && w.visible) {
                    w.visible = false;
                    w.active = false;
                }
        }
        if (son != null && (mc.level != null || son.isStopped())) son = null;
    }

    private static void demarrerSon(Minecraft mc) {
        if (son != null && mc.getSoundManager().isActive(son)) return;
        son = new SonMenu();
        mc.getSoundManager().play(son);
    }

    private static void rejoindre(Screen ecran) {
        ServerData donnees = new ServerData(SERVEUR_NOM, SERVEUR_ADRESSE, ServerData.Type.OTHER);
        ConnectScreen.startConnecting(ecran, Minecraft.getInstance(), ServerAddress.parseString(SERVEUR_ADRESSE), donnees, false, null);
    }

    private static Class<?> garderobe() {
        try {
            return Class.forName("gg.essential.gui.wardrobe.Wardrobe");
        } catch (Throwable t) {
            return null;
        }
    }

    private static void ouvrirGarderobe(Minecraft mc) {
        try {
            mc.setScreen((Screen) garderobe().getConstructor().newInstance());
        } catch (Throwable t) {
            AtheriaAccueil.LOG.warn("[Atheria accueil] garde-robe Essential indisponible : {}", t.toString());
        }
    }

    // --- rendu : on dessine tout le menu nous-mêmes ---
    @SubscribeEvent(priority = EventPriority.LOWEST)
    static void rendu(ScreenEvent.Render.Pre e) {
        if (!(e.getScreen() instanceof TitleScreen ecran)) return;
        e.setCanceled(true);
        GuiGraphics g = e.getGuiGraphics();
        long now = System.nanoTime();
        if (debut < 0) debut = now;
        float dt = dernierRendu == 0 ? 0 : Math.min((now - dernierRendu) / 1e9f, 0.1f);
        dernierRendu = now;
        float t = (now - debut) / 1e9f;
        int w = ecran.width, h = ecran.height;

        // souris -> cible entre -1 et 1 ; sans mouvement depuis 2,5 s, la scène se balance seule
        double mx = e.getMouseX(), my = e.getMouseY();
        if (mx != sourisX || my != sourisY) {
            if (sourisX >= 0) dernierMouvement = now;
            sourisX = mx;
            sourisY = my;
        }
        float tx, ty;
        if ((now - dernierMouvement) / 1e9f > 2.5f || dernierMouvement == 0) {
            tx = (float) Math.sin(t * 1000 / 4200) * 0.7f;
            ty = (float) Math.sin(t * 1000 / 3100) * 0.4f;
        } else {
            tx = (float) (mx / w - 0.5) * 2;
            ty = (float) (my / h - 0.5) * 2;
        }
        float a = 1 - (float) Math.pow(0.94, dt * 60); // 6 % du chemin par image à 60 i/s
        cx += (tx - cx) * a;
        cy += (ty - cy) * a;
        float k = w / 640f;

        g.fill(0, 0, w, h, 0xFF0B0806);
        // état de rendu propre à chaque image : un toast ou un autre mod peut laisser une couleur
        // ou un mélange modifiés (vu le 3/12 : fond et logo invisibles après le toast de capture d'écran)
        RenderSystem.setShaderColor(1, 1, 1, 1);
        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        // échelle « couvrir l'écran » de l'image 16:9, plans avec 8 % de marge (comme l'aperçu)
        float base = Math.max(w / IW, h / IH) * 1.08f;
        float villeX = 6 * cx * k, villeY = 4 * cy * k;
        // 1. la ville au loin
        couche(g, VILLE, w, h, base, villeX, villeY, 1f);
        // soleil qui pulse (6 s, aller-retour)
        float p = aller(t, 6f);
        float ts = 154 * base * (0.92f + 0.16f * p);
        additif(() -> {
            RenderSystem.setShaderColor(1, 1, 1, 0.55f + 0.45f * p);
            dessin(g, SOLEIL, w / 2f + villeX + (SOLEIL_X - IW / 2) * base - ts / 2,
                    h / 2f + villeY + (SOLEIL_Y - IH / 2) * base - ts / 2, ts, ts, 256, 256);
        });
        // 2. oiseaux, derrière le mur : on ne les voit qu'à travers les vitres
        for (int i = 0; i < 5; i++) {
            float pr = ((t + i * 0.6f) % 16f) / 16f;
            float bx = 769 + 669 * (-0.10f - i * 0.04f) + pr * 1463, by = 56 + 376 * (0.30f + i * 0.06f + (i % 2) * 0.05f) - pr * 104;
            float ow = 26 * base, oh = 10.4f * base;
            dessin(g, OISEAU, w / 2f + villeX + (bx - IW / 2) * base, h / 2f + villeY + (by - IH / 2) * base, ow, oh, 40, 16);
        }
        // 3. le mur, la fenêtre et les lianes
        couche(g, AVANT, w, h, base, -16 * cx * k, -10 * cy * k, 1f);
        // 4. rayons de lumière (7 s, aller-retour), plan le plus proche
        float pr = aller(t, 7f);
        additif(() -> {
            RenderSystem.setShaderColor(1, 1, 1, 0.3f + 0.55f * pr);
            float rw = w * 1.5f, rh = h * 1.5f;
            dessin(g, RAYONS, (w - rw) / 2 - 28 * cx * k, (h - rh) / 2 - 16 * cy * k, rw, rh, 1024, 576);
        });
        // 5. poussière dans la lumière
        poussiere(g, w, h, k, dt);
        // 6. voile sombre à gauche pour lire le menu
        dessin(g, VIGNETTE, 0, 0, w, h, 256, 4);
        // 7. logo (5,5 % ; 9 % ; 34 % de large)
        float lw = w * 0.34f, lh = lw * 362 / 1086f;
        float lx = w * 0.055f - 5 * cx * k, ly = h * 0.09f - 3 * cy * k;
        float ob = lw / 1086f;
        RenderSystem.enableBlend();
        dessin(g, LOGO_OMBRE, lx - 40 * ob, ly + 2 * k - 40 * ob, 1166 * ob, 442 * ob, 1166, 442);
        dessin(g, LOGO, lx, ly, lw, lh, 1086, 362);
        // 8. boutons
        int sx = (int) mx, sy = (int) my;
        for (GuiEventListener l : ecran.children())
            if (l instanceof BoutonMenu b) b.render(g, sx, sy, e.getPartialTick());
        // mention légale, discrète
        Component c = Component.translatable("title.credits");
        g.drawString(Minecraft.getInstance().font, c, w - Minecraft.getInstance().font.width(c) - 2, h - 10, 0x66E9E4D8, false);
        // ouverture en fondu depuis le noir
        if (t < 0.8f) g.fill(0, 0, w, h, ((int) ((1 - t / 0.8f) * 255) << 24));
    }

    /** 0 -> 1 -> 0 en « ease-in-out », période complète 2 x demi. */
    private static float aller(float t, float demi) {
        float x = (t % (2 * demi)) / demi;
        if (x > 1) x = 2 - x;
        return (1 - (float) Math.cos(Math.PI * x)) / 2;
    }

    private static void couche(GuiGraphics g, ResourceLocation tx, int w, int h, float s, float ox, float oy, float alpha) {
        float lw = IW * s, lh = IH * s;
        RenderSystem.enableBlend();
        dessin(g, tx, (w - lw) / 2 + ox, (h - lh) / 2 + oy, lw, lh, (int) IW, (int) IH);
    }

    /** Dessine une texture entière à une position et une taille flottantes. */
    private static void dessin(GuiGraphics g, ResourceLocation tx, float x, float y, float lw, float lh, int tw, int th) {
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(lw / tw, lh / th, 1);
        g.blit(tx, 0, 0, 0, 0, tw, th, tw, th);
        g.pose().popPose();
    }

    private static void additif(Runnable r) {
        RenderSystem.enableBlend();
        RenderSystem.blendFunc(GlStateManager.SourceFactor.SRC_ALPHA, GlStateManager.DestFactor.ONE);
        r.run();
        RenderSystem.setShaderColor(1, 1, 1, 1);
        RenderSystem.defaultBlendFunc();
    }

    private static void poussiere(GuiGraphics g, int w, int h, float k, float dt) {
        RandomSource rnd = RandomSource.create();
        if (grains[0][2] == 0) {
            for (float[] p : grains) {
                p[0] = rnd.nextFloat() * w; p[1] = rnd.nextFloat() * h;
                p[2] = (rnd.nextFloat() * 1.6f + 0.3f); p[3] = rnd.nextFloat() * 0.3f + 0.05f;
                p[4] = rnd.nextFloat() * 0.55f + 0.15f; p[5] = rnd.nextFloat();
            }
        }
        float f = dt * 60;
        RenderSystem.enableBlend();
        for (float[] p : grains) {
            p[0] += p[3] * k * f;
            p[1] += (float) Math.sin((p[0] / k + p[2] * 99) / 40) * 0.15f * k * f;
            if (p[0] > w) p[0] -= w;
            if (p[1] < 0) p[1] += h;
            if (p[1] > h) p[1] -= h;
            float r = p[2] * k * 1.6f; // point doux : rayon visuel un peu plus large que le disque de l'aperçu
            RenderSystem.setShaderColor(1, 1, 1, p[4]);
            dessin(g, POUSSIERE, p[0] - cx * (20 + p[5] * 30) * k - r, p[1] - cy * 12 * k - r, 2 * r, 2 * r, 32, 32);
        }
        RenderSystem.setShaderColor(1, 1, 1, 1);
    }
}
