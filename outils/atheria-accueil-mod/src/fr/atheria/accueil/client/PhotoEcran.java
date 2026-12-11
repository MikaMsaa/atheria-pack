package fr.atheria.accueil.client;

import fr.atheria.accueil.CarteData;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.inventory.InventoryScreen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;

/** Checkpoint de Longoni : photo d'identité devant la toise, flash, puis la carte est remise. */
public class PhotoEcran extends Screen {
    private static final float DUREE = 6.0f, FLASH = 2.8f;
    private final CarteData carte;
    private final long debut = System.nanoTime();
    private boolean flashJoue;

    public PhotoEcran(CarteData carte) {
        super(Component.translatable("atheria_accueil.photo.titre"));
        this.carte = carte;
    }

    private float t() { return (System.nanoTime() - debut) / 1e9f; }

    @Override public boolean isPauseScreen() { return false; }

    @Override
    public void tick() {
        if (t() >= FLASH && !flashJoue) {
            flashJoue = true;
            Minecraft.getInstance().getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_CARTOGRAPHY_TABLE_TAKE_RESULT, 1.6f, 1.0f));
        }
        if (t() >= DUREE) suite();
    }

    @Override
    public void onClose() { suite(); }

    private void suite() {
        Minecraft.getInstance().setScreen(new CarteEcran(carte, true));
    }

    @Override
    public void renderBackground(GuiGraphics g, int mx, int my, float pt) {}

    @Override
    public void render(GuiGraphics g, int mx, int my, float pt) {
        int w = width, h = height;
        float t = t();
        // mur clair et toise
        g.fillGradient(0, 0, w, h, 0xFFD5D8D1, 0xFFB9BDB5);
        int pas = h / 10;
        for (int i = 1; i < 10; i++) {
            int y = i * pas;
            g.fill(0, y, w, y + 1, 0xFF3A3A3A);
            if (i <= 7) Texte.ecrire(g, font, String.valueOf(210 - i * 10), w - 26, y - 9, 0.75f, 0xFF3A3A3A);
        }
        // le joueur, de face, cadré en buste (léger recul de la caméra pendant la mise au point)
        var joueur = Minecraft.getInstance().player;
        if (joueur != null) {
            float zoom = 1.0f + 0.05f * (1 - ClientAccueil.lisse(t / FLASH));
            int echelle = (int) (h * 0.5f * zoom);
            int cx = w / 2, haut = (int) (h * 0.15f);
            ClientAccueil.sansObjets(joueur, () -> InventoryScreen.renderEntityInInventoryFollowsMouse(g, cx - w / 2, haut,
                    cx + w / 2, haut + (int) (h * 1.2f), echelle, 0.0625f, cx, haut + (int) (h * 0.6f), joueur));
        }
        // ardoise, devant le joueur (le modèle est dessiné en profondeur)
        g.pose().pushPose();
        g.pose().translate(0, 0, 400);
        int aw = Math.min(220, w / 2), ah = 34, ax = (w - aw) / 2, ay = h - ah - 10;
        g.fill(ax - 2, ay - 2, ax + aw + 2, ay + ah + 2, 0xFF777777);
        g.fill(ax, ay, ax + aw, ay + ah, 0xFF1D1D1B);
        Texte.centre(g, font, "PAF · LONGONI", w / 2, ay + 6, 0.8f, 0xFFEEEEEE);
        Texte.centre(g, font, carte.nom().toUpperCase() + " · " + carte.numero(), w / 2, ay + 19, 1.0f, 0xFFFFFFFF);
        g.pose().popPose();
        g.pose().pushPose();
        g.pose().translate(0, 0, 400);
        // consigne, puis le flash
        if (t < FLASH) {
            float a = Math.min(1, t / 0.6f);
            Texte.ecrire(g, font, Component.translatable("atheria_accueil.photo.consigne").getString(), 12, 12, 1.0f,
                    ((int) (a * 220) << 24) | 0x1D1D1B);
        }
        if (t >= FLASH) {
            float f = 1 - (t - FLASH) / 0.9f;
            if (f > 0) g.fill(0, 0, w, h, ((int) (f * 255) << 24) | 0xFFFFFF);
        }
        if (t > DUREE - 0.6f) {
            float n = (t - (DUREE - 0.6f)) / 0.6f;
            g.fill(0, 0, w, h, ((int) (Math.min(1, n) * 200) << 24));
        }
        g.pose().popPose();
    }
}
