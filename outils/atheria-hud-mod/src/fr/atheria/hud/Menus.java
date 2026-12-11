package fr.atheria.hud;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.brigadier.StringReader;
import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.commands.arguments.item.ItemParser;
import net.minecraft.nbt.TagParser;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.FormattedCharSequence;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Écrans de menu (étape 4, Mika 24/11) : boutique d'Eniy, contrats radio, avant-postes sur la carte de l'île, tableau
 * d'honneur, péage des Coupeurs. Le serveur envoie l'état en JSON ({t:'ecran', genre, json}) ; les boutons renvoient des
 * commandes (/eniy acheter ..., /peage payer...). Même allure que la radio : verre fumé, Oswald pour les titres, Barlow.
 */
final class Menus extends Screen {
    static final ResourceLocation PANNEAU = AtheriaHud.rl("textures/gui/panneau.png");
    static final ResourceLocation CARTE = AtheriaHud.rl("textures/gui/carte_ile.png");
    static final ResourceLocation MEDAILLE = AtheriaHud.rl("textures/gui/medaille.png");
    static final ResourceLocation EPINGLE = AtheriaHud.rl("textures/gui/epingle.png");

    // Couleurs et polices de l'écran ouvert : chaque écran a sa propre DA (planches validées par Mika le 30/11/2026).
    private int AMBRE, ROUGE = DA.ROUGE, VERT, BLEU, OR, CLAIR, GRIS, SOMBRE, FOND, FOND_S, CADRE, BORD;
    private float K = 1f;
    private boolean sombre;
    private net.minecraft.network.chat.Style TITRE, TEXTE;

    /** Une DA par écran : fond (CADRE autour, BORD le panneau), cartes (FOND, opacité K), encres, polices. */
    private void theme() {
        VERT = 0x2E7D32; BLEU = 0x2F5D8A; sombre = false; K = 2.3f; FOND_S = 0xFFFFFF;
        switch (genre) {
            case "boutique" -> { // A1 l'étal d'Eniy : comptoir en carton, étiquettes, marqueur
                CADRE = 0x6B4A2E; BORD = 0xD8C096; FOND = 0xF3E6C4; TITRE = DA.MARQUEUR; TEXTE = DA.NARROW_GRAS;
                CLAIR = 0x2B1E12; GRIS = 0x4A3A28; SOMBRE = 0x7A6A52; AMBRE = 0xA8452A; OR = 0x2B1E12;
            }
            case "echange" -> { // A2 le tableau en liège et ses fiches tapées
                CADRE = 0x6E4B2A; BORD = 0xB88A5A; FOND = 0xF7F3EA; K = 2.6f; TITRE = DA.ELITE; TEXTE = DA.NARROW_GRAS;
                CLAIR = 0x1E1E1E; GRIS = 0x3F362C; SOMBRE = 0x5E5246; AMBRE = 0x8A3B1E; OR = 0x1E1E1E;
            }
            case "enchere" -> { // A3 le tableau noir du grand marché
                CADRE = 0x6B4A2E; BORD = 0x233128; FOND = 0xFFFFFF; K = 0.25f; FOND_S = 0xF2D16B; sombre = true; TITRE = DA.CRAIE; TEXTE = DA.ARCHITECTE;
                CLAIR = 0xEDEDE4; GRIS = 0xC9CFC4; SOMBRE = 0x9AAA9F; AMBRE = 0xF2D16B; OR = 0xF2D16B; VERT = 0x9BE38F; BLEU = 0x8EC9E8;
            }
            case "contrats" -> { // A4 les tickets de l'imprimante radio
                CADRE = 0x2A2C2E; BORD = 0xE4E1D8; FOND = 0xF7F5EE; K = 2.6f; TITRE = DA.PLEX_GRAS; TEXTE = DA.PLEX;
                CLAIR = 0x222222; GRIS = 0x444444; SOMBRE = 0x6E6E6E; AMBRE = 0x222222; OR = 0x222222; VERT = 0x6A3FA0;
            }
            case "avantpostes" -> { // A7 la carte d'état-major et la planchette
                CADRE = 0x4A4A36; BORD = 0xC9C3A0; FOND = 0xEFEBD6; TITRE = DA.MILITAIRE; TEXTE = DA.NARROW_GRAS;
                CLAIR = 0x1F2418; GRIS = 0x3D4430; SOMBRE = 0x60654C; AMBRE = 0x7A5A12; VERT = 0x2F5D8A;
                OR = 0x1F2418;
            }
            case "honneur" -> { // A5 le mur peint et les avis de recherche
                CADRE = 0x5E5B55; BORD = 0x8E8A82; FOND = 0xF1EEE6; K = 2.6f; TITRE = DA.POCHOIR; TEXTE = DA.NARROW_GRAS;
                CLAIR = 0x121212; GRIS = 0x333333; SOMBRE = 0x55524B; AMBRE = 0x121212; OR = 0x121212;
            }
            case "peage" -> { // A6 la tôle rouillée et la peinture qui coule
                CADRE = 0x2A140A; BORD = 0x5A2E1A; FOND = 0x000000; K = 1f; FOND_S = 0xD8402F; sombre = true; TITRE = DA.PEINTURE; TEXTE = DA.ARCHIVO_GRAS;
                CLAIR = 0xF1E6D6; GRIS = 0xD8C7B3; SOMBRE = 0xB09A84; AMBRE = 0xE0A040; OR = 0xF0C75E; VERT = 0x8FCB6A;
            }
            default -> { // C4 « Mayotte Dernière », la une du journal
                CADRE = 0x24282A; BORD = 0xF1EEE6; FOND = 0xE2DED2; K = 1.4f; TITRE = DA.GOTHIQUE; TEXTE = DA.CASLON;
                CLAIR = 0x121212; GRIS = 0x2A2A2A; SOMBRE = 0x555555; AMBRE = 0x121212; OR = 0x121212; ROUGE = 0x8A1E14; VERT = 0x121212; BLEU = 0x121212;
            }
        }
    }

    /** Texte du thème : ombre douce seulement sur les fonds sombres (sur papier, l'encre n'a pas d'ombre). */
    private void ecrit(GuiGraphics g, net.minecraft.network.chat.Style st, String s, float x, float y, int rgb, float a, float e, boolean centre) {
        if (sombre) Dessin.ecrit(g, st, s, x, y, rgb, a, e, centre);
        else DA.t(g, st, s, x, y, rgb, a, e, centre ? 0.5f : 0f);
    }

    private String genre;
    private JsonObject d;
    private long ouverture, fermeture = -1, recu;
    private String onglet = "acheter", rayon = null;
    private final List<Zone> zones = new ArrayList<>();
    private int mx, my;
    private int prixVente = 10, page = 0;

    private record Zone(float x, float y, float l, float h, Runnable action) {
        boolean dedans(double px, double py) {
            return px >= x && px < x + l && py >= y && py < y + h;
        }
    }

    private Menus(String genre, JsonObject d) {
        super(Component.literal("Atheria"));
        this.genre = genre;
        this.d = d;
        ouverture = recu = Dessin.maintenant();
        theme();
        if (d.has("onglet")) onglet = d.get("onglet").getAsString();
    }

    /** Appelé par AtheriaHud.recevoir : ouvre l'écran, ou le met à jour sans l'animation d'ouverture. */
    static void recevoir(String genre, String json) {
        Minecraft mc = Minecraft.getInstance();
        if ("fermer".equals(genre)) {
            if (mc.screen instanceof Carte c) c.onClose();
            if (mc.screen instanceof Menus m) m.onClose();
            return;
        }
        JsonObject o = JsonParser.parseString(json == null || json.isEmpty() ? "{}" : json).getAsJsonObject();
        // une mise à jour (« maj ») ne rouvre pas un écran que le joueur a fermé
        boolean ouvert = mc.screen instanceof Menus m0 && m0.genre.equals(genre) && m0.fermeture < 0;
        if (o.has("maj") && o.get("maj").getAsBoolean() && !ouvert) return;
        if (mc.screen instanceof Menus m && m.genre.equals(genre) && m.fermeture < 0) {
            m.d = o;
            m.recu = Dessin.maintenant();
            if (o.has("onglet")) m.onglet = o.get("onglet").getAsString();
            if (o.has("message") && !o.get("message").getAsString().isEmpty())
                son(o.has("ok") && o.get("ok").getAsBoolean() ? SoundEvents.ITEM_PICKUP : SoundEvents.VILLAGER_NO, 0.7f, 1f);
            return;
        }
        mc.setScreen(new Menus(genre, o));
        switch (genre) {
            case "peage" -> {
                son(SoundEvents.NOTE_BLOCK_BELL.value(), 0.6f, 0.6f);
                son(SoundEvents.PILLAGER_AMBIENT, 0.6f, 0.8f);
            }
            case "boutique" -> son(SoundEvents.ARMOR_EQUIP_LEATHER.value(), 0.8f, 1f);
            default -> son(SoundEvents.BOOK_PAGE_TURN, 0.9f, 1f);
        }
    }

    static void son(SoundEvent s, float volume, float hauteur) {
        Minecraft.getInstance().getSoundManager().play(SimpleSoundInstance.forUI(s, hauteur, volume));
    }

    private static void commande(String c) {
        var p = Minecraft.getInstance().player;
        if (p != null) p.connection.sendCommand(c);
        son(SoundEvents.UI_BUTTON_CLICK.value(), 0.35f, 1.2f);
    }

    // ------------------------------------------------------------------ objets (icônes)
    private static final Map<String, ItemStack> OBJETS = new HashMap<>();

    static ItemStack objet(String id) {
        return OBJETS.computeIfAbsent(id, k -> {
            try {
                var mc = Minecraft.getInstance();
                var r = new ItemParser(mc.level.registryAccess()).parse(new StringReader(k));
                return new ItemStack(r.item(), 1, r.components());
            } catch (Throwable e) {
                return new ItemStack(Items.BARRIER);
            }
        });
    }

    /** Objet complet envoyé par le serveur (SNBT de ItemStack.save) : arme TaCZ, enchantements, nom... */
    static ItemStack objetNbt(String snbt) {
        return OBJETS.computeIfAbsent("nbt:" + snbt, k -> {
            try {
                var mc = Minecraft.getInstance();
                return ItemStack.parseOptional(mc.level.registryAccess(), TagParser.parseTag(snbt));
            } catch (Throwable e) {
                return new ItemStack(Items.BARRIER);
            }
        });
    }

    /** Nom de l'objet dans la langue du joueur (le serveur ne connaît que l'anglais). */
    private static String nomObjet(String snbt, String parDefaut) {
        ItemStack it = objetNbt(snbt);
        return it.is(Items.BARRIER) ? parDefaut : it.getHoverName().getString();
    }

    /** Coupe un texte trop long avec « … » pour qu'il tienne dans la largeur (pixels, à l'échelle e). */
    private String raccourci(String s, float largeur, float e) {
        if (Dessin.largeur(TEXTE, s) * e <= largeur) return s;
        while (s.length() > 1 && Dessin.largeur(TEXTE, s + "…") * e > largeur) s = s.substring(0, s.length() - 1);
        return s.trim() + "…";
    }

    /** Démonstration : choisit un onglet ou un rayon sans clic. */
    void demo(String choix) {
        if (choix.equals("vendre")) onglet = "vendre";
        else rayon = choix;
    }

    // ------------------------------------------------------------------ écran
    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void onClose() {
        if (fermeture >= 0) return;
        fermeture = Dessin.maintenant();
    }

    @Override
    public boolean mouseClicked(double x, double y, int b) {
        if (b == 0 && fermeture < 0) for (Zone z : new ArrayList<>(zones)) if (z.dedans(x, y)) {
            z.action().run();
            return true;
        }
        return super.mouseClicked(x, y, b);
    }

    private float fondu(long t) {
        float a = Dessin.lisse((t - ouverture) / 220f);
        if (fermeture >= 0) a *= 1f - Dessin.lisse((t - fermeture) / 200f);
        return a;
    }

    @Override
    public void renderBackground(GuiGraphics g, int mx, int my, float pt) {
        float a = fondu(Dessin.maintenant());
        Integer base = switch (genre) {
            case "boutique" -> 0x2A211B;
            case "echange" -> 0x5E3A1C;
            case "enchere" -> 0x1F2622;
            case "contrats" -> 0x26292C;
            case "avantpostes" -> 0x3E4430;
            case "honneur" -> 0x77746C;
            case "peage" -> 0x1D211C;
            case "absence" -> 0x24282A;
            default -> null;
        };
        if (base != null) {
            g.fill(0, 0, width, height, Dessin.argb(base, a));
            return;
        }
        boolean danger = genre.equals("peage");
        g.fill(0, 0, width, height, Dessin.argb(danger ? 0x140404 : 0x07060A, (danger ? 0.5f : 0.45f) * a));
        Dessin.texture(g, Dessin.VIGNETTE, 0, 0, width, height, danger ? 0.25f : 0f, 0f, 0f, 0.95f * a);
    }

    @Override
    public void render(GuiGraphics g, int mx, int my, float pt) {
        this.mx = mx;
        this.my = my;
        renderBackground(g, mx, my, pt);
        long t = Dessin.maintenant();
        if (fermeture >= 0 && t - fermeture > 200) {
            Minecraft.getInstance().setScreen(null);
            return;
        }
        zones.clear();
        float a = fondu(t);
        g.pose().pushPose();
        g.pose().translate(0, (1f - Dessin.lisse((t - ouverture) / 300f)) * 8f, 0);
        try {
            switch (genre) {
                case "boutique" -> enPlanche(g, () -> boutiqueDA(g, t, a));
                case "contrats" -> enPlanche(g, () -> contratsDA(g, t, a));
                case "avantpostes" -> enPlanche(g, () -> avantPostesDA(g, t, a));
                case "honneur" -> enPlanche(g, () -> honneurDA(g, t, a));
                case "peage" -> enPlanche(g, () -> peageDA(g, t, a));
                case "absence" -> enPlanche(g, () -> absenceDA(g, t, a));
                case "enchere" -> enPlanche(g, () -> enchereDA(g, t, a));
                case "echange" -> enPlanche(g, () -> echangeDA(g, t, a));
                default -> onClose();
            }
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] écran {} : {}", genre, e.toString());
            onClose();
        }
        g.pose().popPose();
    }

    // ------------------------------------------------------------------ éléments communs
    /** Panneau de verre fumé centré ; renvoie {x, y, l, h}. */
    private float[] panneau(GuiGraphics g, float l, float h, float a) {
        l = Math.min(l, width - 24);
        h = Math.min(h, height - 20);
        float x = Math.round((width - l) / 2f), y = Math.round((height - h) / 2f);
        DA.rect(g, x - 10, y - 8, l + 22, h + 22, 0x000000, 0.35f * a);
        DA.rect(g, x - 14, y - 12, l + 28, h + 24, CADRE, a);
        DA.rect(g, x - 9, y - 7, l + 18, h + 14, BORD, a);
        motif(g, x - 9, y - 7, l + 18, h + 14, a);
        return new float[]{x, y, l, h};
    }

    /** Matière du fond : planches, liège, craie, fibres de tôle... (traits discrets, jamais sous le texte en contraste). */
    private void motif(GuiGraphics g, float x, float y, float l, float h, float a) {
        switch (genre) {
            case "boutique" -> { for (float k = y + 22; k < y + h; k += 22) DA.rect(g, x, k, l, 1, 0x8C6B42, 0.35f * a); }
            case "echange" -> { for (int i = 0; i < 160; i++) { float px = x + (i * 97 % 1000) / 1000f * l, py = y + (i * 61 % 997) / 997f * h; DA.rect(g, px, py, 1.5f, 1.5f, 0x7A5432, 0.45f * a); } }
            case "enchere" -> { DA.rect(g, x + 20, y + h * 0.35f, l * 0.5f, 10, 0xFFFFFF, 0.025f * a); DA.rect(g, x + l * 0.4f, y + h * 0.7f, l * 0.45f, 14, 0xFFFFFF, 0.02f * a); }
            case "contrats" -> { DA.rect(g, x, y, l, 3, 0x000000, 0.08f * a); }
            case "avantpostes" -> { for (float k = x + 40; k < x + l; k += 40) DA.rect(g, k, y, 1, h, 0x6E6A4E, 0.18f * a); for (float k = y + 40; k < y + h; k += 40) DA.rect(g, x, k, l, 1, 0x6E6A4E, 0.18f * a); }
            case "honneur" -> { for (int i = 0; i < 120; i++) { float px = x + (i * 89 % 1000) / 1000f * l, py = y + (i * 53 % 991) / 991f * h; DA.rect(g, px, py, 2, 2, 0x6E6A62, 0.4f * a); } }
            case "peage" -> { for (float k = x + 6; k < x + l; k += 18) DA.rect(g, k, y, 2, h, 0x3E1E10, 0.35f * a); }
            default -> { }
        }
    }

    /** En-tête : icône (objet), titre en Oswald, filet de couleur ; « droite » s'écrit à l'autre bout. */
    private void entete(GuiGraphics g, float[] p, ItemStack icone, String titre, int couleur, String droite, float a) {
        float x = p[0], y = p[1];
        float tx = x;
        if (icone != null) {
            objetEn(g, icone, x, y - 2, 1f, a);
            tx += 20;
        }
        ecrit(g, TITRE, titre, tx, y + 1, couleur, a, 1f, false);
        g.fill(Math.round(x), Math.round(y + 17), Math.round(x + p[2]), Math.round(y + 18), Dessin.argb(couleur, 0.55f * a));
        if (droite != null) ecrit(g, TEXTE, droite, x + p[2] - Dessin.largeur(TEXTE, droite), y + 5, GRIS, a, 1f, false);
    }

    private static void objetEn(GuiGraphics g, ItemStack it, float x, float y, float e, float a) {
        if (a < 0.4f) return; // les objets ne savent pas être transparents : ils arrivent quand le panneau est là
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(e, e, 1f);
        g.renderItem(it, 0, 0);
        g.pose().popPose();
    }

    private static void cadre(GuiGraphics g, float x, float y, float l, float h, int rgb, float a) {
        int x0 = Math.round(x), y0 = Math.round(y), x1 = Math.round(x + l), y1 = Math.round(y + h);
        g.fill(x0, y0, x1, y0 + 1, Dessin.argb(rgb, a));
        g.fill(x0, y1 - 1, x1, y1, Dessin.argb(rgb, a));
        g.fill(x0, y0 + 1, x0 + 1, y1 - 1, Dessin.argb(rgb, a));
        g.fill(x1 - 1, y0 + 1, x1, y1 - 1, Dessin.argb(rgb, a));
    }

    private boolean survol(float x, float y, float l, float h) {
        return mx >= x && mx < x + l && my >= y && my < y + h;
    }

    /** Bouton dessiné (fond léger, filet coloré, texte en Oswald réduit). */
    private void bouton(GuiGraphics g, float x, float y, float l, float h, String texte, int couleur, boolean actif, float a, Runnable action) {
        boolean s = actif && survol(x, y, l, h);
        g.fill(Math.round(x), Math.round(y), Math.round(x + l), Math.round(y + h), Dessin.argb(s ? couleur : 0x000000, (s ? 0.28f : 0.35f) * a));
        cadre(g, x, y, l, h, couleur, (actif ? (s ? 1f : 0.7f) : 0.3f) * a);
        float e = 0.75f;
        float w = Dessin.largeur(TITRE, texte) * e;
        ecrit(g, TITRE, texte, x + (l - w) / 2f, y + (h - 9 * e) / 2f - 1, actif ? (s ? CLAIR : couleur) : SOMBRE, a, e, false);
        if (actif && action != null) zones.add(new Zone(x, y, l, h, action));
    }

    private List<FormattedCharSequence> couper(String s, int largeur) {
        return font.split(Dessin.en(TEXTE, s), largeur);
    }

    private void lignes(GuiGraphics g, List<FormattedCharSequence> l, float x, float y, int rgb, float a) {
        for (FormattedCharSequence s : l) {
            g.drawString(font, s, Math.round(x), Math.round(y), Dessin.argb(rgb, a), false);
            y += 9;
        }
    }

    /** Apparition en cascade : l'élément n arrive un peu après le précédent. */
    private float cascade(long t, int n, float a) {
        return a * Dessin.lisse((t - ouverture - 120 - n * 45) / 220f);
    }

    private static String duree(long ms) {
        long m = Math.max(0, ms / 60000);
        if (m >= 48 * 60) return (m / 1440) + " jours";
        if (m >= 60) return (m / 60) + " h " + String.format("%02d", m % 60);
        return m + " min";
    }

    private static String direction(double dx, double dz) {
        String[] r = {"nord", "nord-est", "est", "sud-est", "sud", "sud-ouest", "ouest", "nord-ouest"};
        double ang = Math.toDegrees(Math.atan2(dx, -dz));
        return r[Math.floorMod(Math.round(ang / 45.0), 8)];
    }


    // ------------------------------------------------------------------ planches (DA 30/11) : on dessine dans le repère 960 x 540 de la planche
    private float S = 1f, OX, OY;

    private void planche() {
        S = Math.min(width / 960f, height / 540f);
        OX = (width - 960 * S) / 2f;
        OY = (height - 540 * S) / 2f;
    }

    private float bx() { return (mx - OX) / S; }
    private float by() { return (my - OY) / S; }

    private boolean sur(float x, float y, float l, float h) {
        float px = bx(), py = by();
        return px >= x && px < x + l && py >= y && py < y + h;
    }

    private void zone(float x, float y, float l, float h, Runnable r) {
        zones.add(new Zone(OX + x * S, OY + y * S, l * S, h * S, r));
    }

    /** Taille de police CSS de la planche (px) vers l'échelle d'une police TTF de taille 11. */
    private static float px(float css) { return css / 11.5f; }

    private void T(net.minecraft.network.chat.Style st, String s, float x, float y, float css, int rgb, float a, float ancre) {
        DA.t(g0, st, s, x, y, rgb, a, px(css), ancre);
    }

    private float W(net.minecraft.network.chat.Style st, String s, float css) { return DA.l(st, s) * px(css); }

    private void R(float x, float y, float l, float h, int rgb, float a) { DA.rect(g0, x, y, l, h, rgb, a); }

    /** Contour d'un rectangle, épaisseur e. */
    private void C(float x, float y, float l, float h, float e, int rgb, float a) {
        R(x, y, l, e, rgb, a); R(x, y + h - e, l, e, rgb, a); R(x, y + e, e, h - 2 * e, rgb, a); R(x + l - e, y + e, e, h - 2 * e, rgb, a);
    }

    /** Disque plein (rangées de rectangles), ou demi-disque du bas si bas = true. */
    private void D(float cx, float cy, float r, int rgb, float a, boolean bas) {
        for (float k = bas ? 0 : -r; k < r; k += 1f) {
            float w = (float) Math.sqrt(Math.max(0, r * r - (k + 0.5f) * (k + 0.5f)));
            R(cx - w, cy + k, 2 * w, 1.05f, rgb, a);
        }
    }

    private void objetP(ItemStack it, float x, float y, float taille, float a) { objetEn(g0, it, x, y, taille / 16f, a); }

    /** Lignes coupées à la largeur ; renvoie la hauteur écrite. */
    private float bloc(net.minecraft.network.chat.Style st, String s, float x, float y, float largeur, float css, float interligne, int rgb, float a, int max, float ancre) {
        List<String> l = DA.lignes(st, s, largeur, px(css));
        int n = Math.min(max, l.size());
        for (int i = 0; i < n; i++) {
            String li = l.get(i);
            if (i == max - 1 && l.size() > max) li = li + "…";
            T(st, li, x, y + i * css * interligne, css, rgb, a, ancre);
        }
        return n * css * interligne;
    }

    private GuiGraphics g0;

    private void enPlanche(GuiGraphics g, Runnable r) {
        g0 = g;
        planche();
        g.pose().pushPose();
        g.pose().translate(OX, OY, 0);
        g.pose().scale(S, S, 1f);
        r.run();
        g.pose().popPose();
    }

    // ------------------------------------------------------------------ A1 l'étal d'Eniy (planche v2 validée)
    private void boutiqueDA(GuiGraphics g, long t, float a) {
        R(0, 0, 960, 540, 0x2A211B, a);
        // auvent à carreaux rouges et festons
        R(0, 0, 960, 54, 0xF6F1E8, a);
        for (int i = 0; i < 35; i++) for (int j = 0; j < 2; j++) {
            float x = i * 28, y = j * 28;
            R(x, y, 14, 28, 0xB22222, 0.92f * a);
            R(x + 14, y, 14, 14, 0xB22222, 0.92f * a);
        }
        for (int i = 0; i < 35; i++) D(14 + i * 28, 54, 13, 0xB22222, a, true);
        int solde = d.get("solde").getAsInt();
        T(DA.MARQUEUR, "Chez Eniy", 32, 80, 40, 0xF6EBD8, a, 0);
        T(DA.NARROW_GRAS, "« Satisfait ou satisfait. »", 32 + W(DA.MARQUEUR, "Chez Eniy", 40) + 14, 94, 17, 0xD8C6A8, a, 0);
        // tes bons
        String sb = String.valueOf(solde);
        float bw = 16 + W(DA.NARROW_GRAS, "TES BONS", 15) + 12 + W(DA.MARQUEUR, sb, 30) + 16;
        float bx0 = 928 - bw;
        R(bx0, 78, bw, 4 + 44, 0x1A1410, a);
        R(bx0, 74, bw, 44, 0xF6EBD8, a);
        T(DA.NARROW_GRAS, "TES BONS", bx0 + 16, 90, 15, 0x5C4A36, a, 0);
        T(DA.MARQUEUR, sb, bx0 + bw - 16, 83, 30, 0x1B1714, a, 1f);

        boolean vendre = onglet.equals("vendre");
        JsonArray rayons = d.getAsJsonArray("rayons");
        if (rayon == null) rayon = rayons.get(0).getAsJsonArray().get(0).getAsString();
        float y = 136;
        for (JsonElement e : rayons) {
            JsonArray r = e.getAsJsonArray();
            String cle = r.get(0).getAsString(), nom = court(r.get(1).getAsString());
            boolean choisi = !vendre && cle.equals(rayon), s = !choisi && sur(32, y, 168, 46);
            if (choisi) R(32, y + 4, 168, 46, 0x1A1410, a);
            R(32, y, 168, 46, choisi ? 0xE2C08F : s ? 0x5E4A3A : 0x4A3A2D, a);
            T(DA.MARQUEUR, nom, 46, y + 13, 21, choisi ? 0x1B1714 : 0xF0E2CB, a, 0);
            if (!choisi) zone(32, y, 168, 46, () -> { rayon = cle; onglet = "acheter"; d.addProperty("message", ""); son(SoundEvents.UI_BUTTON_CLICK.value(), 0.25f, 1.4f); });
            y += 54;
        }
        R(32, y, 168, 2, 0x4A3A2D, a);
        y += 10;
        boolean sv = !vendre && sur(32, y, 168, 46);
        if (vendre) R(32, y, 168, 46, 0xE2C08F, a);
        else C(32, y, 168, 46, 2, 0xE2C08F, a);
        if (sv) R(34, y + 2, 164, 42, 0x4A3A2D, a);
        T(DA.MARQUEUR, "Je te rachète", 46, y + 13, 21, vendre ? 0x1B1714 : 0xE2C08F, a, 0);
        if (!vendre) zone(32, y, 168, 46, () -> { onglet = "vendre"; d.addProperty("message", ""); son(SoundEvents.UI_BUTTON_CLICK.value(), 0.25f, 1.4f); });

        // le comptoir
        R(224, 136, 704, 330, 0x5B3E2A, a);
        R(224, 454, 704, 12, 0x46301F, a);
        if (vendre) rachatDA(t, a);
        else etalDA(t, a, solde);

        // la réponse d'Eniy : un ticket de caisse en bas à droite ; sinon l'aide sous le comptoir
        String m = d.has("message") ? d.get("message").getAsString() : "";
        boolean ok = d.has("ok") && d.get("ok").getAsBoolean();
        String aide = vendre ? "Eniy reprend tout ce qu'il rachète, par lots entiers. Ce qu'il cherche cette semaine vaut le double."
                : "Clique un article pour l'acheter. Les prix montent quand le stock baisse, tout revient le lundi.";
        if (m.isEmpty() || !ok) {
            if (!m.isEmpty()) {
                float am = a * Dessin.lisse((t - recu) / 200f);
                float mw = Math.min(640, W(DA.NARROW_GRAS, m, 16)) + 20;
                R(240, 404, mw, 26, 0xB4231C, am);
                bloc(DA.NARROW_GRAS, m, 250, 409, 640, 16, 1.2f, 0xFFF2E6, am, 1, 0);
            } else bloc(DA.NARROW_GRAS, aide, 240, vendre ? 404 : 410, vendre ? 400 : 600, 16, 1.25f, 0xF0E2CB, a, 2, 0);
        }
        if (!m.isEmpty() && ok) {
            float am = a * Dessin.lisse((t - recu) / 250f);
            float ty = 540 - 92 * am;
            R(628, ty - 4, 300, 100, 0x000000, 0.3f * am);
            R(628, ty, 300, 96, 0xFBF8F0, am);
            T(DA.TICKET_GRAS, "TICKET · CHEZ ENIY", 644, ty + 12, 15, 0x232323, am, 0);
            bloc(DA.TICKET, m, 644, ty + 32, 268, 13, 1.25f, 0x232323, am, 2, 0);
            for (float k = 644; k < 912; k += 6) R(k, ty + 66, 3, 1, 0x999999, am);
            T(DA.TICKET_GRAS, "Reste", 644, ty + 72, 15, 0x232323, am, 0);
            T(DA.TICKET_GRAS, solde + (solde > 1 ? " bons" : " bon"), 912, ty + 72, 15, 0x232323, am, 1f);
        }
    }

    /** « Armes et munitions » tient mal sur le bouton : on garde le premier mot quand il est trop long. */
    private String court(String nom) {
        if (W(DA.MARQUEUR, nom, 21) <= 140) return nom;
        return nom.split(" ")[0];
    }

    private void etalDA(long t, float a, int solde) {
        float cw = (672 - 32) / 3f, ch = 96;
        int n = 0;
        for (JsonElement e : d.getAsJsonArray("articles")) {
            JsonArray ar = e.getAsJsonArray();
            if (!ar.get(6).getAsString().equals(rayon)) continue;
            if (n >= 6) break;
            float x = 240 + (n % 3) * (cw + 16), y = 150 + (n / 3) * (ch + 16);
            etiquette(t, cascade(t, n, a), ar, x, y, cw, ch, solde);
            n++;
        }
        if (n == 0) T(DA.MARQUEUR, "Rien sur ce rayon cette semaine.", 576, 290, 22, 0xF0E2CB, a, 0.5f);
    }

    /** Une étiquette en carton : grosse icône, nom lisible, prix au marqueur, et une seule pastille (PROMO ou EXCLUSIF). */
    private void etiquette(long t, float a, JsonArray ar, float x, float y, float l, float h, int solde) {
        String cle = ar.get(0).getAsString(), nom = ar.get(1).getAsString(), id = ar.get(2).getAsString();
        int nombre = ar.get(3).getAsInt(), prix = ar.get(4).getAsInt();
        boolean bloque = ar.get(5).getAsBoolean(), promo = ar.get(7).getAsBoolean();
        int stock = ar.size() > 8 ? ar.get(8).getAsInt() : -1, perso = ar.size() > 9 ? ar.get(9).getAsInt() : -1;
        boolean exclusif = ar.size() > 10 && ar.get(10).getAsBoolean();
        boolean epuise = !bloque && (stock == 0 || perso == 0), assez = solde >= prix;
        boolean gris = bloque || epuise;
        boolean s = !gris && sur(x, y, l, h);
        if (!gris) R(x, y + 4, l, h, 0x2E2016, a);
        if (s) R(x - 3, y - 3, l + 6, h + 6, 0xE2C08F, a);
        R(x, y, l, h, gris ? 0x8C7F6C : s ? 0xFFF6E2 : 0xF2E3C6, a);
        // case de l'objet
        float ix = x + 14, iy = y + (h - 48) / 2f;
        R(ix, iy, 48, 48, gris ? 0x6E6455 : 0xE3CFA6, a);
        C(ix, iy, 48, 48, 3, gris ? 0x5A5246 : 0xC8B184, a);
        if (bloque) T(DA.MARQUEUR, "?", ix + 24, iy + 12, 26, 0x3E3A33, a, 0.5f);
        else objetP(objet(id), ix + 8, iy + 8, 32, a);
        float tx = ix + 48 + 12, tw = x + l - 14 - tx;
        String n = nom + (nombre > 1 && !nom.contains("(x") ? " ×" + nombre : "");
        List<String> ln = DA.lignes(DA.NARROW_GRAS, n, tw, px(18));
        int nl = Math.min(2, ln.size());
        String info = bloque ? "Reviens plus solide" : stock == 0 ? "Épuisé, retour lundi" : perso == 0 ? "Ta limite, retour lundi"
                : !assez ? "Il t'en manque " + (prix - solde) : perso > 0 && perso <= 3 ? "Encore " + perso + " cette semaine" : stock > 0 && stock <= 5 ? "Plus que " + stock : null;
        float hh = nl * 18 * 1.15f + (gris ? 0 : 4 + 26) + (info != null ? 4 + 15 : 0);
        float ty = y + (h - hh) / 2f;
        for (int i = 0; i < nl; i++) T(DA.NARROW_GRAS, i == 1 && ln.size() > 2 ? ln.get(1) + "…" : ln.get(i), tx, ty + i * 18 * 1.15f, 18, gris ? 0x22201C : 0x1E1814, a, 0);
        ty += nl * 18 * 1.15f + 4;
        if (!gris) {
            T(DA.MARQUEUR, prix + (prix > 1 ? " bons" : " bon"), tx, ty, 26, promo ? 0xB4231C : assez ? 0x1B1714 : 0x8A7A66, a, 0);
            ty += 30;
        }
        if (info != null) T(DA.NARROW_GRAS, info, tx, ty, 15, gris ? 0x22201C : 0xB4231C, a, 0);
        // pastille
        String p = gris ? null : promo ? "PROMO" : exclusif ? "EXCLUSIF" : null;
        if (p != null) {
            float pw = W(DA.NARROW_GRAS, p, 14) + 18;
            g0.pose().pushPose();
            DA.pivote(g0, x + l - pw / 2f + 8, y - 2, 6);
            R(x + l - pw + 8, y - 12, pw, 22, promo ? 0xFF6A1A : 0xE2C08F, a);
            T(DA.NARROW_GRAS, p, x + l - pw / 2f + 8, y - 7, 14, 0x1B1714, a, 0.5f);
            g0.pose().popPose();
        }
        if (!gris) zone(x, y, l, h, () -> commande("eniy acheter " + cle));
    }

    /** Je te rachète : des bandes de carton, une par chose qu'Eniy reprend, et le gros bouton pour tout vendre. */
    private void rachatDA(long t, float a) {
        boolean marche = d.has("marche") && d.get("marche").getAsBoolean();
        T(DA.MARQUEUR, marche ? "Semaine du marché : la revente paie 50 % de plus" : "Ce qu'Eniy te rachète", 240, 150, 22, 0xF0E2CB, a, 0);
        float y = 186;
        int total = 0, n = 0;
        for (JsonElement e : d.getAsJsonArray("rachat")) {
            JsonArray r = e.getAsJsonArray();
            if (y + 30 > 400) break;
            String id = r.get(0).getAsString(), nom = r.get(1).getAsString();
            int prix = r.get(2).getAsInt(), lot = r.get(3).getAsInt(), possede = r.get(4).getAsInt();
            boolean cherche = r.get(5).getAsBoolean();
            int gain = Math.round(possede / lot * prix * (marche ? 1.5f : 1f));
            total += gain;
            float aa = cascade(t, n++, a);
            R(240, y, 672, 30, possede > 0 ? 0xF2E3C6 : 0xC9B694, aa);
            objetP(objet(id), 248, y + 3, 24, aa);
            String nm = nom.substring(0, 1).toUpperCase() + nom.substring(1);
            T(DA.NARROW_GRAS, nm, 282, y + 7, 17, 0x1E1814, aa, 0);
            if (cherche) {
                float cx = 282 + W(DA.NARROW_GRAS, nm, 17) + 12, cw = W(DA.NARROW_GRAS, "RECHERCHÉ ×2", 13) + 14;
                R(cx, y + 5, cw, 20, 0xFF6A1A, aa);
                T(DA.NARROW_GRAS, "RECHERCHÉ ×2", cx + cw / 2f, y + 9, 13, 0x1B1714, aa, 0.5f);
            }
            T(DA.NARROW_GRAS, prix + (prix > 1 ? " bons" : " bon") + (lot > 1 ? " les " + lot : " pièce"), 600, y + 7, 16, 0x5C4A36, aa, 0);
            String moi = possede == 0 ? "tu n'en as pas" : "tu en as " + possede + (gain > 0 ? " · " + gain + " bons" : "");
            T(possede > 0 ? DA.MARQUEUR : DA.NARROW_GRAS, moi, 900, y + (possede > 0 ? 4 : 7), possede > 0 ? 18 : 16, possede > 0 ? 0x1B1714 : 0x6A5B49, aa, 1f);
            y += 35;
        }
        String b = total > 0 ? "Tout vendre : " + total + " bons" : "Rien à vendre";
        float bw = W(DA.MARQUEUR, b, 22) + 40, bx0 = 912 - bw;
        boolean s = total > 0 && sur(bx0, 404, bw, 40);
        if (total > 0) R(bx0, 408, bw, 40, 0x1A1410, a);
        R(bx0, 404, bw, 40, total > 0 ? (s ? 0xF6D9A8 : 0xE2C08F) : 0x6E5A48, a);
        T(DA.MARQUEUR, b, bx0 + bw / 2f, 414, 22, total > 0 ? 0x1B1714 : 0xC9B694, a, 0.5f);
        if (total > 0) zone(bx0, 404, bw, 40, () -> commande("eniy vendre"));
    }


    // ------------------------------------------------------------------ A2 le tableau d'échange en liège (planche v2 validée)
    private int pagesEchange = 1;

    private void echangeDA(GuiGraphics g, long t, float a) {
        R(0, 0, 960, 540, 0x8A5C33, a);
        for (int i = 0; i < 107; i++) for (int j = 0; j < 60; j++) if (((i * 7 + j * 13) & 3) == 0) R(i * 9, j * 9, 1.5f, 1.5f, 0x321C0A, 0.35f * a);
        C(0, 0, 960, 540, 10, 0x5E3A1C, a);
        if (!onglet.equals("miennes")) onglet = "marche";
        int solde = d.get("solde").getAsInt();
        // titre sur fiche
        String titre = "Tableau d'échange · Longoni";
        float tw = W(DA.ELITE, titre, 24) + 36;
        R(30, 31, tw, 42, 0x000000, 0.35f * a);
        R(30, 28, tw, 42, 0xF7F3E8, a);
        T(DA.ELITE, titre, 48, 38, 24, 0x1E1A16, a, 0);
        // onglets à droite
        JsonArray offres = d.getAsJsonArray("offres");
        int miennes = d.get("miennes").getAsInt(), max = d.get("max").getAsInt();
        int caisse = d.get("caisse").getAsInt(), retours = d.get("retours").getAsInt();
        String[] lib = {"Marché · " + offres.size(), "Mes offres · " + miennes + "/" + max, "Ma caisse · " + caisse + (caisse > 1 ? " bons" : " bon") + (retours > 0 ? " + " + retours : "")};
        float x = 930;
        for (int i = 2; i >= 0; i--) {
            float bw = W(DA.NARROW_GRAS, lib[i], 16) + 28;
            x -= bw;
            boolean ouvert = (i == 0 && onglet.equals("marche")) || (i == 1 && onglet.equals("miennes"));
            boolean s = !ouvert && sur(x, 32, bw, 34);
            if (ouvert) R(x, 35, bw, 34, 0x000000, 0.35f * a);
            R(x, 32, bw, 34, ouvert ? 0xF7F3E8 : s ? 0x5A4330 : 0x3B2A1C, a);
            T(DA.NARROW_GRAS, lib[i], x + bw / 2f, 41, 16, ouvert ? 0x1E1A16 : 0xF7F3E8, a, 0.5f);
            final int k = i;
            if (!ouvert && (k < 2 || caisse > 0 || retours > 0)) zone(x, 32, bw, 34, () -> {
                if (k == 2) commande("echange encaisser");
                else { onglet = k == 0 ? "marche" : "miennes"; page = 0; d.addProperty("message", ""); son(SoundEvents.UI_BUTTON_CLICK.value(), 0.25f, 1.4f); }
            });
            x -= 8;
        }
        // fiches punaisées, 3 x 2
        List<JsonArray> liste = new ArrayList<>();
        for (JsonElement e : offres) if (!onglet.equals("miennes") || e.getAsJsonArray().get(6).getAsBoolean()) liste.add(e.getAsJsonArray());
        int parPage = 6;
        pagesEchange = Math.max(1, (liste.size() + parPage - 1) / parPage);
        if (pagesEchange > 1) parPage = 5;
        pagesEchange = Math.max(1, (liste.size() + parPage - 1) / parPage);
        page = Math.min(page, pagesEchange - 1);
        float cw = (600 - 32) / 3f, ch = 130;
        int n = 0;
        for (int i = page * parPage; i < liste.size() && n < parPage; i++, n++)
            fiche(cascade(t, n, a), liste.get(i), 30 + (n % 3) * (cw + 16), 96 + (n / 3) * (ch + 16), cw, ch, solde, onglet.equals("miennes"));
        if (liste.isEmpty()) {
            String vide = onglet.equals("miennes") ? "Tu n'as rien en vente. Prends l'objet en main, choisis ton prix à droite." : "Le tableau est vide. Les premiers vendeurs fixeront les prix.";
            bloc(DA.ELITE, vide, 330, 220, 520, 20, 1.3f, 0xFFF5DD, a, 3, 0.5f);
        }
        if (pagesEchange > 1) {
            float px0 = 30 + (5 % 3) * (cw + 16), py0 = 96 + ch + 16;
            for (float k = 0; k < cw; k += 10) { R(px0 + k, py0, 6, 2, 0xF7F3E8, 0.55f * a); R(px0 + k, py0 + ch - 2, 6, 2, 0xF7F3E8, 0.55f * a); }
            for (float k = 0; k < ch; k += 10) { R(px0, py0 + k, 2, 6, 0xF7F3E8, 0.55f * a); R(px0 + cw - 2, py0 + k, 2, 6, 0xF7F3E8, 0.55f * a); }
            bloc(DA.NARROW_GRAS, "Page " + (page + 1) + " sur " + pagesEchange + " · molette pour la suite", px0 + cw / 2f, py0 + ch / 2f - 18, cw - 24, 16, 1.3f, 0xF7F3E8, a, 2, 0.5f);
            zone(px0, py0, cw, ch, () -> page = (page + 1) % pagesEchange);
        }
        venteDA(a, miennes, max);
        // aide ou réponse, en bas
        String m = d.has("message") ? d.get("message").getAsString() : "";
        boolean ok = d.has("ok") && d.get("ok").getAsBoolean();
        String aide = onglet.equals("miennes") ? "Clique une de tes fiches pour la retirer. Une fiche reste 7 jours, puis revient dans ta caisse."
                : "Clique une fiche pour l'acheter. Une fiche reste 7 jours, puis revient dans ta caisse.";
        if (m.isEmpty()) T(DA.NARROW_GRAS, aide, 30, 496, 16, 0xFFF5DD, a, 0);
        else {
            float am = a * Dessin.lisse((t - recu) / 200f);
            float mw = Math.min(880, W(DA.NARROW_GRAS, m, 16)) + 20;
            R(30, 490, mw, 28, ok ? 0x1E6B3A : 0xB4231C, am);
            bloc(DA.NARROW_GRAS, m, 40, 496, 880, 16, 1.2f, 0xFFFFFF, am, 1, 0);
        }
    }

    /** Une fiche tapée à la machine, punaisée : objet, nom, gros prix, vendeur et temps qui reste. */
    private void fiche(float a, JsonArray o, float x, float y, float l, float h, int solde, boolean gerer) {
        int id = o.get(0).getAsInt(), nombre = o.get(3).getAsInt(), prix = o.get(4).getAsInt(), heures = o.get(7).getAsInt();
        String nom = nomObjet(o.get(1).getAsString(), o.get(2).getAsString()), vendeur = o.get(5).getAsString();
        boolean mienne = o.get(6).getAsBoolean(), assez = solde >= prix;
        boolean cliquable = gerer || (!mienne && assez);
        boolean s = cliquable && sur(x, y, l, h);
        R(x + 2, y + 5, l, h, 0x000000, 0.3f * a);
        R(x, y, l, h, mienne ? 0xFFF0A8 : s ? 0xFFFFFF : 0xFBF9F2, a);
        if (s) C(x, y, l, h, 2, gerer ? 0xB4231C : 0x1E6B3A, a);
        int[] punaises = {0xC0392B, 0x2E6DB4, 0x27AE60};
        D(x + l / 2f, y + 2, 7, mienne ? 0xF1C40F : punaises[Math.floorMod(id, 3)], a, false);
        objetP(objetNbt(o.get(1).getAsString()), x + 14, y + 18, 32, a);
        String n = nom + (nombre > 1 ? " ×" + nombre : "");
        List<String> ln = DA.lignes(DA.ELITE, n, l - 14 - 54 - 10, px(18));
        float ny = ln.size() > 1 ? y + 18 : y + 27;
        for (int i = 0; i < Math.min(2, ln.size()); i++) T(DA.ELITE, i == 1 && ln.size() > 2 ? ln.get(1) + "…" : ln.get(i), x + 64, ny + i * 20, 18, 0x1E1A16, a, 0);
        T(DA.ELITE, prix + (prix > 1 ? " bons" : " bon"), x + 14, y + 66, 30, mienne || assez || gerer ? 0x1E1A16 : 0x8E8678, a, 0);
        String reste = heures >= 48 ? "reste " + (heures / 24) + " j" : heures >= 24 ? "part demain" : "part dans " + Math.max(1, heures) + " h";
        String bas = gerer ? "Clic pour la retirer · " + reste : mienne ? "Ton offre · " + reste : !assez ? "Il t'en manque " + (prix - solde) : vendeur + " · " + reste;
        boolean rouge = (!gerer && !mienne && !assez) || heures < 48;
        bloc(DA.NARROW_GRAS, bas, x + 14, y + 104, l - 28, 15, 1.2f, rouge ? 0xB4231C : 0x4A4136, a, 1, 0);
        if (cliquable) zone(x, y, l, h, () -> commande("echange " + (gerer ? "retirer " : "acheter ") + id));
    }

    /** Panneau de droite, toujours visible : vendre ce que l'on tient en main. */
    private void venteDA(float a, int miennes, int max) {
        float x = 660, y = 96, w = 270, h = 300;
        R(x + 2, y + 6, w, h, 0x000000, 0.35f * a);
        R(x, y, w, h, 0xF2EBDA, a);
        T(DA.ELITE, "Vendre ce que tu tiens", x + 18, y + 18, 20, 0x1E1A16, a, 0);
        int frais = d.get("frais").getAsInt(), pmin = d.get("prixMin").getAsInt(), pmax = d.get("prixMax").getAsInt();
        boolean plein = d.get("plein").getAsBoolean();
        JsonArray main = d.has("main") && d.get("main").isJsonArray() ? d.getAsJsonArray("main") : null;
        String interdit = main == null ? "" : main.get(3).getAsString();
        float yy = y + 52;
        if (main == null) {
            yy += bloc(DA.NARROW_GRAS, "Ferme le tableau, prends en main l'objet à vendre et rouvre-le.", x + 18, yy, w - 36, 16, 1.3f, 0x4A4136, a, 3, 0) + 8;
        } else {
            R(x + 18, yy, 40, 40, 0xE4DCC6, a);
            objetP(objetNbt(main.get(0).getAsString()), x + 22, yy + 4, 32, a);
            int nb = main.get(2).getAsInt();
            String nom = (nb > 1 ? nb + " × " : "") + nomObjet(main.get(0).getAsString(), main.get(1).getAsString());
            bloc(DA.NARROW_GRAS, interdit.isEmpty() ? nom : interdit, x + 68, yy + (interdit.isEmpty() ? 10 : 2), w - 86, 17, 1.2f, interdit.isEmpty() ? 0x1E1A16 : 0xB4231C, a, 2, 0);
            yy += 52;
        }
        boolean vendable = main != null && interdit.isEmpty() && miennes < max && !plein;
        T(DA.NARROW_GRAS, "Ton prix, en bons", x + 18, yy, 15, 0x4A4136, a, 0);
        yy += 20;
        prixVente = Math.max(pmin, Math.min(pmax, prixVente));
        int[] pas = {-10, -1, 1, 10};
        float[] bxs = {x + 18, x + 56, x + 178, x + 210};
        float[] bws = {34, 28, 28, 42};
        for (int i = 0; i < 4; i++) {
            int dp = pas[i];
            boolean actif = vendable && (dp < 0 ? prixVente > pmin : prixVente < pmax);
            boolean s = actif && sur(bxs[i], yy, bws[i], 38);
            R(bxs[i], yy, bws[i], 38, !actif ? 0xD8D0BC : s ? 0x5A4330 : 0x3B2A1C, a);
            T(DA.NARROW_GRAS, (dp > 0 ? "+" : "−") + Math.abs(dp), bxs[i] + bws[i] / 2f, yy + 11, 16, actif ? 0xF7F3E8 : 0x9A917E, a, 0.5f);
            if (actif) zone(bxs[i], yy, bws[i], 38, () -> prixVente = Math.max(pmin, Math.min(pmax, prixVente + dp)));
        }
        R(x + 88, yy, 86, 38, 0xFFFFFF, a);
        C(x + 88, yy, 86, 38, 2, 0x1E1A16, a);
        T(DA.ELITE, String.valueOf(prixVente), x + 131, yy + 6, 28, vendable ? 0x1E1A16 : 0x9A917E, a, 0.5f);
        yy += 50;
        String net = vendable ? "La PAF garde " + frais + " %. Tu touches " + (prixVente - (int) Math.floor(prixVente * frais / 100.0)) + " bons à la vente."
                : miennes >= max ? "Tu as déjà " + max + " offres sur le tableau." : plein ? "Le tableau est plein pour l'instant." : "La PAF garde " + frais + " % de chaque vente.";
        yy += bloc(DA.NARROW_GRAS, net, x + 18, yy, w - 36, 15, 1.35f, vendable ? 0x1E1A16 : 0x8A3B1E, a, 2, 0) + 10;
        int prix = prixVente;
        float by0 = Math.min(yy, y + h - 60);
        boolean s = vendable && sur(x + 18, by0, w - 36, 42);
        R(x + 18, by0, w - 36, 42, vendable ? (s ? 0x24804A : 0x1E6B3A) : 0xBDB4A0, a);
        T(DA.NARROW_GRAS, "Afficher l'offre", x + w / 2f, by0 + 12, 18, 0xFFFFFF, a, 0.5f);
        if (vendable) zone(x + 18, by0, w - 36, 42, () -> commande("echange vendre " + prix));
    }

    @Override
    public boolean mouseScrolled(double x, double y, double dx, double dy) {
        if (genre.equals("echange") && pagesEchange > 1 && dy != 0) {
            page = Math.floorMod(page + (dy < 0 ? 1 : -1), pagesEchange);
            return true;
        }
        return super.mouseScrolled(x, y, dx, dy);
    }


    // ------------------------------------------------------------------ A3 le tableau noir des enchères (planche validée)
    private void enchereDA(GuiGraphics g, long t, float a) {
        R(0, 0, 960, 540, 0x1F2622, a);
        R(116, 48, 740, 440, 0x000000, 0.35f * a);
        R(110, 40, 740, 440, 0x6B4A2E, a);
        R(128, 58, 704, 404, 0x24332C, a);
        int lot = d.get("lot").getAsInt(), lots = d.get("lots").getAsInt();
        T(DA.CRAIE, "À vendre ce soir", 156, 84, 34, 0xEEF0E8, a, 0);
        T(DA.ARCHITECTE, "lot " + lot + " sur " + lots, 804, 92, 20, 0xCFD6C8, a, 1f);
        // l'objet dans un carré de craie pointillé
        for (float k = 0; k < 72; k += 9) { R(156 + k, 136, 5, 3, 0xEEF0E8, 0.7f * a); R(156 + k, 205, 5, 3, 0xEEF0E8, 0.7f * a); R(156, 136 + k, 3, 5, 0xEEF0E8, 0.7f * a); R(225, 136 + k, 3, 5, 0xEEF0E8, 0.7f * a); }
        objetP(objet(d.get("objet").getAsString()), 168, 148, 48, a);
        bloc(DA.CRAIE_FINE, d.get("nom").getAsString(), 252, 148, 560, 40, 1.05f, 0xEEF0E8, a, 2, 0);
        int prix = d.get("prix").getAsInt(), solde = d.get("solde").getAsInt();
        String chef = d.has("chef") ? d.get("chef").getAsString() : "";
        boolean moi = chef.equals(d.get("moi").getAsString());
        T(DA.ARCHITECTE, chef.isEmpty() ? "Mise de départ" : "Plus haute mise", 156, 240, 20, 0xCFD6C8, a, 0);
        T(DA.CRAIE, String.valueOf(prix), 152, 266, 92, 0xF4E27A, a, 0);
        if (!chef.isEmpty()) {
            String c = moi ? "toi" : chef;
            T(DA.ARCHITECTE, c, 156, 352, 22, moi ? 0x9BE38F : 0xEEF0E8, a, 0);
            R(156, 377, W(DA.ARCHITECTE, c, 22), 2, moi ? 0x9BE38F : 0xEEF0E8, a);
        }
        // il reste : des bâtons de craie, un par quart de minute
        long reste = Math.max(0, d.get("fin").getAsLong() - (t - recu));
        long duree = Math.max(1, d.get("duree").getAsLong());
        int total = (int) Math.max(1, Math.ceil(duree / 15000.0)), vifs = (int) Math.ceil(reste / 15000.0);
        T(DA.ARCHITECTE, "Il reste", 340, 300, 20, 0xCFD6C8, a, 0);
        float x = 342;
        for (int i = 0; i < total; i++) {
            boolean vif = i < vifs;
            int col = reste < 20000 && vif ? 0xE87A6A : 0xEEF0E8;
            float al = (vif ? 1f : 0.35f) * a;
            if (i % 5 == 4) {
                g0.pose().pushPose();
                DA.pivote(g0, x - 22, 344, -22);
                R(x - 46, 342, 48, 3, col, al);
                g0.pose().popPose();
                x += 14;
            } else { R(x, 328, 3, 30, col, al); x += 10; }
        }
        String sec = reste <= 0 ? "Adjugé !" : reste >= 60000 ? (reste / 60000) + " min " + String.format("%02d", (reste / 1000) % 60) : (reste / 1000) + " s";
        T(DA.CRAIE_FINE, sec, Math.max(x + 24, 530), 326, 30, reste < 20000 ? 0xE87A6A : 0xEEF0E8, a, 0);
        // miser
        int[] pas = chef.isEmpty() ? new int[]{0} : new int[]{1, 5, 10};
        float bxx = 156;
        for (int i = 0; i < pas.length; i++) {
            int mise = prix + pas[i];
            boolean ok = reste > 0 && solde >= mise && !moi;
            String lib = i == 0 ? "Miser " + mise : "+" + pas[i];
            float css = i == 0 ? 30 : 22, bw = W(DA.CRAIE, lib, css) + 52, bh = i == 0 ? 52 : 44, byy = i == 0 ? 394 : 398;
            boolean s = ok && sur(bxx, byy, bw, bh);
            if (s) R(bxx + 3, byy + 3, bw - 6, bh - 6, 0xFFFFFF, 0.08f * a);
            C(bxx, byy, bw, bh, 3, ok ? 0xEEF0E8 : 0x6E7A72, a);
            T(DA.CRAIE, lib, bxx + bw / 2f, byy + (bh - css) / 2f + 1, css, ok ? 0xEEF0E8 : 0x6E7A72, a, 0.5f);
            if (ok) zone(bxx, byy, bw, bh, () -> commande("enchere " + mise));
            bxx += bw + 14;
        }
        String info = moi ? "c'est toi qui mènes · tu as " + solde + " bons" : "tu as " + solde + (solde > 1 ? " bons" : " bon");
        T(DA.ARCHITECTE, info, bxx + 6, 410, 20, 0xCFD6C8, a, 0);
        // la craie et l'éponge, sur le rebord
        g0.pose().pushPose(); DA.pivote(g0, 170, 505, -8); R(140, 498, 60, 14, 0xF2F0E6, a); g0.pose().popPose();
        g0.pose().pushPose(); DA.pivote(g0, 254, 503, 4); R(214, 492, 80, 22, 0x6E6A63, a); g0.pose().popPose();
    }

    // ------------------------------------------------------------------ A4 les tickets du récepteur radio (planche v2 validée)
    private void contratsDA(GuiGraphics g, long t, float a) {
        R(0, 0, 960, 540, 0x26292C, a);
        R(70, 30, 820, 86, 0x000000, 0.35f * a);
        R(70, 22, 820, 86, 0x3A3F3A, a);
        R(70, 100, 820, 8, 0x2A2E2A, a);
        R(70, 22, 820, 2, 0x4E544E, a);
        R(92, 40, 64, 50, 0x2A2E2A, a);
        for (int i = 0; i < 8; i++) for (int j = 0; j < 6; j++) D(96 + i * 8, 45 + j * 8, 2, 0x141614, a, false);
        T(DA.PLEX_GRAS, "CONTRATS DU JOUR", 174, 44, 17, 0xE1E6DC, a, 0);
        T(DA.PLEX, "Récepteur de Longoni · nouveaux contrats dans " + duree(d.get("minuit").getAsLong()), 174, 68, 14, 0xAEB5A9, a, 0);
        float led = 0.6f + 0.4f * (float) Math.sin(t / 300.0);
        D(774, 63, 6, 0x7CD36B, a * led, false);
        T(DA.PLEX, "IMPRESSION", 788, 57, 13, 0xAEB5A9, a, 0);
        R(110, 100, 740, 10, 0x0E0F0E, a);
        JsonArray l = d.getAsJsonArray("liste");
        double ppx = d.get("x").getAsDouble(), ppz = d.get("z").getAsDouble();
        int faits = 0;
        float w = (700 - 52) / 3f;
        for (int i = 0; i < Math.min(3, l.size()); i++) {
            JsonArray c = l.get(i).getAsJsonArray();
            int fait = c.get(1).getAsInt(), tot = c.get(2).getAsInt();
            boolean fini = fait >= tot;
            if (fini) faits++;
            // le ticket sort de la fente
            float sortie = Dessin.lisse((t - ouverture - 150 - i * 180) / 500f);
            float x = 130 + i * (w + 26), h = 236 * sortie, y = 104;
            float aa = a;
            if (h < 4) continue;
            R(x + 3, y + 8, w, h - 8, 0x000000, 0.3f * aa);
            R(x, y, w, h - 8, 0xF6F4EE, aa);
            for (float k = 0; k < w; k += 16) for (int r = 0; r < 8; r++) R(x + k + r, y + h - 8 + r, 16 - 2 * r, 1, 0xF6F4EE, aa);
            if (sortie < 0.99f) continue;
            String type = c.get(3).getAsString();
            String verbe = switch (type) { case "tuer" -> "TUER"; case "lieu" -> "ALLER"; case "fabriquer" -> "FABRIQUER"; case "zamani" -> "TRAQUER"; default -> type.toUpperCase(); };
            T(DA.PLEX, "N° " + (i + 1), x + 16, y + 18, 13, 0x5E5E5E, aa, 0);
            T(DA.PLEX, verbe, x + w - 16, y + 18, 13, 0x5E5E5E, aa, 1f);
            pictoContrat(type, c.get(4).getAsString(), x + 16, y + 44, aa);
            float yy = y + 44;
            float hh = bloc(DA.PLEX_GRAS, c.get(0).getAsString(), x + 60, yy, w - 76, 16, 1.3f, 0x1F1F1F, aa, 3, 0);
            yy += Math.max(36, hh) + 10;
            if (!c.get(5).isJsonNull() && !fini) {
                JsonArray pos = c.get(5).getAsJsonArray();
                double dx = pos.get(0).getAsDouble() - ppx, dz = pos.get(1).getAsDouble() - ppz;
                long dist = Math.round(Math.sqrt(dx * dx + dz * dz));
                String fl = fleche(dx, dz);
                String ou = dist < 80 ? "tu y es presque" : fl + " " + (dist >= 1000 ? String.format("%.1f km", dist / 1000.0).replace('.', ',') : dist + " m") + " au " + direction(dx, dz);
                T(DA.PLEX_GRAS, ou, x + 16, yy, 15, 0x1F1F1F, aa, 0);
                yy += 26;
            } else {
                float k = tot == 0 ? 0 : Math.min(1f, (float) fait / tot) * Dessin.lisse((t - ouverture - 700 - i * 120) / 600f);
                float bw = w - 32;
                for (float q = 0; q < bw; q += 5) R(x + 16 + q, yy, 3, 14, 0xC9C6BE, aa);
                R(x + 16, yy, bw * k, 14, 0x1F1F1F, aa);
                yy += 24;
            }
            T(DA.PLEX_GRAS, fait + " / " + tot, x + 16, yy, 16, 0x1F1F1F, aa, 0);
            float py = y + 236 - 8 - 44;
            for (float q = 0; q < w - 32; q += 7) R(x + 16 + q, py, 4, 2, 0x8E8E8E, aa);
            T(DA.PLEX, fini ? "PAYÉ" : "PAIE", x + 16, py + 14, 13, 0x1F1F1F, aa, 0);
            int rec = d.get("recompense").getAsInt();
            T(DA.PLEX_GRAS, rec + (rec > 1 ? " BONS" : " BON"), x + w - 16, py + 10, 20, 0x1F1F1F, aa, 1f);
            if (fini) {
                float tp = Dessin.lisse((t - ouverture - 900 - i * 120) / 250f);
                g0.pose().pushPose();
                DA.pivote(g0, x + w - 60, y + 150, -14);
                float sw = W(DA.TAMPON, "FAIT", 32) + 28;
                C(x + w - 60 - sw / 2f, y + 130, sw, 42, 4, 0x5B338C, 0.85f * tp * aa);
                T(DA.TAMPON, "FAIT", x + w - 60, y + 136, 32, 0x5B338C, 0.88f * tp * aa, 0.5f);
                g0.pose().popPose();
            }
        }
        // le bonus, une bande à part
        R(130, 474, 700, 40, 0xF6F4EE, a);
        int bonus = d.get("bonus").getAsInt();
        T(DA.PLEX_GRAS, "BONUS · LES TROIS FAITS : +" + bonus + " BONS", 146, 487, 15, 0x1F1F1F, a, 0);
        for (int i = 0; i < 3; i++) {
            float cx = 700 + i * 28;
            if (i < faits) D(cx, 494, 10, 0x26292C, a, false);
            else { D(cx, 494, 10, 0x1F1F1F, a, false); D(cx, 494, 8, 0xF6F4EE, a, false); }
        }
        T(DA.PLEX, faits + " / 3", 814, 487, 15, 0x1F1F1F, a, 1f);
    }

    private static String fleche(double dx, double dz) {
        String[] f = {"↑", "↗", "→", "↘", "↓", "↙", "←", "↖"};
        double ang = Math.toDegrees(Math.atan2(dx, -dz));
        return f[Math.floorMod(Math.round(ang / 45.0), 8)];
    }

    /** Pictogramme au trait du ticket : viseur (tuer), repère (aller), marteau (fabriquer), sinon l'objet. */
    private void pictoContrat(String type, String objet, float x, float y, float a) {
        int k = 0x1F1F1F, p = 0xF6F4EE;
        switch (type) {
            case "tuer" -> { D(x + 17, y + 17, 13, k, a, false); D(x + 17, y + 17, 10.5f, p, a, false); R(x + 16, y, 2.5f, 10, k, a); R(x + 16, y + 24, 2.5f, 10, k, a); R(x, y + 16, 10, 2.5f, k, a); R(x + 24, y + 16, 10, 2.5f, k, a); }
            case "lieu" -> { D(x + 17, y + 13, 11, k, a, false); D(x + 17, y + 13, 8.5f, p, a, false); D(x + 17, y + 13, 4, k, a, false); for (int r = 0; r < 10; r++) R(x + 17 - (9 - r) * 0.9f, y + 21 + r, (9 - r) * 1.8f, 1, k, a); }
            case "fabriquer" -> { g0.pose().pushPose(); DA.pivote(g0, x + 17, y + 17, 45); R(x + 15.5f, y + 8, 3, 24, k, a); R(x + 9, y + 3, 16, 8, k, a); g0.pose().popPose(); }
            default -> objetP(objet(objet), x + 1, y + 1, 32, a);
        }
    }


    // ------------------------------------------------------------------ A7 les avant-postes sur la vraie carte (planche v2 validée)
    static final ResourceLocation CARTE_MILITAIRE = AtheriaHud.rl("textures/gui/carte_militaire.png");

    private float carteX(double x) { return 26 + (float) ((x + 6144) / 12288.0) * 488; }
    private float carteZ(double z) { return 26 + (float) ((z + 6144) / 12288.0) * 488; }

    private void avantPostesDA(GuiGraphics g, long t, float a) {
        R(0, 0, 960, 540, 0x3E4430, a);
        R(18, 18, 504, 504, 0x2C3022, a);
        R(18, 28, 504, 504, 0x000000, 0.3f * a);
        R(18, 18, 504, 504, 0x2C3022, a);
        com.mojang.blaze3d.systems.RenderSystem.enableBlend();
        g0.setColor(1f, 1f, 1f, a);
        g0.blit(CARTE_MILITAIRE, 26, 26, 488, 488, 0f, 0f, 512, 512, 512, 512);
        g0.setColor(1f, 1f, 1f, 1f);
        JsonArray l = d.getAsJsonArray("lieux");
        double jx = d.get("x").getAsDouble(), jz = d.get("z").getAsDouble();
        java.util.List<float[]> occupe = new java.util.ArrayList<>();
        // marqueurs : rectangle bleu (à vous), losange rouge (à d'autres), carré pointillé (libre)
        for (int i = 0; i < l.size(); i++) {
            JsonArray e = l.get(i).getAsJsonArray();
            float aa = a * Dessin.lisse((t - ouverture - 200 - i * 90) / 260f);
            float x = carteX(e.get(1).getAsDouble()), y = carteZ(e.get(2).getAsDouble());
            String etat = e.get(3).getAsString();
            int prise = e.get(6).getAsInt();
            if (etat.equals("toi")) { R(x - 14, y - 10, 28, 20, 0x0E1F44, aa); R(x - 11.5f, y - 7.5f, 23, 15, 0x2F6BD8, aa); }
            else if (etat.equals("autre")) {
                g0.pose().pushPose(); DA.pivote(g0, x, y, 45); R(x - 10, y - 10, 20, 20, 0x3E0E08, aa); R(x - 7.5f, y - 7.5f, 15, 15, 0xD8402F, aa); g0.pose().popPose();
            } else {
                R(x - 14, y - 10, 28, 20, 0xF4F1E2, aa);
                for (float k = 0; k < 28; k += 8) { R(x - 14 + k, y - 10, 5, 2.5f, 0x1E1E1A, aa); R(x - 14 + k, y + 7.5f, 5, 2.5f, 0x1E1E1A, aa); }
                R(x - 14, y - 10, 2.5f, 20, 0x1E1E1A, aa); R(x + 11.5f, y - 10, 2.5f, 20, 0x1E1E1A, aa);
            }
            if (prise > 0) {
                for (int k = 0; k < 24; k++) {
                    double an = k * Math.PI * 2 / 24;
                    if (k % 2 == 0) R(x + (float) Math.cos(an) * 26 - 1.5f, y + (float) Math.sin(an) * 26 - 1.5f, 3, 3, 0x2F6BD8, aa);
                }
                DA.cerne(g0, DA.GRAS_CRAYON, "on la prend : " + prise + " %", x + 30, y + 14, 0x9FC0FF, 0x0E1F44, aa, px(22), 0, 1.2f);
            }
            String nom = e.get(0).getAsString().replace("la station Total de la RN1", "RN1").toUpperCase();
            float nw = W(DA.MILITAIRE, nom, 13) + 12;
            float nx = x + 17, ny = y - 8;
            if (nx + nw > 512) nx = x - 17 - nw;
            R(nx, ny, nw, 18, 0xF4F1E2, aa);
            T(DA.MILITAIRE, nom, nx + 6, ny + 3, 13, 0x1E1E1A, aa, 0);
            occupe.add(new float[]{x - 15, y - 15, x + 15, y + 15});
            occupe.add(new float[]{nx, ny, nx + nw, ny + 18});
            if (prise > 0) occupe.add(new float[]{x + 30, y + 14, x + 30 + W(DA.GRAS_CRAYON, "on la prend : 100 %", 22), y + 36});
        }
        float px0 = carteX(jx), pz0 = carteZ(jz);
        D(px0, pz0, 7, 0x1E1E1A, a, false);
        D(px0, pz0, 5, 0xF4C430, a, false);
        // « toi » : le premier côté du point qui ne touche ni un marqueur ni une étiquette d'avant-poste
        float tw = W(DA.GRAS_CRAYON, "toi", 22) + 2;
        // {bord droit du texte, haut du texte} ; le texte occupe à peu près [haut - 2, haut + 17]
        float[][] cotes = {{px0 - 10, pz0 - 4}, {px0 + 10 + tw, pz0 - 9}, {px0 + tw / 2f, pz0 - 28}, {px0 + tw / 2f, pz0 + 9}};
        float[] choix = cotes[0];
        for (float[] c : cotes) {
            float x0 = c[0] - tw, y0 = c[1] - 2, x1 = c[0], y1 = c[1] + 17;
            boolean libre = x0 > 26 && x1 < 512;
            for (float[] o : occupe) if (x0 < o[2] && x1 > o[0] && y0 < o[3] && y1 > o[1]) libre = false;
            if (libre) { choix = c; break; }
        }
        DA.cerne(g0, DA.GRAS_CRAYON, "toi", choix[0], choix[1], 0xF4C430, 0x1E1E1A, a, px(22), 1f, 1.2f);

        // la planchette à droite
        R(548, 34, 386, 488, 0x000000, 0.3f * a);
        R(548, 26, 386, 488, 0xD9D2B4, a);
        R(686, 16, 110, 22, 0x6F6A55, a);
        T(DA.MILITAIRE, "Avant-postes", 568, 46, 26, 0x1E1E1A, a, 0);
        T(DA.NARROW_GRAS, d.get("alliance").getAsString(), 914, 54, 15, 0x1E1E1A, a, 1f);
        float ly = 86;
        R(568, ly + 2, 16, 11, 0x0E1F44, a); R(570, ly + 4, 12, 7, 0x2F6BD8, a); T(DA.NARROW_GRAS, "à vous", 589, ly, 14, 0x1E1E1A, a, 0);
        g0.pose().pushPose(); DA.pivote(g0, 646, ly + 7.5f, 45); R(640.5f, ly + 2, 11, 11, 0x3E0E08, a); R(642.5f, ly + 4, 7, 7, 0xD8402F, a); g0.pose().popPose();
        T(DA.NARROW_GRAS, "à d'autres", 656, ly, 14, 0x1E1E1A, a, 0);
        R(730, ly + 2, 16, 11, 0x1E1E1A, a); R(732, ly + 4, 12, 7, 0xF4F1E2, a); T(DA.NARROW_GRAS, "libre", 751, ly, 14, 0x1E1E1A, a, 0);
        float y = 112;
        for (int i = 0; i < l.size() && y < 470; i++) {
            JsonArray e = l.get(i).getAsJsonArray();
            float aa = cascade(t, i, a);
            String etat = e.get(3).getAsString();
            R(568, y, 346, i == 0 ? 2 : 1, i == 0 ? 0x1E1E1A : 0x8A846C, aa);
            String nom = e.get(0).getAsString().replace("la station Total de la RN1", "Station Total RN1");
            nom = nom.substring(0, 1).toUpperCase() + nom.substring(1);
            double dx = e.get(1).getAsDouble() - jx, dz = e.get(2).getAsDouble() - jz;
            long dist = Math.round(Math.sqrt(dx * dx + dz * dz));
            String ou = dist >= 1000 ? String.format("%.1f km", dist / 1000.0).replace('.', ',') : dist + " m";
            T(DA.MILITAIRE, nom, 568, y + 10, 18, 0x1E1E1A, aa, 0);
            T(DA.NARROW_GRAS, ou, 914, y + 12, 16, 0x1E1E1A, aa, 1f);
            int prise = e.get(6).getAsInt();
            long depuis = e.get(5).getAsLong();
            if (prise > 0) {
                R(568, y + 40, 250, 8, 0xB5AE92, aa);
                R(568, y + 40, 250 * prise / 100f, 8, 0x2F6BD8, aa);
                T(DA.NARROW_GRAS, "prise " + prise + " %", 828, y + 36, 15, 0x1F4FB0, aa, 0);
            } else {
                String st = etat.equals("toi") ? "À vous · libre dans " + duree(depuis) + " sans visite" : etat.equals("autre") ? e.get(4).getAsString() + " · libre dans " + duree(depuis) + " sans visite" : "Libre · 3 minutes sur place pour le prendre";
                T(DA.NARROW_GRAS, st, 568, y + 34, 15, etat.equals("toi") ? 0x1F4FB0 : etat.equals("autre") ? 0xA82A1E : 0x4A4636, aa, 0);
            }
            y += 61;
        }
        String r = d.get("max").getAsInt() + " avant-postes au plus par alliance.";
        T(DA.NARROW_GRAS, r, 568, 488, 14, 0x4A4636, a, 0);
    }

    // ------------------------------------------------------------------ A5 le mur des plus forts et les avis de recherche (planche v2 validée)
    private void honneurDA(GuiGraphics g, long t, float a) {
        R(0, 0, 960, 540, 0x77746C, a);
        for (int i = 0; i < 260; i++) { float px = (i * 97 % 1000) * 0.96f, py = (i * 61 % 997) * 0.54f; R(px, py, 2, 2, 0x5A574F, 0.5f * a); }
        R(638, 0, 2, 540, 0x5A574F, 0.6f * a);
        T(DA.BOMBE, "Les plus forts de la semaine", 28, 18, 40, 0xF4F1E8, a, 0);
        String raz = "On efface tout lundi · dans " + duree(d.get("lundi").getAsLong());
        R(30, 66, W(DA.NARROW_GRAS, raz, 16) + 20, 24, 0x1B1A18, a);
        T(DA.NARROW_GRAS, raz, 40, 70, 16, 0xF4F1E8, a, 0);
        JsonArray c = d.getAsJsonArray("categories");
        String moi = d.get("moi").getAsString();
        int[] fonds = {0xE9B949, 0xF4F1E8, 0xB8392B, 0x2F6E73, 0x6F7A3A, 0xC47A2C};
        boolean[] clairs = {false, false, true, true, true, false};
        int cols = c.size() > 4 ? 3 : 2;
        float gap = 14, w = (596 - gap * (cols - 1)) / cols, h = cols == 3 ? 150 : 140;
        String toi = null;
        for (int i = 0; i < c.size(); i++) {
            JsonArray k = c.get(i).getAsJsonArray();
            float aa = cascade(t, i, a);
            float x = 28 + (i % cols) * (w + gap), y = 106 + (i / cols) * (h + gap);
            int fond = fonds[i % fonds.length], encre = clairs[i % fonds.length] ? 0xFFF6EE : 0x1B1A18;
            R(x, y, w, h, fond, aa);
            bloc(DA.POCHOIR, k.get(1).getAsString().toUpperCase(), x + 14, y + 12, w - 28, 20, 1.0f, encre, aa, 2, 0);
            JsonArray top = k.get(3).getAsJsonArray();
            String unite = k.get(2).getAsString();
            float ry = y + 56;
            if (top.isEmpty()) {
                for (float q = 0; q < 40; q += 8) { R(x + 14 + q, ry, 5, 3, encre, 0.7f * aa); R(x + 14 + q, ry + 37, 5, 3, encre, 0.7f * aa); R(x + 14, ry + q, 3, 5, encre, 0.7f * aa); R(x + 51, ry + q, 3, 5, encre, 0.7f * aa); }
                T(DA.POCHOIR, "PLACE LIBRE", x + 64, ry + 6, 28, encre, aa, 0);
                T(DA.NARROW_GRAS, "La place est encore à prendre", x + 14, y + h - 26, 15, encre, aa, 0);
            } else {
                JsonArray r0 = top.get(0).getAsJsonArray();
                String n0 = r0.get(0).getAsString();
                R(x + 14, ry, 40, 40, 0x000000, 0.25f * aa);
                DA.tete(g0, null, n0, x + 14, ry, 40, aa);
                float nmax = w - 14 - 64;
                String titre = "1 · " + n0.toUpperCase();
                float css = W(DA.POCHOIR, titre, 30) > nmax ? 30 * nmax / W(DA.POCHOIR, titre, 30) : 30;
                T(DA.POCHOIR, titre, x + 64, ry, css, encre, aa, 0);
                bloc(DA.NARROW_GRAS, r0.get(1).getAsInt() + " " + unite, x + 64, ry + 28, nmax, 15, 1.2f, encre, aa, 1, 0);
                StringBuilder suite = new StringBuilder();
                for (int j = 1; j < Math.min(3, top.size()); j++) {
                    JsonArray r = top.get(j).getAsJsonArray();
                    if (suite.length() > 0) suite.append("   ");
                    suite.append(j + 1).append(" · ").append(r.get(0).getAsString()).append(" · ").append(r.get(1).getAsInt());
                }
                String bas = suite.length() == 0 ? "Personne d'autre cette semaine" : suite.toString();
                bloc(DA.NARROW_GRAS, bas, x + 14, y + h - 26, w - 28, 15, 1.2f, encre, aa, 1, 0);
            }
            int rang = k.get(4).getAsInt();
            if (rang >= 3 && toi == null) toi = "Toi : " + (rang + 1) + "e en " + k.get(1).getAsString() + " avec " + k.get(5).getAsInt() + " " + unite;
        }
        // têtes mises à prix
        T(DA.BOMBE, "Têtes mises à prix", 652, 20, 30, 0xF4F1E8, a, 0);
        String primes = d.has("primes") ? d.get("primes").getAsString() : "";
        java.util.regex.Matcher mt = java.util.regex.Pattern.compile("([A-Za-z0-9_]{2,16}) \\((\\d+) bons?\\)").matcher(primes);
        int n = 0;
        while (mt.find() && n < 2) {
            avis(mt.group(1), Integer.parseInt(mt.group(2)), 652 + n * 150, 66, n == 0 ? -2 : 2.5f, cascade(t, 3 + n, a));
            n++;
        }
        if (n == 0) bloc(DA.NARROW_GRAS, "Personne n'est mis à prix cette semaine.", 652, 120, 280, 16, 1.3f, 0xF4F1E8, a, 2, 0);
        String pied = "Chaque premier est mis à prix la semaine suivante. Celui qui l'abat touche la prime.";
        R(652, 384, 290, 52, 0x1B1A18, 0.8f * a);
        bloc(DA.NARROW_GRAS, pied, 664, 392, 266, 15, 1.4f, 0xF4F1E8, a, 2, 0);
        String bas = (toi != null ? toi + " · " : "") + "le podium gagne des bons CAF et de l'équipement";
        float bw = Math.min(600, W(DA.NARROW_GRAS, bas, 16)) + 24;
        R(28, 490, bw, 28, 0x1B1A18, 0.8f * a);
        bloc(DA.NARROW_GRAS, bas, 40, 496, 600, 16, 1.2f, 0xF4F1E8, a, 1, 0);
    }

    /** Avis de recherche façon Wanted : la tête du joueur, puis sa prime juste en dessous. */
    private void avis(String nom, int prime, float x, float y, float deg, float a) {
        g0.pose().pushPose();
        DA.pivote(g0, x + 68, y + 120, deg);
        R(x + 3, y + 6, 136, 240, 0x000000, 0.35f * a);
        R(x, y, 136, 240, 0xE8D8B0, a);
        T(DA.RYE, "RECHERCHÉ", x + 68, y + 10, Math.min(22, 22 * 124 / W(DA.RYE, "RECHERCHÉ", 22)), 0x2B1E12, a, 0.5f);
        R(x + 12, y + 38, 112, 112, 0xCDB98D, a);
        C(x + 12, y + 38, 112, 112, 2, 0x2B1E12, a);
        DA.tete(g0, null, nom, x + 18, y + 44, 100, a);
        T(DA.NARROW_GRAS, "MORT  OU  VIF", x + 68, y + 158, 12, 0x2B1E12, a, 0.5f);
        String nm = nom.toUpperCase();
        float css = Math.min(19, 19 * 118 / Math.max(1, W(DA.PLAYFAIR, nm, 19)));
        T(DA.PLAYFAIR, nm, x + 68, y + 176, css, 0x2B1E12, a, 0.5f);
        T(DA.PLAYFAIR, prime + " bons", x + 68, y + 200, 30, 0x8A1E14, a, 0.5f);
        g0.pose().popPose();
    }


    // ------------------------------------------------------------------ A6 le péage des Coupeurs : planche et mèche (planche validée)
    private void peageDA(GuiGraphics g, long t, float a) {
        R(0, 0, 960, 540, 0x1D211C, a);
        for (int k = 0; k < 40; k++) { float m = k / 40f; C(k * 6, k * 3.4f, 960 - k * 12, 540 - k * 6.8f, 6, 0x500A05, 0.5f * (1 - m) * (1 - m) * a); }
        int prix = d.get("prix").getAsInt(), solde = d.get("solde").getAsInt();
        float delai = d.get("delai").getAsFloat();
        float reste = Math.max(0f, 1f - (t - ouverture) / (delai * 1000f));
        // la planche clouée
        R(156, 56, 660, 300, 0x000000, 0.4f * a);
        R(150, 46, 660, 300, 0x6E4A32, a);
        for (float k = 150; k < 810; k += 30) { R(k, 46, 6, 300, 0xFFFFFF, 0.08f * a); R(k + 6, 46, 6, 300, 0x000000, 0.18f * a); }
        D(170, 66, 6, 0x2E2E2C, a, false); D(790, 66, 6, 0x2E2E2C, a, false);
        T(DA.PEINTURE, "Frais de route", 480, 78, 62, 0xD8402F, a, 0.5f);
        String voix = "Une voix, quelque part dans les fourrés : « " + prix + " bons CAF et tu passes, chef. Sinon on se sert. »";
        List<String> vl = DA.lignes(DA.ARCHIVO, voix, 488, px(19));
        float vh = vl.size() * 19 * 1.45f + 20;
        R(220, 170, 520, vh, 0x140E0A, 0.55f * a);
        for (int i = 0; i < vl.size(); i++) T(DA.ARCHIVO, vl.get(i), 480, 180 + i * 19 * 1.45f, 19, 0xF4EBDD, a, 0.5f);
        // la mèche qui brûle de droite à gauche
        float my0 = 170 + vh + 34, x0 = 320, x1 = 636, feu = x0 + (x1 - x0) * reste;
        for (float x = x0; x < x1; x += 2) {
            float yy = my0 + (float) Math.sin((x - x0) / 26.0) * 6;
            R(x, yy - 2.5f, 2.5f, 5, x < feu ? 0xC9B48A : 0x2A2420, a);
        }
        float fy = my0 + (float) Math.sin((feu - x0) / 26.0) * 6, fl = 0.7f + 0.3f * (float) Math.sin(t / 60.0);
        D(feu, fy, 8 * fl, 0xFF8A1E, 0.6f * a, false);
        D(feu, fy, 5, 0xFFD04A, a, false);
        T(DA.BOWLBY, Math.round(Math.ceil(delai * reste)) + " s", x1 + 14, my0 - 9, 18, reste < 0.3f ? 0xFF8A6A : 0xF4EBDD, a, 0);
        // les deux planches-boutons
        boolean assez = solde >= prix;
        planche(196, 380, -2, "PAYER " + prix, 0x9C7A52, assez ? 0x2B1E12 : 0x5E4A36, a, () -> commande("peage payer"));
        planche(504, 380, 2.5f, "REFUSER", 0x8C6A46, 0xD8402F, a, () -> commande("peage refuser"));
        String aide = assez ? "Payer : ils te laissent tranquille " + d.get("pause").getAsInt() / 60 + " h. Tu as " + solde + " bons." : "Tu n'as que " + solde + " bons. Ils ne prennent pas de paiement partiel.";
        T(DA.ARCHIVO, aide, 480, 502, 15, 0xCFC6B6, a, 0.5f);
        if (reste <= 0 && fermeture < 0) onClose();
    }

    private void planche(float x, float y, float deg, String txt, int bois, int encre, float a, Runnable r) {
        boolean s = sur(x, y, 260, 76);
        g0.pose().pushPose();
        DA.pivote(g0, x + 130, y + 38, deg + (s ? -0.8f : 0));
        R(x, y + 8, 260, 76, 0x000000, 0.4f * a);
        R(x, y, 260, 76, s ? (bois & 0xFEFEFE) + 0x101010 : bois, a);
        for (float k = y + 2; k < y + 76; k += 9) R(x, k, 260, 2, 0x000000, 0.12f * a);
        T(DA.BOWLBY, txt, x + 130, y + 24, 28, encre, a, 0.5f);
        g0.pose().popPose();
        zone(x, y, 260, 76, r);
    }

    // ------------------------------------------------------------------ C4 « Mayotte Dernière », la une du journal (planche validée)
    private void absenceDA(GuiGraphics g, long t, float a) {
        R(0, 0, 960, 540, 0x24282A, a);
        float X = 110, Y = 14, Wd = 740, H = 512;
        R(X + 4, Y + 10, Wd, H, 0x000000, 0.45f * a);
        R(X, Y, Wd, H, 0xF1EEE6, a);
        float x = X + 24, w = Wd - 48, y = Y + 16;
        // titre et oreilles
        C(x, y + 4, 130, 46, 1, 0x121212, a);
        bloc(DA.CASLON, "« Toutes les nouvelles qui ont survécu. »", x + 6, y + 10, 118, 11, 1.3f, 0x121212, a, 3, 0);
        C(x + w - 130, y + 4, 130, 46, 1, 0x121212, a);
        bloc(DA.CASLON, "Imprimé à Longoni sur ce qui reste de papier.", x + w - 124, y + 10, 118, 11, 1.3f, 0x121212, a, 3, 0);
        T(DA.GOTHIQUE, "Mayotte Dernière", x + w / 2f, y + 2, 50, 0x121212, a, 0.5f);
        y += 62;
        R(x, y, w, 1, 0x121212, a);
        T(DA.MANCHETTE_FINE, "PENDANT TON ABSENCE", x, y + 5, 12, 0x121212, a, 0);
        T(DA.MANCHETTE_FINE, duree(d.get("duree").getAsLong()).toUpperCase(), x + w / 2f, y + 5, 12, 0x121212, a, 0.5f);
        T(DA.MANCHETTE_FINE, "GRATUIT", x + w, y + 5, 12, 0x121212, a, 1f);
        R(x, y + 21, w, 1, 0x121212, a); R(x, y + 24, w, 1, 0x121212, a);
        y += 34;
        JsonArray l = d.getAsJsonArray("lignes");
        List<JsonArray> lignes = new ArrayList<>();
        for (JsonElement e : l) lignes.add(e.getAsJsonArray());
        // la manchette : la prise d'un avant-poste si elle existe, sinon la première nouvelle
        JsonArray une = null;
        for (JsonArray r : lignes) if (r.size() > 2 && r.get(2).getAsString().equals("bleu")) { une = r; break; }
        if (une == null && !lignes.isEmpty()) une = lignes.get(0);
        // l'avis de recherche
        String recherche = null; int prime = 0;
        java.util.regex.Pattern pr = java.util.regex.Pattern.compile("([A-Za-z0-9_]{2,16}) est recherché : (\\d+) bons");
        for (JsonArray r : lignes) {
            java.util.regex.Matcher mt = pr.matcher(r.get(1).getAsString());
            if (mt.find()) { recherche = mt.group(1); prime = Integer.parseInt(mt.group(2)); lignes.remove(r); break; }
        }
        if (une != null) {
            String titre = une.get(1).getAsString().replaceAll("\\.$", "");
            float css = 34;
            while (css > 22 && DA.lignes(DA.MANCHETTE, titre, w, px(css)).size() > 2) css -= 2;
            y += bloc(DA.MANCHETTE, titre, x + w / 2f, y, w, css, 1.05f, 0x121212, a, 2, 0.5f) + 8;
            lignes.remove(une);
        }
        float colH = Y + H - 52 - y;
        float c1 = (w - 150) * 0.55f, c2 = (w - 150) - c1;
        // colonne 1 : la photo tramée
        R(x, y, c1 - 14, 120, 0x9A9790, a);
        for (float i = 0; i < c1 - 14; i += 4) for (float j = 0; j < 120; j += 4) R(x + i + 1, y + j + 1, 1.5f, 1.5f, 0x000000, 0.3f * a);
        R(x + 30, y + 60, 70, 60, 0x282828, 0.55f * a); R(x + 120, y + 36, 110, 84, 0x282828, 0.45f * a);
        float yy = y + 128;
        R(x + c1 - 1, y, 1, colH, 0x121212, a);
        R(x + c1 + c2 - 1, y, 1, colH, 0x121212, a);
        // brèves, réparties sur les deux colonnes
        float[] colX = {x, x + c1 + 14};
        float[] colW = {c1 - 28, c2 - 28};
        float[] colY = {yy, y};
        for (JsonArray r : lignes) {
            String txt = r.get(1).getAsString();
            int col = colY[1] <= colY[0] ? 1 : 0;
            List<String> ln = DA.lignes(DA.CASLON, txt, colW[col], px(13));
            float hh = ln.size() * 13 * 1.42f;
            if (colY[col] + hh > y + colH - 4) {
                col = 1 - col;
                ln = DA.lignes(DA.CASLON, txt, colW[col], px(13));
                hh = ln.size() * 13 * 1.42f;
                if (colY[col] + hh > y + colH - 4) continue;
            }
            if (colY[col] > (col == 0 ? yy : y)) { R(colX[col], colY[col] - 6, colW[col], 1, 0x121212, 0.5f * a); }
            for (int i = 0; i < ln.size(); i++) T(DA.CASLON, ln.get(i), colX[col], colY[col] + i * 13 * 1.42f, 13, 0x121212, a, 0);
            colY[col] += hh + 12;
        }
        // l'avis de recherche, seul en couleur
        if (recherche != null) {
            float ax = x + c1 + c2 + 12, aw = 150 - 12;
            R(ax, y, aw, 230, 0xE5D3A8, a);
            C(ax, y, aw, 230, 2, 0x2B1E12, a);
            T(DA.RYE, "RECHERCHÉ", ax + aw / 2f, y + 10, 18, 0x2B1E12, a, 0.5f);
            R(ax + (aw - 96) / 2f, y + 34, 96, 96, 0xCDB98D, a);
            C(ax + (aw - 96) / 2f, y + 34, 96, 96, 2, 0x2B1E12, a);
            DA.tete(g0, null, recherche, ax + (aw - 86) / 2f, y + 39, 86, a);
            T(DA.NARROW_GRAS, "MORT  OU  VIF", ax + aw / 2f, y + 138, 10, 0x2B1E12, a, 0.5f);
            String nm = recherche.toUpperCase();
            float css = Math.min(16, 16 * (aw - 16) / Math.max(1, W(DA.PLAYFAIR, nm, 16)));
            T(DA.PLAYFAIR, nm, ax + aw / 2f, y + 154, css, 0x2B1E12, a, 0.5f);
            T(DA.PLAYFAIR, prime + " bons", ax + aw / 2f, y + 176, 26, 0x8A1E14, a, 0.5f);
        }
        // tourner la page
        float by0 = Y + H - 44;
        R(x, by0 - 6, w, 1, 0x121212, a);
        String b = "TOURNER LA PAGE";
        float bw = W(DA.MANCHETTE, b, 15) + 48;
        boolean s = sur(X + Wd / 2f - bw / 2f, by0, bw, 30);
        if (s) R(X + Wd / 2f - bw / 2f, by0, bw, 30, 0x121212, a);
        C(X + Wd / 2f - bw / 2f, by0, bw, 30, 2, 0x121212, a);
        T(DA.MANCHETTE, b, X + Wd / 2f, by0 + 8, 15, s ? 0xF1EEE6 : 0x121212, a, 0.5f);
        zone(X + Wd / 2f - bw / 2f, by0, bw, 30, this::onClose);
    }

    // ------------------------------------------------------------------ boutique d'Eniy
    private void boutique(GuiGraphics g, long t, float a) {
        float[] p = panneau(g, 430, 248, a);
        int solde = d.get("solde").getAsInt();
        entete(g, p, objet("atheria:bon_caf"), "BOUTIQUE D'ENIY", AMBRE, null, a);
        // solde : icône du bon et nombre
        String s = solde + (solde > 1 ? " bons CAF" : " bon CAF");
        float sw = Dessin.largeur(TITRE, s) * 0.8f;
        ecrit(g, TITRE, s, p[0] + p[2] - sw, p[1] + 3, solde > 0 ? OR : SOMBRE, a, 0.8f, false);

        // onglets
        float y = p[1] + 24;
        onglet(g, p[0], y, "ACHETER", "acheter", a);
        onglet(g, p[0] + 74, y, "VENDRE", "vendre", a);
        if (d.has("marche") && d.get("marche").getAsBoolean())
            ecrit(g, TEXTE, "Semaine du marché : la revente paie 50 % de plus", p[0] + 152, y + 2, OR, a, 1f, false);

        float haut = y + 20, bas = p[1] + p[3] - 22;
        if (onglet.equals("vendre")) vendre(g, t, a, p, haut, bas);
        else acheter(g, t, a, p, haut, bas, solde);

        // la réponse d'Eniy, en bas
        String m = d.has("message") ? d.get("message").getAsString() : "";
        if (!m.isEmpty()) {
            float am = a * Dessin.lisse((t - recu) / 200f);
            boolean ok = d.has("ok") && d.get("ok").getAsBoolean();
            g.fill(Math.round(p[0]), Math.round(bas + 4), Math.round(p[0] + 2), Math.round(bas + 15), Dessin.argb(ok ? VERT : ROUGE, am));
            ecrit(g, TEXTE, m, p[0] + 7, bas + 6, ok ? CLAIR : ROUGE, am, 1f, false);
        } else {
            String aide = onglet.equals("vendre") ? "Eniy prend tout ce qu'il rachète, par lots entiers." : "Arrivage et prix neufs chaque lundi ; plus un article part, plus il coûte. Clique pour acheter.";
            ecrit(g, TEXTE, aide, p[0], bas + 6, SOMBRE, a, 1f, false);
        }
    }

    /** Onglet : celui qui est ouvert est plein et souligné, l'autre attend le clic. */
    private void onglet(GuiGraphics g, float x, float y, String texte, String cle, float a) {
        boolean ouvert = onglet.equals(cle);
        if (!ouvert) {
            bouton(g, x, y, 70, 13, texte, AMBRE, true, a, () -> {
                onglet = cle;
                d.addProperty("message", "");
                son(SoundEvents.UI_BUTTON_CLICK.value(), 0.25f, 1.4f);
            });
            return;
        }
        g.fill(Math.round(x), Math.round(y), Math.round(x + 70), Math.round(y + 13), Dessin.argb(AMBRE, 0.22f * a));
        g.fill(Math.round(x), Math.round(y + 12), Math.round(x + 70), Math.round(y + 14), Dessin.argb(AMBRE, a));
        float w = Dessin.largeur(TITRE, texte) * 0.75f;
        ecrit(g, TITRE, texte, x + (70 - w) / 2f, y + 1.6f, CLAIR, a, 0.75f, false);
    }

    private void acheter(GuiGraphics g, long t, float a, float[] p, float haut, float bas, int solde) {
        JsonArray rayons = d.getAsJsonArray("rayons");
        if (rayon == null) rayon = rayons.get(0).getAsJsonArray().get(0).getAsString();
        // rayons, à gauche
        float y = haut;
        for (JsonElement e : rayons) {
            JsonArray r = e.getAsJsonArray();
            String cle = r.get(0).getAsString();
            boolean choisi = cle.equals(rayon);
            boolean s = survol(p[0], y, 92, 15);
            if (choisi) g.fill(Math.round(p[0]), Math.round(y), Math.round(p[0] + 92), Math.round(y + 15), Dessin.argb(AMBRE, 0.16f * a));
            if (choisi) g.fill(Math.round(p[0]), Math.round(y), Math.round(p[0] + 2), Math.round(y + 15), Dessin.argb(AMBRE, a));
            ecrit(g, TEXTE, r.get(1).getAsString(), p[0] + 7, y + 3.5f, choisi ? CLAIR : s ? CLAIR : GRIS, a, 1f, false);
            if (!choisi) zones.add(new Zone(p[0], y, 92, 15, () -> {
                rayon = cle;
                son(SoundEvents.UI_BUTTON_CLICK.value(), 0.25f, 1.4f);
            }));
            y += 17;
        }
        // articles du rayon : cartes sur deux colonnes
        float x0 = p[0] + 102, l = (p[0] + p[2] - x0 - 6) / 2f, h = 34;
        int n = 0;
        for (JsonElement e : d.getAsJsonArray("articles")) {
            JsonArray ar = e.getAsJsonArray();
            if (!ar.get(6).getAsString().equals(rayon)) continue;
            float cx = x0 + (n % 2) * (l + 6), cy = haut + (n / 2) * (h + 5);
            if (cy + h > bas) break;
            carteArticle(g, t, cascade(t, n, a), ar, cx, cy, l, h, solde);
            n++;
        }
    }

    private void carteArticle(GuiGraphics g, long t, float a, JsonArray ar, float x, float y, float l, float h, int solde) {
        String cle = ar.get(0).getAsString(), nom = ar.get(1).getAsString(), id = ar.get(2).getAsString();
        int nombre = ar.get(3).getAsInt(), prix = ar.get(4).getAsInt();
        boolean bloque = ar.get(5).getAsBoolean(), promo = ar.get(7).getAsBoolean();
        // lot de gameplay 2 : stock du serveur, reste pour le joueur cette semaine, exclusif (absents des anciennes versions)
        int stock = ar.size() > 8 ? ar.get(8).getAsInt() : -1, perso = ar.size() > 9 ? ar.get(9).getAsInt() : -1;
        boolean exclusif = ar.size() > 10 && ar.get(10).getAsBoolean();
        boolean epuise = !bloque && (stock == 0 || perso == 0);
        boolean assez = solde >= prix;
        boolean s = !bloque && !epuise && survol(x, y, l, h);
        g.fill(Math.round(x), Math.round(y), Math.round(x + l), Math.round(y + h), Dessin.argb(s ? FOND_S : FOND, K * (s ? 0.75f : 0.38f) * a));
        cadre(g, x, y, l, h, promo ? VERT : exclusif ? OR : AMBRE, (s ? 0.9f : promo || exclusif ? 0.55f : 0.18f) * a);
        // case de l'objet
        g.fill(Math.round(x + 5), Math.round(y + 7), Math.round(x + 25), Math.round(y + 27), Dessin.argb(sombre ? 0x000000 : CLAIR, (sombre ? 0.45f : 0.1f) * a));
        ItemStack it = objet(id);
        if (!bloque) {
            objetEn(g, it, x + 7, y + 9, 1f, a);
            if (nombre > 1 && a > 0.4f) {
                g.pose().pushPose();
                g.pose().translate(0, 0, 200);
                ecrit(g, TEXTE, "x" + nombre, x + 25 - Dessin.largeur(TEXTE, "x" + nombre), y + 20, 0xFFFFFF, a, 1f, false);
                g.pose().popPose();
            }
        } else {
            ecrit(g, TITRE, "?", x + 15, y + 10, SOMBRE, a, 0.9f, true);
        }
        // nom (deux lignes au plus) et prix
        // en haut à droite : le stock qui reste (ou la raison de l'indisponibilité) ; le nom se coupe avant, sans chevauchement
        String info = bloque ? null : stock == 0 ? "arrivage lundi" : perso == 0 ? "lundi prochain" : !assez ? "il en manque " + (prix - solde) : stock > 0 && stock <= 5 ? "plus que " + stock : null;
        float infoL = info == null ? 0 : Dessin.largeur(TEXTE, info) * 0.85f + 6;
        List<FormattedCharSequence> ln = couper(nom, Math.round(l - 36 - infoL));
        lignes(g, ln.subList(0, Math.min(2, ln.size())), x + 30, y + 4, bloque ? SOMBRE : CLAIR, a);
        String pr = bloque ? "Plus tard" : stock == 0 ? "Épuisé" : perso == 0 ? "Ta limite" : prix + " bons";
        ecrit(g, TITRE, pr, x + 30, y + h - 12, bloque || epuise ? SOMBRE : assez ? OR : ROUGE, a, 0.72f, false);
        // étiquette en bas à droite : PROMO, sinon EXCLUSIF (une seule, pour ne rien superposer)
        String etiquette = promo ? "PROMO" : exclusif ? "EXCLUSIF" : null;
        if (etiquette != null && !bloque) {
            float bw = Dessin.largeur(TITRE, etiquette) * 0.6f + 6;
            g.fill(Math.round(x + l - bw - 3), Math.round(y + h - 11), Math.round(x + l - 3), Math.round(y + h - 3), Dessin.argb(promo ? VERT : OR, 0.85f * a));
            ecrit(g, TITRE, etiquette, x + l - bw, y + h - 10.5f, promo ? 0x10240C : 0x2A1C04, a, 0.6f, false);
        }
        if (bloque) {
            if (survol(x, y, l, h)) ecrit(g, TEXTE, "« Reviens quand tu seras plus solide. »", x + 30, y + h - 12, SOMBRE, a, 0.85f, false);
            return;
        }
        if (info != null) {
            int c = epuise ? SOMBRE : !assez ? ROUGE : OR;
            ecrit(g, TEXTE, info, x + l - 5 - Dessin.largeur(TEXTE, info) * 0.85f, y + 4, c, a, 0.85f, false);
        }
        if (epuise) return;
        zones.add(new Zone(x, y, l, h, () -> commande("eniy acheter " + cle)));
    }

    private void vendre(GuiGraphics g, long t, float a, float[] p, float haut, float bas) {
        ecrit(g, TEXTE, "Eniy rachète les restes des infectés. Ce qu'il recherche cette semaine vaut le double.", p[0], haut, GRIS, a, 1f, false);
        float y = haut + 14;
        int total = 0, n = 0;
        boolean marche = d.has("marche") && d.get("marche").getAsBoolean();
        for (JsonElement e : d.getAsJsonArray("rachat")) {
            JsonArray r = e.getAsJsonArray();
            String id = r.get(0).getAsString(), nom = r.get(1).getAsString();
            int prix = r.get(2).getAsInt(), lot = r.get(3).getAsInt(), possede = r.get(4).getAsInt();
            boolean cherche = r.get(5).getAsBoolean();
            int lots = possede / lot, gain = Math.round(lots * prix * (marche ? 1.5f : 1f));
            total += gain;
            float aa = cascade(t, n++, a);
            float l = p[2];
            g.fill(Math.round(p[0]), Math.round(y), Math.round(p[0] + l), Math.round(y + 20), Dessin.argb(cherche ? FOND_S : FOND, K * 0.4f * aa));
            if (cherche) g.fill(Math.round(p[0]), Math.round(y), Math.round(p[0] + 2), Math.round(y + 20), Dessin.argb(OR, aa));
            objetEn(g, objet(id), p[0] + 6, y + 2, 1f, aa);
            String nm = nom.substring(0, 1).toUpperCase() + nom.substring(1);
            ecrit(g, TEXTE, nm, p[0] + 28, y + 6, CLAIR, aa, 1f, false);
            if (cherche) ecrit(g, TITRE, "RECHERCHÉ  x2", p[0] + 28 + Dessin.largeur(TEXTE, nm) + 8, y + 5.5f, OR, aa, 0.62f, false);
            String c = prix + (prix > 1 ? " bons" : " bon") + (lot > 1 ? " les " + lot : " l'unité");
            ecrit(g, TEXTE, c, p[0] + 200, y + 6, GRIS, aa, 1f, false);
            String moi = possede == 0 ? "tu n'en as pas" : "tu en as " + possede + (gain > 0 ? "  →  " + gain + " bons" : "");
            ecrit(g, TEXTE, moi, p[0] + l - 6 - Dessin.largeur(TEXTE, moi), y + 6, gain > 0 ? OR : SOMBRE, aa, 1f, false);
            y += 22;
            if (y + 20 > bas - 20) break;
        }
        String b = total > 0 ? "TOUT VENDRE  :  " + total + " BONS" : "RIEN À VENDRE";
        bouton(g, p[0] + p[2] - 160, bas - 16, 160, 15, b, OR, total > 0, a, () -> commande("eniy vendre"));
    }

    // ------------------------------------------------------------------ contrats radio
    private void contrats(GuiGraphics g, long t, float a) {
        float[] p = panneau(g, 420, 190, a);
        entete(g, p, null, "CONTRATS RADIO DU JOUR", AMBRE, "Nouveaux contrats dans " + duree(d.get("minuit").getAsLong()), a);
        JsonArray l = d.getAsJsonArray("liste");
        int n = Math.max(1, l.size()), faits = 0;
        float gap = 8, w = (p[2] - gap * (n - 1)) / n, h = 120, y = p[1] + 28;
        double px = d.get("x").getAsDouble(), pz = d.get("z").getAsDouble();
        for (int i = 0; i < l.size(); i++) {
            JsonArray c = l.get(i).getAsJsonArray();
            float aa = cascade(t, i, a);
            float x = p[0] + i * (w + gap);
            int fait = c.get(1).getAsInt(), total = c.get(2).getAsInt();
            boolean fini = fait >= total;
            if (fini) faits++;
            int coul = fini ? VERT : AMBRE;
            g.fill(Math.round(x), Math.round(y), Math.round(x + w), Math.round(y + h), Dessin.argb(FOND, K * 0.45f * aa));
            g.fill(Math.round(x), Math.round(y), Math.round(x + w), Math.round(y + 2), Dessin.argb(coul, 0.9f * aa));
            // grosse icône
            objetEn(g, objet(c.get(4).getAsString()), x + w / 2 - 16, y + 10, 2f, aa);
            if (fini) {
                ecrit(g, TITRE, "✔", x + w - 14, y + 6, VERT, aa, 1.1f, false);
            }
            List<FormattedCharSequence> tx = couper(c.get(0).getAsString(), Math.round(w - 14));
            float ty = y + 48;
            for (FormattedCharSequence s : tx) {
                int sw = font.width(s);
                g.drawString(font, s, Math.round(x + (w - sw) / 2f), Math.round(ty), Dessin.argb(fini ? VERT : CLAIR, aa), false);
                ty += 9;
            }
            // lieu : direction et distance
            if (!c.get(5).isJsonNull() && !fini) {
                JsonArray pos = c.get(5).getAsJsonArray();
                double dx = pos.get(0).getAsDouble() - px, dz = pos.get(1).getAsDouble() - pz;
                long dist = Math.round(Math.sqrt(dx * dx + dz * dz));
                String ou = dist < 80 ? "tu y es presque" : "à " + (dist >= 1000 ? String.format("%.1f km", dist / 1000.0).replace('.', ',') : dist + " blocs") + ", " + direction(dx, dz);
                ecrit(g, TEXTE, ou, x + w / 2, ty + 2, BLEU, aa, 0.9f, true);
            }
            // barre de progression
            float by = y + h - 16, bx = x + 10, bw = w - 20;
            g.fill(Math.round(bx), Math.round(by), Math.round(bx + bw), Math.round(by + 4), Dessin.argb(0xFFFFFF, 0.12f * aa));
            float k = total == 0 ? 0 : Math.min(1f, (float) fait / total) * Dessin.lisse((t - ouverture - 300 - i * 80) / 600f);
            g.fill(Math.round(bx), Math.round(by), Math.round(bx + bw * k), Math.round(by + 4), Dessin.argb(coul, 0.95f * aa));
            String cpt = fait + " / " + total;
            ecrit(g, TEXTE, cpt, x + w / 2, by - 11, fini ? VERT : GRIS, aa, 1f, true);
        }
        // récompense
        float fy = y + h + 10;
        String r = d.get("recompense").getAsInt() + " bons par contrat, " + d.get("bonus").getAsInt() + " de plus pour les trois";
        ecrit(g, TEXTE, r, p[0] + 16, fy + 3, GRIS, a, 1f, false);
        objetEn(g, objet("atheria:bon_caf"), p[0] - 2, fy - 1, 1f, a);
        for (int i = 0; i < l.size(); i++) {
            float cx = p[0] + p[2] - (l.size() - i) * 12;
            boolean f = i < faits;
            g.fill(Math.round(cx), Math.round(fy + 3), Math.round(cx + 8), Math.round(fy + 11), Dessin.argb(f ? VERT : 0xFFFFFF, (f ? 0.9f : 0.15f) * a));
        }
        ecrit(g, TEXTE, "Bonus :", p[0] + p[2] - l.size() * 12 - 4 - Dessin.largeur(TEXTE, "Bonus :"), fy + 3, GRIS, a, 1f, false);
    }

    // ------------------------------------------------------------------ avant-postes sur la carte
    private void avantPostes(GuiGraphics g, long t, float a) {
        float[] p = panneau(g, 440, 236, a);
        entete(g, p, null, "AVANT-POSTES DE L'ÎLE", BLEU, d.get("alliance").getAsString(), a);
        float cs = Math.min(p[3] - 26, 210), cx = p[0], cy = p[1] + 24;
        // la carte, sur papier
        Dessin.texture(g, CARTE, cx, cy, cs, cs, 1f, 1f, 1f, a);
        JsonArray l = d.getAsJsonArray("lieux");
        int survole = -1;
        for (int i = 0; i < l.size(); i++) {
            JsonArray e = l.get(i).getAsJsonArray();
            float x = cx + (float) ((e.get(1).getAsDouble() + 6000) / 12000.0) * cs, y = cy + (float) ((e.get(2).getAsDouble() + 6000) / 12000.0) * cs;
            if (survol(x - 6, y - 12, 12, 13)) survole = i;
        }
        // le joueur : un point blanc qui bat
        float jx = cx + (float) ((d.get("x").getAsDouble() + 6000) / 12000.0) * cs, jy = cy + (float) ((d.get("z").getAsDouble() + 6000) / 12000.0) * cs;
        float pulse = 0.5f + 0.5f * (float) Math.sin(t / 180.0);
        g.fill(Math.round(jx - 2), Math.round(jy - 2), Math.round(jx + 2), Math.round(jy + 2), Dessin.argb(0x1A120A, a));
        g.fill(Math.round(jx - 1), Math.round(jy - 1), Math.round(jx + 1), Math.round(jy + 1), Dessin.argb(0xFFFFFF, a));
        cadre(g, jx - 3 - pulse * 2, jy - 3 - pulse * 2, 6 + pulse * 4, 6 + pulse * 4, 0x1A120A, (1f - pulse) * 0.8f * a);

        // liste à droite
        float lx = cx + cs + 14, lw = p[0] + p[2] - lx, ly = cy;
        for (int i = 0; i < l.size(); i++) {
            JsonArray e = l.get(i).getAsJsonArray();
            float aa = cascade(t, i, a);
            String etat = e.get(3).getAsString();
            int coul = etat.equals("toi") ? VERT : etat.equals("autre") ? ROUGE : AMBRE;
            // épingle sur la carte (tombe en place)
            float x = cx + (float) ((e.get(1).getAsDouble() + 6000) / 12000.0) * cs, y = cy + (float) ((e.get(2).getAsDouble() + 6000) / 12000.0) * cs;
            float chute = (1f - Dessin.lisse((t - ouverture - 250 - i * 90) / 260f)) * -14f;
            float ep = survole == i ? 15 : 12;
            Dessin.texture(g, EPINGLE, x - ep / 2, y - ep + 1 + chute, ep, ep, (coul >> 16 & 255) / 255f, (coul >> 8 & 255) / 255f, (coul & 255) / 255f, aa);
            // ligne de la liste
            boolean lien = survole == i || survol(lx, ly, lw, 36);
            g.fill(Math.round(lx), Math.round(ly), Math.round(lx + lw), Math.round(ly + 36), Dessin.argb(lien ? FOND_S : FOND, K * (lien ? 0.7f : 0.38f) * aa));
            g.fill(Math.round(lx), Math.round(ly), Math.round(lx + 2), Math.round(ly + 36), Dessin.argb(coul, aa));
            String nom = e.get(0).getAsString();
            nom = nom.substring(0, 1).toUpperCase() + nom.substring(1);
            ecrit(g, TEXTE, nom, lx + 7, ly + 3, CLAIR, aa, 1f, false);
            String st = etat.equals("toi") ? "TENU PAR TON ALLIANCE" : etat.equals("autre") ? "TENU PAR " + e.get(4).getAsString().toUpperCase() : "LIBRE";
            ecrit(g, TITRE, st, lx + 7, ly + 13, coul, aa, 0.62f, false);
            String info;
            if (e.get(6).getAsInt() > 0) info = "prise en cours : " + e.get(6).getAsInt() + " %";
            else if (!etat.equals("libre")) info = "libre dans " + duree(e.get(5).getAsLong()) + " sans visite";
            else info = "3 minutes sur place pour le prendre";
            double dx = e.get(1).getAsDouble() - d.get("x").getAsDouble(), dz = e.get(2).getAsDouble() - d.get("z").getAsDouble();
            long dist = Math.round(Math.sqrt(dx * dx + dz * dz));
            String ou = dist >= 1000 ? String.format("%.1f km", dist / 1000.0).replace('.', ',') : dist + " m";
            ecrit(g, TEXTE, info, lx + 7, ly + 24, GRIS, aa, 0.85f, false);
            ecrit(g, TEXTE, ou, lx + lw - 5 - Dessin.largeur(TEXTE, ou), ly + 3, SOMBRE, aa, 1f, false);
            ly += 39;
        }
        String r = d.get("gain").getAsInt() + " bons par heure et par membre connecté. " + d.get("max").getAsInt() + " avant-postes au plus par alliance.";
        List<FormattedCharSequence> rl = couper(r, Math.round(lw));
        lignes(g, rl, lx, Math.min(ly + 2, p[1] + p[3] - rl.size() * 9), SOMBRE, a);
    }

    // ------------------------------------------------------------------ tableau d'honneur
    private void honneur(GuiGraphics g, long t, float a) {
        JsonArray c = d.getAsJsonArray("categories");
        int cols = c.size() > 4 ? 3 : 2, rangees = (c.size() + cols - 1) / cols;
        float h = 72, gap = 6;
        float[] p = panneau(g, cols == 3 ? 456 : 420, 26 + rangees * (h + gap) + 24, a);
        entete(g, p, null, "TABLEAU D'HONNEUR DE LA SEMAINE", OR, "Remise à zéro dans " + duree(d.get("lundi").getAsLong()), a);
        String moi = d.get("moi").getAsString();
        float w = (p[2] - gap * (cols - 1)) / cols;
        int[] metal = {0xF0C75E, 0xC9CED6, 0xC8844E};
        for (int i = 0; i < c.size(); i++) {
            JsonArray k = c.get(i).getAsJsonArray();
            float aa = cascade(t, i, a);
            float x = p[0] + (i % cols) * (w + gap), y = p[1] + 26 + (i / cols) * (h + gap);
            g.fill(Math.round(x), Math.round(y), Math.round(x + w), Math.round(y + h), Dessin.argb(FOND, K * 0.4f * aa));
            g.fill(Math.round(x), Math.round(y), Math.round(x + 2), Math.round(y + h), Dessin.argb(OR, 0.8f * aa));
            ecrit(g, TITRE, k.get(1).getAsString().toUpperCase(), x + 8, y + 4, OR, aa, 0.7f, false);
            JsonArray top = k.get(3).getAsJsonArray();
            String unite = k.get(2).getAsString();
            if (top.isEmpty()) ecrit(g, TEXTE, "Personne pour l'instant.", x + 8, y + 28, SOMBRE, aa, 1f, false);
            for (int j = 0; j < top.size(); j++) {
                JsonArray r = top.get(j).getAsJsonArray();
                float ry = y + 16 + j * 15;
                int m = metal[j];
                Dessin.texture(g, MEDAILLE, x + 8, ry, 13, 13, (m >> 16 & 255) / 255f, (m >> 8 & 255) / 255f, (m & 255) / 255f, aa);
                String nom = r.get(0).getAsString();
                boolean c2 = nom.equals(moi);
                ecrit(g, TEXTE, nom, x + 25, ry + 3, c2 ? CLAIR : CLAIR, aa, 1f, false);
                if (c2) g.fill(Math.round(x + 25), Math.round(ry + 12), Math.round(x + 25 + Dessin.largeur(TEXTE, nom)), Math.round(ry + 13), Dessin.argb(OR, aa));
                String sc = String.valueOf(r.get(1).getAsInt());
                ecrit(g, TEXTE, sc, x + w - 6 - Dessin.largeur(TEXTE, sc), ry + 3, GRIS, aa, 1f, false);
            }
            int rang = k.get(4).getAsInt();
            String toi = rang < 0 ? "Pas encore classé : " + unite + "." : rang < 3 ? unite.substring(0, 1).toUpperCase() + unite.substring(1) + "." : "Toi : " + (rang + 1) + "e sur " + k.get(6).getAsInt() + ", " + k.get(5).getAsInt() + " " + unite;
            ecrit(g, TEXTE, toi, x + 8, y + h - 11, SOMBRE, aa, 0.85f, false);
        }
        String pr = d.has("pied") ? d.get("pied").getAsString() : "Le premier de chaque classement reçoit " + d.get("prime").getAsInt() + " bons CAF.";
        ecrit(g, TEXTE, pr, p[0], p[1] + p[3] - 20, SOMBRE, a, 0.9f, false);
        String primes = d.has("primes") ? d.get("primes").getAsString() : "";
        if (!primes.isEmpty()) ecrit(g, TEXTE, primes, p[0], p[1] + p[3] - 10, ROUGE, a, 0.9f, false);
    }

    // ------------------------------------------------------------------ pendant ton absence
    /** À la connexion : ce qui s'est passé sur l'île pendant que le joueur n'était pas là (jamais de position). */
    private void absence(GuiGraphics g, long t, float a) {
        JsonArray l = d.getAsJsonArray("lignes");
        int n = Math.min(l.size(), 8);
        float[] p = panneau(g, 360, 46 + n * 22 + 26, a);
        entete(g, p, null, "PENDANT TON ABSENCE", AMBRE, duree(d.get("duree").getAsLong()), a);
        for (int i = 0; i < n; i++) {
            JsonArray r = l.get(i).getAsJsonArray();
            float aa = cascade(t, i, a);
            float y = p[1] + 26 + i * 22;
            int c = switch (r.size() > 2 ? r.get(2).getAsString() : "") {
                case "rouge" -> ROUGE;
                case "vert" -> VERT;
                case "or" -> OR;
                case "bleu" -> BLEU;
                default -> AMBRE;
            };
            g.fill(Math.round(p[0]), Math.round(y), Math.round(p[0] + p[2]), Math.round(y + 19), Dessin.argb(FOND, K * 0.35f * aa));
            g.fill(Math.round(p[0]), Math.round(y), Math.round(p[0] + 2), Math.round(y + 19), Dessin.argb(c, 0.85f * aa));
            objetEn(g, objet(r.get(0).getAsString()), p[0] + 6, y + 1.5f, 1f, aa);
            List<FormattedCharSequence> txt = couper(r.get(1).getAsString(), Math.round(p[2] - 34));
            float ty = y + (txt.size() > 1 ? 1 : 6);
            for (int k = 0; k < Math.min(2, txt.size()); k++)
                g.drawString(font, txt.get(k), Math.round(p[0] + 28), Math.round(ty + k * 9), Dessin.argb(k == 0 ? CLAIR : GRIS, aa), false);
        }
        bouton(g, p[0] + p[2] / 2f - 50, p[1] + p[3] - 18, 100, 16, "REPRENDRE", AMBRE, true, a, this::onClose);
    }

    // ------------------------------------------------------------------ enchères du grand marché d'Eniy
    /** Le lot en cours : objet, prix, meilleur enchérisseur, temps restant, boutons de mise (+1, +5, +10 bons). */
    private void enchere(GuiGraphics g, long t, float a) {
        float[] p = panneau(g, 320, 168, a);
        int lot = d.get("lot").getAsInt(), lots = d.get("lots").getAsInt();
        entete(g, p, null, "LE GRAND MARCHÉ D'ENIY", OR, "Lot " + lot + " sur " + lots, a);
        float cx = p[0] + p[2] / 2f;
        objetEn(g, objet(d.get("objet").getAsString()), cx - 16, p[1] + 26, 2f, a);
        ecrit(g, TITRE, d.get("nom").getAsString(), cx, p[1] + 62, CLAIR, a, 0.9f, true);
        int prix = d.get("prix").getAsInt(), solde = d.get("solde").getAsInt();
        String chef = d.has("chef") ? d.get("chef").getAsString() : "";
        boolean moi = chef.equals(d.get("moi").getAsString());
        String etat = chef.isEmpty() ? "Mise de départ : " + prix + " bons CAF" : prix + " bons CAF, " + (moi ? "c'est toi qui mènes" : "par " + chef);
        ecrit(g, TEXTE, etat, cx, p[1] + 76, moi ? VERT : OR, a, 1f, true);
        long reste = Math.max(0, d.get("fin").getAsLong() - (t - recu));
        float part = Math.min(1f, reste / (float) Math.max(1, d.get("duree").getAsLong()));
        float bw = p[2] - 40, by = p[1] + 92;
        g.fill(Math.round(cx - bw / 2), Math.round(by), Math.round(cx + bw / 2), Math.round(by + 2), Dessin.argb(sombre ? 0xFFFFFF : CLAIR, 0.14f * a));
        g.fill(Math.round(cx - bw / 2 * part), Math.round(by), Math.round(cx + bw / 2 * part), Math.round(by + 2), Dessin.argb(reste < 20000 ? ROUGE : AMBRE, a));
        String sec = reste > 0 ? "Adjugé dans " + (reste / 1000) + " s" : "Adjugé !";
        ecrit(g, TEXTE, sec, cx, by + 5, reste < 20000 ? ROUGE : GRIS, a, 0.9f, true);
        int[] pas = {1, 5, 10};
        float l = 82, gap = 8, x0 = chef.isEmpty() ? cx - l / 2 : cx - (3 * l + 2 * gap) / 2, y0 = p[1] + p[3] - 40;
        for (int i = 0; i < 3; i++) {
            int n = (chef.isEmpty() ? 0 : pas[i]) + prix;
            int mise = n;
            boolean ok = reste > 0 && solde >= n && !moi;
            bouton(g, x0 + i * (l + gap), y0, l, 18, (chef.isEmpty() && i == 0 ? "MISER " : "+" + pas[i] + "  →  ") + n, ok ? VERT : SOMBRE, ok, a, () -> commande("enchere " + mise));
            if (chef.isEmpty()) break;
        }
        String aide = "Tu as " + solde + " bons. Le lot est payé à la fin, en bons de ton inventaire.";
        ecrit(g, TEXTE, aide, cx, p[1] + p[3] - 14, SOMBRE, a, 0.9f, true);
    }

    // ------------------------------------------------------------------ tableau d'échange de Longoni (lot de gameplay 2)
    private void echange(GuiGraphics g, long t, float a) {
        float[] p = panneau(g, 430, 248, a);
        int solde = d.get("solde").getAsInt();
        entete(g, p, objet("atheria:bon_caf"), "TABLEAU D'ÉCHANGE DE LONGONI", AMBRE, null, a);
        String s = solde + (solde > 1 ? " bons CAF" : " bon CAF");
        float sw = Dessin.largeur(TITRE, s) * 0.8f;
        ecrit(g, TITRE, s, p[0] + p[2] - sw, p[1] + 3, solde > 0 ? OR : SOMBRE, a, 0.8f, false);
        if (!onglet.equals("miennes")) onglet = "marche";

        float y = p[1] + 24;
        onglet(g, p[0], y, "MARCHÉ", "marche", a);
        onglet(g, p[0] + 74, y, "MES OFFRES", "miennes", a);
        float haut = y + 20, bas = p[1] + p[3] - 22;
        if (onglet.equals("miennes")) echangeMiennes(g, t, a, p, y, haut, bas);
        else echangeMarche(g, t, a, p, y, haut, bas, solde);

        // réponse du tableau, en bas (deux lignes au plus)
        String m = d.has("message") ? d.get("message").getAsString() : "";
        boolean ok = d.has("ok") && d.get("ok").getAsBoolean();
        String aide = onglet.equals("miennes") ? "Une offre reste 7 jours sur le tableau ; ensuite l'objet revient dans ta caisse."
                : "Clique sur une offre pour l'acheter. Le vendeur est payé ici, moins " + d.get("frais").getAsInt() + " % de frais pour la PAF.";
        float am = m.isEmpty() ? a : a * Dessin.lisse((t - recu) / 200f);
        List<FormattedCharSequence> ln = couper(m.isEmpty() ? aide : m, Math.round(p[2] - 7));
        ln = ln.subList(0, Math.min(2, ln.size()));
        if (!m.isEmpty()) g.fill(Math.round(p[0]), Math.round(bas + 4), Math.round(p[0] + 2), Math.round(bas + 5 + 9 * ln.size()), Dessin.argb(ok ? VERT : ROUGE, am));
        lignes(g, ln, p[0] + (m.isEmpty() ? 0 : 7), bas + 5, m.isEmpty() ? SOMBRE : ok ? CLAIR : ROUGE, am);
    }

    private void echangeMarche(GuiGraphics g, long t, float a, float[] p, float yOnglets, float haut, float bas, int solde) {
        JsonArray offres = d.getAsJsonArray("offres");
        float l = (p[2] - 6) / 2f, h = 36;
        int lignesPage = Math.max(1, (int) ((bas - haut + 5) / (h + 5))), parPage = lignesPage * 2;
        int pages = Math.max(1, (offres.size() + parPage - 1) / parPage);
        page = Math.min(page, pages - 1);
        if (offres.isEmpty()) {
            ecrit(g, TEXTE, "Le tableau est vide. Les premiers vendeurs fixeront les prix.", p[0] + p[2] / 2f, haut + (bas - haut) / 2f - 4, GRIS, a, 1f, true);
            return;
        }
        // pages, à droite des onglets
        if (pages > 1) {
            String txt = "page " + (page + 1) + " / " + pages;
            float tw = Dessin.largeur(TEXTE, txt), bx = p[0] + p[2] - 18;
            bouton(g, bx, yOnglets, 18, 13, ">", AMBRE, page < pages - 1, a, () -> page++);
            ecrit(g, TEXTE, txt, bx - 6 - tw, yOnglets + 2.5f, GRIS, a, 1f, false);
            bouton(g, bx - 30 - tw, yOnglets, 18, 13, "<", AMBRE, page > 0, a, () -> page--);
        }
        for (int i = page * parPage, n = 0; i < offres.size() && n < parPage; i++, n++) {
            float cx = p[0] + (n % 2) * (l + 6), cy = haut + (n / 2) * (h + 5);
            carteOffre(g, cascade(t, n, a), offres.get(i).getAsJsonArray(), cx, cy, l, h, solde, false);
        }
    }

    /** Une offre : [id, objet SNBT, nom, nombre, prix, vendeur, c'est la mienne, heures restantes]. */
    private void carteOffre(GuiGraphics g, float a, JsonArray o, float x, float y, float l, float h, int solde, boolean gerer) {
        int id = o.get(0).getAsInt(), nombre = o.get(3).getAsInt(), prix = o.get(4).getAsInt(), heures = o.get(7).getAsInt();
        String nom = nomObjet(o.get(1).getAsString(), o.get(2).getAsString()), vendeur = o.get(5).getAsString();
        boolean mienne = o.get(6).getAsBoolean(), assez = solde >= prix;
        boolean cliquable = gerer || (!mienne && assez);
        boolean s = cliquable && survol(x, y, l, h);
        g.fill(Math.round(x), Math.round(y), Math.round(x + l), Math.round(y + h), Dessin.argb(s ? FOND_S : FOND, K * (s ? 0.75f : 0.38f) * a));
        cadre(g, x, y, l, h, mienne ? BLEU : AMBRE, (s ? 0.9f : mienne ? 0.5f : 0.18f) * a);
        g.fill(Math.round(x + 5), Math.round(y + 8), Math.round(x + 25), Math.round(y + 28), Dessin.argb(sombre ? 0x000000 : CLAIR, (sombre ? 0.45f : 0.1f) * a));
        objetEn(g, objetNbt(o.get(1).getAsString()), x + 7, y + 10, 1f, a);
        if (nombre > 1 && a > 0.4f) {
            g.pose().pushPose();
            g.pose().translate(0, 0, 200);
            ecrit(g, TEXTE, "x" + nombre, x + 25 - Dessin.largeur(TEXTE, "x" + nombre), y + 21, 0xFFFFFF, a, 1f, false);
            g.pose().popPose();
        }
        // en haut à droite : le temps qui reste (ou ce qui manque) ; le nom s'arrête avant
        String info = gerer ? (heures > 48 ? (heures / 24) + " j" : heures + " h") : mienne ? null : !assez ? "il en manque " + (prix - solde) : null;
        float infoL = info == null ? 0 : Dessin.largeur(TEXTE, info) * 0.85f + 6;
        ecrit(g, TEXTE, raccourci(nom, l - 36 - infoL, 1f), x + 30, y + 4, CLAIR, a, 1f, false);
        if (info != null) ecrit(g, TEXTE, info, x + l - 5 - Dessin.largeur(TEXTE, info) * 0.85f, y + 4.5f, assez || gerer ? SOMBRE : ROUGE, a, 0.85f, false);
        String sous = gerer ? "en vente" : mienne ? "ton offre" : "par " + vendeur;
        ecrit(g, TEXTE, raccourci(sous, l - 36, 0.85f), x + 30, y + 14.5f, mienne ? BLEU : SOMBRE, a, 0.85f, false);
        ecrit(g, TITRE, prix + " bons", x + 30, y + h - 12, mienne || assez ? OR : ROUGE, a, 0.72f, false);
        // en bas à droite : l'action au survol (une seule étiquette)
        String act = gerer ? "RETIRER" : s ? "ACHETER" : null;
        if (act != null) {
            float bw = Dessin.largeur(TITRE, act) * 0.6f + 6;
            int c = gerer ? (s ? ROUGE : ROUGE) : VERT;
            g.fill(Math.round(x + l - bw - 3), Math.round(y + h - 11), Math.round(x + l - 3), Math.round(y + h - 3), Dessin.argb(c, 0.85f * a));
            ecrit(g, TITRE, act, x + l - bw, y + h - 10.5f, gerer ? 0xFFFFFF : 0x10240C, a, 0.6f, false);
        }
        if (cliquable) zones.add(new Zone(x, y, l, h, () -> commande("echange " + (gerer ? "retirer " : "acheter ") + id)));
    }

    private void echangeMiennes(GuiGraphics g, long t, float a, float[] p, float yOnglets, float haut, float bas) {
        int miennes = d.get("miennes").getAsInt(), max = d.get("max").getAsInt(), frais = d.get("frais").getAsInt();
        int pmin = d.get("prixMin").getAsInt(), pmax = d.get("prixMax").getAsInt();
        boolean plein = d.get("plein").getAsBoolean();
        String compte = miennes + " / " + max + " offres";
        ecrit(g, TEXTE, compte, p[0] + p[2] - Dessin.largeur(TEXTE, compte), yOnglets + 2.5f, miennes >= max ? ROUGE : GRIS, a, 1f, false);
        // colonne de gauche : vendre ce que l'on tient, puis la caisse
        float w = 140, x = p[0], y = haut;
        ecrit(g, TITRE, "VENDRE CE QUE TU TIENS", x, y, AMBRE, a, 0.7f, false);
        y += 11;
        g.fill(Math.round(x), Math.round(y), Math.round(x + w), Math.round(y + 32), Dessin.argb(FOND, K * 0.38f * a));
        JsonArray main = d.has("main") && d.get("main").isJsonArray() ? d.getAsJsonArray("main") : null;
        String interdit = main == null ? "" : main.get(3).getAsString();
        if (main == null) {
            lignes(g, couper("Ferme le tableau, prends en main l'objet à vendre et rouvre-le.", Math.round(w - 10)), x + 5, y + 7, SOMBRE, a);
        } else {
            g.fill(Math.round(x + 5), Math.round(y + 6), Math.round(x + 25), Math.round(y + 26), Dessin.argb(sombre ? 0x000000 : CLAIR, (sombre ? 0.45f : 0.1f) * a));
            objetEn(g, objetNbt(main.get(0).getAsString()), x + 7, y + 8, 1f, a);
            int n = main.get(2).getAsInt();
            String nom = (n > 1 ? n + " x " : "") + nomObjet(main.get(0).getAsString(), main.get(1).getAsString());
            List<FormattedCharSequence> ln = couper(interdit.isEmpty() ? nom : interdit, Math.round(w - 34));
            lignes(g, ln.subList(0, Math.min(3, ln.size())), x + 30, y + (ln.size() == 1 ? 12 : ln.size() == 2 ? 7 : 3), interdit.isEmpty() ? CLAIR : ROUGE, a);
        }
        y += 38;
        boolean vendable = main != null && interdit.isEmpty() && miennes < max && !plein;
        // prix : -10 -1 [prix] +1 +10
        prixVente = Math.max(pmin, Math.min(pmax, prixVente));
        int[] pas = {-10, -1, 1, 10};
        float[] bx = {x, x + 25, x + w - 43, x + w - 22};
        for (int i = 0; i < 4; i++) {
            int dp = pas[i];
            float bl = Math.abs(dp) == 10 ? 22 : 18;
            boolean actif = vendable && (dp < 0 ? prixVente > pmin : prixVente < pmax);
            bouton(g, bx[i], y, bl, 14, (dp > 0 ? "+" : "") + dp, AMBRE, actif, a, () -> prixVente = Math.max(pmin, Math.min(pmax, prixVente + dp)));
        }
        ecrit(g, TITRE, prixVente + " bons", x + w / 2f, y + 2.5f, vendable ? OR : SOMBRE, a, 0.8f, true);
        y += 18;
        String net = vendable ? "Tu toucheras " + (prixVente - (int) Math.floor(prixVente * frais / 100.0)) + " bons" : miennes >= max ? "Tu as déjà " + max + " offres" : plein ? "Le tableau est plein" : "";
        if (!net.isEmpty()) ecrit(g, TEXTE, net, x + w / 2f, y, vendable ? GRIS : ROUGE, a, 0.85f, true);
        y += 11;
        int prix = prixVente;
        bouton(g, x, y, w, 16, "AFFICHER L'OFFRE", VERT, vendable, a, () -> commande("echange vendre " + prix));
        y += 26;
        int caisse = d.get("caisse").getAsInt(), retours = d.get("retours").getAsInt();
        ecrit(g, TITRE, "TA CAISSE", x, y, AMBRE, a, 0.7f, false);
        y += 11;
        String c = caisse == 0 && retours == 0 ? "vide" : (caisse > 0 ? caisse + " bons" : "") + (caisse > 0 && retours > 0 ? " et " : "") + (retours > 0 ? retours + " objet" + (retours > 1 ? "s" : "") + " non vendu" + (retours > 1 ? "s" : "") : "");
        ecrit(g, TEXTE, raccourci(c, w, 1f), x, y, caisse > 0 || retours > 0 ? OR : SOMBRE, a, 1f, false);
        y += 12;
        if (y + 16 <= bas) bouton(g, x, y, w, 16, "ENCAISSER", OR, caisse > 0 || retours > 0, a, () -> commande("echange encaisser"));

        // à droite : mes offres sur le tableau (clic : retirer)
        float x0 = p[0] + w + 10, l = p[0] + p[2] - x0, h = 24;
        int n = 0;
        for (JsonElement e : d.getAsJsonArray("offres")) {
            JsonArray o = e.getAsJsonArray();
            if (!o.get(6).getAsBoolean()) continue;
            float cy = haut + n * (h + 3);
            if (cy + h > bas) break;
            carteOffreCourte(g, cascade(t, n, a), o, x0, cy, l, h);
            n++;
        }
        if (n == 0) ecrit(g, TEXTE, "Tu n'as rien en vente.", x0 + l / 2f, haut + (bas - haut) / 2f - 4, GRIS, a, 1f, true);
    }

    /** Mon offre, sur une ligne : objet, nom, prix, temps restant ; clic pour la retirer. */
    private void carteOffreCourte(GuiGraphics g, float a, JsonArray o, float x, float y, float l, float h) {
        int id = o.get(0).getAsInt(), nombre = o.get(3).getAsInt(), prix = o.get(4).getAsInt(), heures = o.get(7).getAsInt();
        boolean s = survol(x, y, l, h);
        g.fill(Math.round(x), Math.round(y), Math.round(x + l), Math.round(y + h), Dessin.argb(s ? FOND_S : FOND, K * (s ? 0.75f : 0.38f) * a));
        cadre(g, x, y, l, h, s ? ROUGE : BLEU, (s ? 0.9f : 0.4f) * a);
        objetEn(g, objetNbt(o.get(1).getAsString()), x + 4, y + 4, 1f, a);
        String droite = s ? "RETIRER" : prix + " bons";
        float dw = Dessin.largeur(TITRE, droite) * 0.72f;
        ecrit(g, TITRE, droite, x + l - 6 - dw, y + 3, s ? ROUGE : OR, a, 0.72f, false);
        String reste = "encore " + (heures > 48 ? (heures / 24) + " jours" : heures + " h");
        ecrit(g, TEXTE, reste, x + l - 6 - Dessin.largeur(TEXTE, reste) * 0.8f, y + 13.5f, SOMBRE, a, 0.8f, false);
        float rw = Math.max(dw, Dessin.largeur(TEXTE, reste) * 0.8f) + 12;
        String nom = (nombre > 1 ? nombre + " x " : "") + nomObjet(o.get(1).getAsString(), o.get(2).getAsString());
        ecrit(g, TEXTE, raccourci(nom, l - 26 - rw, 1f), x + 24, y + 8, CLAIR, a, 1f, false);
        zones.add(new Zone(x, y, l, h, () -> commande("echange retirer " + id)));
    }

    // ------------------------------------------------------------------ péage des Coupeurs
    private void peage(GuiGraphics g, long t, float a) {
        float[] p = panneau(g, 300, 128, a);
        int prix = d.get("prix").getAsInt(), solde = d.get("solde").getAsInt();
        float delai = d.get("delai").getAsFloat();
        float reste = Math.max(0f, 1f - (t - ouverture) / (delai * 1000f));
        float cx = p[0] + p[2] / 2f;
        ecrit(g, TITRE, Dessin.espace("COUPEURS DE ROUTE"), cx, p[1] + 2, ROUGE, a, 1f, true);
        ecrit(g, TEXTE, "Une voix, quelque part dans les fourrés :", cx, p[1] + 20, SOMBRE, a, 1f, true);
        String voix = "« Frais de route, chef. " + prix + " bons CAF et tu passes. Sinon on se sert. »";
        List<FormattedCharSequence> v = font.split(Dessin.en(Livre.MAIN, voix), Math.round(p[2] - 10));
        float y = p[1] + 34;
        for (FormattedCharSequence s : v) {
            g.drawString(font, s, Math.round(cx - font.width(s) / 2f), Math.round(y), Dessin.argb(CLAIR, a), false);
            y += 12;
        }
        // le temps qui reste
        float by = p[1] + 70, bw = p[2] - 40;
        g.fill(Math.round(cx - bw / 2), Math.round(by), Math.round(cx + bw / 2), Math.round(by + 2), Dessin.argb(sombre ? 0xFFFFFF : CLAIR, 0.14f * a));
        g.fill(Math.round(cx - bw / 2 * reste), Math.round(by), Math.round(cx + bw / 2 * reste), Math.round(by + 2), Dessin.argb(reste < 0.3f ? ROUGE : AMBRE, a));
        String sec = Math.round(Math.ceil(delai * reste)) + " s pour répondre";
        ecrit(g, TEXTE, sec, cx, by + 5, reste < 0.3f ? ROUGE : GRIS, a, 0.9f, true);
        // boutons
        float bwid = 128, bh = 18, gy = p[1] + p[3] - bh - 6;
        boolean assez = solde >= prix;
        bouton(g, cx - bwid - 5, gy, bwid, bh, "PAYER " + prix + " BONS", assez ? VERT : SOMBRE, true, a, () -> commande("peage payer"));
        bouton(g, cx + 5, gy, bwid, bh, "REFUSER", ROUGE, true, a, () -> commande("peage refuser"));
        String aide = assez ? "Payer : ils te laissent tranquille " + d.get("pause").getAsInt() / 60 + " h. Tu as " + solde + " bons." : "Tu n'as que " + solde + " bons. Ils ne prennent pas de paiement partiel.";
        ecrit(g, TEXTE, aide, cx, gy + bh + 5, SOMBRE, a, 0.9f, true);
        if (reste <= 0 && fermeture < 0) onClose();
    }
}
