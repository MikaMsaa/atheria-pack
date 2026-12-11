package fr.atheria.accueil.client;

import java.util.List;

import fr.atheria.accueil.AtheriaAccueil;
import fr.atheria.accueil.CarteData;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.PlayerFaceRenderer;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.inventory.InventoryScreen;
import net.minecraft.client.multiplayer.PlayerInfo;
import net.minecraft.client.resources.DefaultPlayerSkin;
import net.minecraft.client.resources.PlayerSkin;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.Mth;

/**
 * La carte de survivant, recto et verso. S'inspire de la carte d'identité française (format carte bancaire,
 * fond pastel, puce, bande de lecture au verso) sans aucun symbole officiel : tout est propre à Atheria.
 */
public class CarteEcran extends Screen {
    private static final ResourceLocation RECTO = ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "textures/gui/carte_recto.png");
    private static final ResourceLocation VERSO = ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "textures/gui/carte_verso.png");
    private static final int TW = 512, TH = 323;
    /** Mentions connues, dans l'ordre du verso, et leur couleur de tampon. */
    private static final List<String> ORDRE = List.of("recense", "caf", "coconi", "peage");
    private static final int[] ENCRE = {0xFF23406B, 0xFF6B2B8A, 0xFF2F7A3A, 0xFF8A3A1F};

    private final CarteData carte;
    private final boolean remise;
    private final long debut = System.nanoTime();
    private boolean verso;

    public CarteEcran(CarteData carte, boolean remise) {
        super(Component.translatable("atheria_accueil.carte.titre"));
        this.carte = carte;
        this.remise = remise;
    }

    @Override public boolean isPauseScreen() { return false; }

    @Override
    protected void init() {
        if (remise) Minecraft.getInstance().getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.BOOK_PAGE_TURN, 1.0f, 0.9f));
    }

    private boolean deuxFaces(int cw) { return width >= cw * 2 + 30; }

    private int largeurCarte() {
        int cw = (int) Math.min(300, width * 0.44f);
        if (width < cw * 2 + 30) cw = (int) Math.min(320, width * 0.8f);
        return Math.min(cw, (int) ((height - 60) * 1.586f));
    }

    @Override
    public boolean mouseClicked(double mx, double my, int b) {
        if (!deuxFaces(largeurCarte())) {
            verso = !verso;
            Minecraft.getInstance().getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.BOOK_PAGE_TURN, 1.2f, 0.6f));
            return true;
        }
        return super.mouseClicked(mx, my, b);
    }

    @Override
    public void render(GuiGraphics g, int mx, int my, float pt) {
        super.render(g, mx, my, pt);
        float t = (System.nanoTime() - debut) / 1e9f;
        float glisse = remise ? 1 - ClientAccueil.lisse(t / 0.7f) : 0;
        int cw = largeurCarte(), ch = (int) (cw / 1.586f);
        int dy = (int) (glisse * height * 0.6f);
        int y = (height - ch) / 2 + dy;
        if (deuxFaces(cw)) {
            int x = (width - cw * 2 - 20) / 2;
            recto(g, x, y, cw, ch);
            dos(g, x + cw + 20, y, cw, ch);
        } else if (verso) {
            dos(g, (width - cw) / 2, y, cw, ch);
        } else {
            recto(g, (width - cw) / 2, y, cw, ch);
        }
        float a = remise ? Mth.clamp((t - 0.5f) / 0.6f, 0, 1) : 1;
        if (a > 0.02f) {
            int c = ((int) (a * 255) << 24) | 0xE9E4D8;
            Component titre = Component.translatable(remise ? "atheria_accueil.carte.remise" : "atheria_accueil.carte.titre");
            Texte.ecrire(g, font, titre, (width - font.width(titre) * 1.4f) / 2f, y - 28, 1.4f, c);
            Component aide = Component.translatable(deuxFaces(cw) ? "atheria_accueil.carte.aide" : "atheria_accueil.carte.aide_retourner");
            Texte.ecrire(g, font, aide, (width - font.width(aide) * 0.8f) / 2f, y + ch + 14, 0.8f, (c & 0xFF000000) | 0xA7A293);
        }
    }

    private void ombre(GuiGraphics g, int x, int y, int w, int h) {
        for (int i = 6; i >= 1; i--) g.fill(x - i + 3, y - i + 5, x + w + i + 3, y + h + i + 5, 0x10000000);
    }

    private void recto(GuiGraphics g, int x, int y, int w, int h) {
        ombre(g, x, y, w, h);
        g.blit(RECTO, x, y, w, h, 0, 0, TW, TH, TW, TH);
        float k = w / 260f;
        int bleu = 0xFF23406B, gris = 0xFF55627A, encre = 0xFF1E1B2B;
        Texte.ecrire(g, font, "ATHERIA", x + 12 * k, y + 10 * k, 1.1f * k, bleu);
        String titre = "CARTE DE SURVIVANT";
        Texte.ecrire(g, font, titre, x + w - 12 * k - font.width(titre) * 0.7f * k, y + 11 * k, 0.7f * k, bleu);
        // photo
        int px = (int) (x + 12 * k), py = (int) (y + 30 * k), pw = (int) (66 * k), ph = (int) (82 * k);
        g.fill(px - 1, py - 1, px + pw + 1, py + ph + 1, 0xFF9AA0A8);
        g.fill(px, py, px + pw, py + ph, 0xFFD9DCD6);
        photo(g, px, py, pw, ph);
        // champs
        float cx = x + 88 * k, l = y + 30 * k;
        String[][] champs = {
                {"atheria_accueil.carte.nom", carte.nom().toUpperCase()},
                {"atheria_accueil.carte.numero", carte.numero()},
                {"atheria_accueil.carte.arrivee", Component.translatable("atheria_accueil.carte.jour", Math.max(1, carte.jour())).getString()},
                {"atheria_accueil.carte.lieu", Component.translatable("atheria_accueil.carte.hameau").getString()}};
        for (String[] c : champs) {
            Texte.ecrire(g, font, Component.translatable(c[0]), cx, l, 0.6f * k, gris);
            Texte.ecrire(g, font, c[1], cx, l + 6.5f * k, 0.85f * k, encre);
            l += 19 * k;
        }
        Texte.ecrire(g, font, Component.translatable("atheria_accueil.carte.signature"), cx, l, 0.6f * k, gris);
        Texte.ecrire(g, font, Component.literal(carte.nom()).withStyle(s -> s.withItalic(true)), cx + 2 * k, l + 7 * k, 1.0f * k, 0xFF1D2D6B);
        // puce
        int qx = (int) (x + w - 44 * k), qy = (int) (y + h - 40 * k), qw = (int) (28 * k), qh = (int) (22 * k);
        g.fill(qx - 1, qy - 1, qx + qw + 1, qy + qh + 1, 0xFF7A6020);
        g.fillGradient(qx, qy, qx + qw, qy + qh, 0xFFE2C46A, 0xFFA98A3A);
        g.fill(qx + qw / 2, qy, qx + qw / 2 + 1, qy + qh, 0xFF8A7030);
        g.fill(qx, qy + qh / 2, qx + qw, qy + qh / 2 + 1, 0xFF8A7030);
    }

    /** Photo : le joueur lui-même en buste si c'est sa carte, sinon le visage de son skin. */
    private void photo(GuiGraphics g, int x, int y, int w, int h) {
        var mc = Minecraft.getInstance();
        if (mc.player != null && mc.player.getUUID().equals(carte.titulaire())) {
            // buste : la boîte de rendu descend sous la photo, le découpage garde la tête et les épaules
            g.enableScissor(x, y, x + w, y + h);
            int bas = (int) (y + h * 1.86f);
            ClientAccueil.sansObjets(mc.player, () -> InventoryScreen.renderEntityInInventoryFollowsMouse(g, x, y, x + w, bas,
                    (int) (h * 0.9f), 0.0625f, x + w / 2f, (y + bas) / 2f, mc.player));
            g.disableScissor();
            return;
        }
        PlayerSkin peau = DefaultPlayerSkin.get(carte.titulaire());
        if (mc.getConnection() != null) {
            PlayerInfo info = mc.getConnection().getPlayerInfo(carte.titulaire());
            if (info != null) peau = info.getSkin();
        }
        int s = Math.min(w, h) - 10;
        PlayerFaceRenderer.draw(g, peau, x + (w - s) / 2, y + (h - s) / 2, s);
    }

    private void dos(GuiGraphics g, int x, int y, int w, int h) {
        ombre(g, x, y, w, h);
        g.blit(VERSO, x, y, w, h, 0, 0, TW, TH, TW, TH);
        float k = w / 260f;
        int bleu = 0xFF23406B;
        Texte.ecrire(g, font, Component.translatable("atheria_accueil.carte.mentions"), x + 12 * k, y + 10 * k, 0.8f * k, bleu);
        String aut = "PAF · LONGONI";
        Texte.ecrire(g, font, aut, x + w - 12 * k - font.width(aut) * 0.7f * k, y + 11 * k, 0.7f * k, bleu);
        float bw = 112 * k, bh = 26 * k;
        for (int i = 0; i < ORDRE.size(); i++) {
            float bx = x + 12 * k + (i % 2) * (bw + 12 * k), by = y + 28 * k + (i / 2) * (bh + 8 * k);
            boolean ok = carte.mentions().contains(ORDRE.get(i));
            Component lib = Component.translatable("atheria_accueil.mention." + ORDRE.get(i));
            if (ok) {
                g.pose().pushPose();
                g.pose().translate(bx + bw / 2, by + bh / 2, 0);
                g.pose().mulPose(com.mojang.math.Axis.ZP.rotationDegrees(-5 + i * 3));
                int c = ENCRE[i];
                cadre(g, (int) (-bw / 2), (int) (-bh / 2), (int) bw, (int) bh, c, 2);
                Texte.ecrire(g, font, lib, -font.width(lib) * 0.75f * k / 2, -4 * k, 0.75f * k, c);
                g.pose().popPose();
            } else {
                pointilles(g, (int) bx, (int) by, (int) bw, (int) bh, 0x60404858);
                Texte.ecrire(g, font, lib, bx + bw / 2 - font.width(lib) * 0.65f * k / 2, by + bh / 2 - 3 * k, 0.65f * k, 0x90404858);
            }
        }
        // bande de lecture
        String nom = carte.nom().toUpperCase().replaceAll("[^A-Z0-9]", "<");
        String[] mrz = {
                remplir("IDATH" + carte.numero() + "<" + (carte.dossier() % 10), 30),
                remplir("AN20J" + String.format("%03d", Math.max(1, carte.jour())) + "<<HAMEAU", 30),
                remplir(nom, 30)};
        float by = y + h - 40 * k;
        g.fill(x + (int) (8 * k), (int) by - 3, x + w - (int) (8 * k), y + h - (int) (6 * k), 0x66FFFFFF);
        for (String ligne : mrz) {
            Texte.mrz(g, font, ligne, x + 12 * k, by, 0.7f * k, 0xFF222222);
            by += 10 * k;
        }
    }

    private static String remplir(String s, int n) {
        StringBuilder b = new StringBuilder(s.length() > n ? s.substring(0, n) : s);
        while (b.length() < n) b.append('<');
        return b.toString();
    }

    private static void cadre(GuiGraphics g, int x, int y, int w, int h, int c, int e) {
        g.fill(x, y, x + w, y + e, c);
        g.fill(x, y + h - e, x + w, y + h, c);
        g.fill(x, y, x + e, y + h, c);
        g.fill(x + w - e, y, x + w, y + h, c);
    }

    private static void pointilles(GuiGraphics g, int x, int y, int w, int h, int c) {
        for (int i = 0; i < w; i += 4) { g.fill(x + i, y, x + i + 2, y + 1, c); g.fill(x + i, y + h - 1, x + i + 2, y + h, c); }
        for (int i = 0; i < h; i += 4) { g.fill(x, y + i, x + 1, y + i + 2, c); g.fill(x + w - 1, y + i, x + w, y + i + 2, c); }
    }
}
