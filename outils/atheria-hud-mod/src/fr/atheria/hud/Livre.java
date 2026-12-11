package fr.atheria.hud;

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.math.Axis;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.network.chat.Style;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.FormattedCharSequence;
import org.lwjgl.glfw.GLFW;

import java.util.ArrayList;
import java.util.List;

/**
 * Le carnet qui s'ouvre vraiment : couverture de cuir qui pivote, pages qui se tournent, écriture qui apparaît à
 * l'encre. Sert aux carnets et lettres (écriture à la main) et aux documents officiels (feuille tapée à la machine).
 * Flèches, Q/D, molette ou clic sur une page pour tourner ; Échap pour refermer.
 */
final class Livre extends Screen {
    enum Genre { CARNET, DOCUMENT }

    /** Planche C3 : un papier par auteur. Seyès et stylo bille (Rayade, lettres), carbone bleu tapé (PAF, registres), kraft au crayon (ton carnet de terrain). */
    enum Papier { SEYES, CARBONE, KRAFT }

    private static Style f(String id) {
        return Style.EMPTY.withFont(AtheriaHud.rl(id));
    }

    static final Style KALAM = f("papier_kalam"), KALAM_TITRE = f("papier_kalam_titre"), COURIER = f("papier_courier"), COURIER_GRAS = f("papier_courier_gras");
    static final Style GOCHI = f("papier_gochi"), GOCHI_TITRE = f("papier_gochi_titre"), ETIQUETTE = f("papier_etiquette"), TAMPON = f("papier_tampon");
    static final int BILLE = 0x1F2F7A, CARBONE_BLEU = 0x2B3F8C, MINE = 0x2A2016;

    private Papier papier = Papier.SEYES;
    private boolean confidentiel;

    /** Une ligne déjà découpée, avec sa hauteur en unités de page. */
    private record Ligne(FormattedCharSequence texte, float pas, float decalage, String illu, float trait) {
        Ligne(FormattedCharSequence texte, float pas, float decalage) {
            this(texte, pas, decalage, null, 0);
        }

        Ligne(FormattedCharSequence texte, float pas, float decalage, String illu) {
            this(texte, pas, decalage, illu, 0);
        }
    }

    // unités de page : 150 de large, la hauteur suit les proportions de la texture
    private static final float PW = 150f;
    private static final float PH_CARNET = PW * 640f / 512f, PH_DOC = PW * 704f / 512f;
    private static final float RIGLE0 = 118f / 640f * PH_CARNET, RIGLE = 34f / 640f * PH_CARNET;

    static final Style MAIN = Style.EMPTY.withFont(AtheriaHud.rl("manuscrit"));
    static final Style MAIN_TITRE = Style.EMPTY.withFont(AtheriaHud.rl("manuscrit_titre"));
    static final Style MACHINE = Style.EMPTY.withFont(AtheriaHud.rl("machine"));

    static final int ENCRE = 0x2A2C3C, ENCRE_ROUGE = 0x7A2018, CRAYON = 0x77705F, MACHINE_NOIR = 0x1D1C1A;

    /** Un bloc de contenu avant la mise en page. */
    record Bloc(int sorte, String texte) {
        static final int TITRE = 0, SURTITRE = 1, TEXTE = 2, ENTREE = 3, INCONNU = 4, SECTION = 5, SAUT = 6, ILLUSTRATION = 7;
    }

    private final Genre genre;
    private final List<List<Ligne>> pages = new ArrayList<>();
    private final float ph;
    private long ouverture = -1, fermeture = -1;
    private int vue; // carnet : double page affichée (pages 2*vue et 2*vue+1) ; document : page affichée
    private int sens; // tourne en cours : +1, -1 ou 0
    private long tourne;
    private long encre; // début de l'apparition de l'écriture sur la vue courante

    private static final float DUREE_OUVERTURE = 0.85f, DUREE_TOURNE = 0.45f, DUREE_FERMETURE = 0.4f;

    private Livre(Genre genre, List<Bloc> blocs) {
        super(Component.literal("Carnet"));
        this.genre = genre;
        this.ph = genre == Genre.CARNET ? PH_CARNET : PH_DOC;
        this.blocs = blocs;
    }

    private final List<Bloc> blocs;

    // ------------------------------------------------------------------ ouverture

    /** Archives et carnets : le titre décide de l'écriture (main ou machine). */
    static void ouvrir(String titre, String texte) {
        boolean main = titre.matches("(?iu).*(carnet|lettre|journal|note|liste de courses|dessin|cassettes).*");
        List<Bloc> b = new ArrayList<>();
        var m = java.util.regex.Pattern.compile("^(Archive \\d+)\\s*-\\s*(.+)$").matcher(titre);
        if (m.matches()) {
            b.add(new Bloc(Bloc.SURTITRE, m.group(1)));
            b.add(new Bloc(Bloc.TITRE, m.group(2)));
        } else b.add(new Bloc(Bloc.TITRE, titre));
        for (String p : texte.split("\n")) if (!p.isBlank()) b.add(new Bloc(Bloc.TEXTE, p));
        Livre l = new Livre(main ? Genre.CARNET : Genre.DOCUMENT, b);
        l.papier = main ? Papier.SEYES : Papier.CARBONE;
        l.confidentiel = !main && titre.matches("(?iu).*(PAF|registre|rapport|confidentiel|disparu).*");
        Minecraft.getInstance().setScreen(l);
    }

    static void ouvrirBlocs(List<Bloc> blocs) {
        Livre l = new Livre(Genre.CARNET, blocs);
        l.papier = Papier.KRAFT;
        Minecraft.getInstance().setScreen(l);
    }

    @Override
    protected void init() {
        if (pages.isEmpty()) mettreEnPage();
        if (ouverture < 0) {
            ouverture = Dessin.maintenant();
            encre = ouverture + (long) ((genre == Genre.CARNET ? DUREE_OUVERTURE : 0.35f) * 1000);
            son(SoundEvents.BOOK_PAGE_TURN, 0.85f, 1f);
            if (genre == Genre.CARNET) son(SoundEvents.ARMOR_EQUIP_LEATHER.value(), 1.1f, 0.6f);
        }
    }

    private void son(SoundEvent s, float hauteur, float volume) {
        Minecraft.getInstance().getSoundManager().play(SimpleSoundInstance.forUI(s, hauteur, volume));
    }

    // ------------------------------------------------------------------ mise en page

    private MutableComponent riche(String s, Style st, int couleur, int accent) {
        MutableComponent c = Component.empty();
        int col = couleur;
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if ((ch == '&' || ch == '§') && i + 1 < s.length() && "0123456789abcdefklmnor".indexOf(Character.toLowerCase(s.charAt(i + 1))) >= 0) {
                if (b.length() > 0) c.append(Component.literal(b.toString()).withStyle(st.withColor(col)));
                b.setLength(0);
                char k = Character.toLowerCase(s.charAt(i + 1));
                if ("46c".indexOf(k) >= 0) col = accent;
                else if (k == 'r') col = couleur;
                i++;
                continue;
            }
            b.append(ch);
        }
        if (b.length() > 0) c.append(Component.literal(b.toString()).withStyle(st.withColor(col)));
        return c;
    }

    private void mettreEnPage() {
        boolean carnet = genre == Genre.CARNET;
        float largeur = PW - (carnet ? 30f : 34f);
        float haut = carnet ? RIGLE0 - RIGLE : 24f, bas = ph - (carnet ? 18f : 22f);
        Style corps = corps();
        int encreCorps = encreCorps();
        float pasCorps = carnet ? RIGLE : 10f;
        List<Ligne> page = new ArrayList<>();
        float y = carnet ? RIGLE0 - RIGLE * 2.3f : haut;
        boolean premier = true;
        for (Bloc bl : blocs) {
            if (bl.sorte() == Bloc.ILLUSTRATION) {
                // photo ou vignette : sa hauteur est réservée, et elle part sur la page suivante avec le nom et
                // la première ligne de son texte si elle ne tient pas
                if (!Illustration.existe(bl.texte())) continue;
                float h = Illustration.lignes(bl.texte()) * (carnet ? RIGLE : 10f);
                float yi = y + (premier ? 0 : pasCorps * 0.35f);
                if (yi + h + 12f + pasCorps * 1.6f > bas && !page.isEmpty()) {
                    pages.add(page);
                    page = new ArrayList<>();
                    yi = haut + (carnet ? RIGLE * 0.2f : 0);
                }
                page.add(new Ligne(null, h, yi, bl.texte()));
                y = yi + h + (carnet ? RIGLE * 0.45f : 0);
                premier = false;
                continue;
            }
            Style st;
            int couleur;
            float pas, avant = 0;
            switch (bl.sorte()) {
                case Bloc.TITRE -> {
                    st = titreSt();
                    couleur = encreCorps;
                    pas = carnet ? 15f : 11f;
                }
                case Bloc.SURTITRE -> {
                    st = papier == Papier.CARBONE ? COURIER_GRAS : ETIQUETTE;
                    couleur = papier == Papier.KRAFT ? 0x4A3A26 : papier == Papier.CARBONE ? CARBONE_BLEU : 0x6E6A5E;
                    pas = carnet ? 10f : 10f;
                }
                case Bloc.SECTION -> {
                    st = titreSt();
                    couleur = papier == Papier.KRAFT ? MINE : ENCRE_ROUGE;
                    pas = 14f;
                    avant = premier ? 0 : pasCorps * 0.6f;
                }
                case Bloc.ENTREE -> {
                    st = titreSt();
                    couleur = encreCorps;
                    pas = 12f;
                    avant = pasCorps * 0.55f;
                }
                case Bloc.INCONNU -> {
                    st = corps;
                    couleur = papier == Papier.KRAFT ? 0x7A6A55 : 0x9C927C;
                    pas = pasCorps;
                }
                case Bloc.SAUT -> {
                    if (!page.isEmpty()) {
                        pages.add(page);
                        page = new ArrayList<>();
                    }
                    y = haut + (carnet ? RIGLE * 0.2f : 0);
                    continue;
                }
                default -> {
                    st = corps;
                    couleur = encreCorps;
                    pas = pasCorps;
                    avant = premier ? 0 : pasCorps * (carnet ? 0f : 0.5f);
                }
            }
            String texte = bl.sorte() == Bloc.TITRE && !carnet ? bl.texte().toUpperCase() : bl.texte();
            if (bl.sorte() == Bloc.SURTITRE) texte = texte.toUpperCase();
            float e = bl.sorte() == Bloc.ENTREE ? 0.8f : 1f;
            List<FormattedCharSequence> morceaux = font.split(riche(texte, st, couleur, ENCRE_ROUGE), Math.round(largeur / e));
            y += avant;
            // un titre de partie ne reste pas seul en bas de page : il part avec la première entrée (et sa photo)
            if (bl.sorte() == Bloc.SECTION && carnet && y + pas + RIGLE * 9f > bas && !page.isEmpty()) {
                pages.add(page);
                page = new ArrayList<>();
                y = haut + (carnet ? RIGLE * 0.2f : 0);
            }
            // un nom d'entrée ne reste pas seul en bas de page : il part avec son texte
            if (bl.sorte() == Bloc.ENTREE && y + pas + pasCorps > bas && !page.isEmpty()) {
                pages.add(page);
                page = new ArrayList<>();
                y = haut + (carnet ? RIGLE * 0.2f : 0);
            }
            boolean premiereLigne = true;
            for (FormattedCharSequence m : morceaux) {
                if (y + pas > bas) {
                    pages.add(page);
                    page = new ArrayList<>();
                    y = haut + (carnet ? RIGLE * 0.2f : 0);
                }
                // au crayon : le nom d'une entrée souligné d'un trait, le titre d'une partie de deux traits
                float trait = 0;
                if (carnet && papier == Papier.KRAFT && premiereLigne && (bl.sorte() == Bloc.ENTREE || bl.sorte() == Bloc.SECTION))
                    trait = font.width(m) * (bl.sorte() == Bloc.SECTION ? -1 : 1);
                premiereLigne = false;
                page.add(new Ligne(m, pas, y, null, trait));
                y += pas;
            }
            if (bl.sorte() == Bloc.TITRE) y += carnet ? 4f : 8f;
            if (bl.sorte() == Bloc.TEXTE && carnet) {
                // paragraphe suivant sur la ligne d'après, comme on écrit dans un carnet
                y = RIGLE0 - RIGLE + (float) Math.ceil((y - (RIGLE0 - RIGLE)) / RIGLE) * RIGLE;
            }
            premier = false;
        }
        if (!page.isEmpty()) pages.add(page);
        if (pages.isEmpty()) pages.add(new ArrayList<>());
    }

    private Style corps() {
        return switch (papier) {
            case SEYES -> KALAM;
            case CARBONE -> COURIER;
            case KRAFT -> GOCHI;
        };
    }

    private Style titreSt() {
        return switch (papier) {
            case SEYES -> KALAM_TITRE;
            case CARBONE -> COURIER_GRAS;
            case KRAFT -> GOCHI_TITRE;
        };
    }

    private int encreCorps() {
        return switch (papier) {
            case SEYES -> BILLE;
            case CARBONE -> CARBONE_BLEU;
            case KRAFT -> MINE;
        };
    }

    /** Le papier, dessiné en unités de page (PW de large, ph de haut). */
    private void papier(GuiGraphics g, float a, float lumiere, boolean gauche, int n) {
        int fond = switch (papier) {
            case SEYES -> 0xFBFAF5;
            case CARBONE -> 0xDDE3EE;
            case KRAFT -> 0xC8A77A;
        };
        int r = Math.round((fond >> 16 & 255) * lumiere), v = Math.round((fond >> 8 & 255) * lumiere), b = Math.round((fond & 255) * lumiere);
        ResourceLocation kraft = papier == Papier.KRAFT ? Papeterie.feuille(n) : null;
        if (kraft != null) blitTinte(g, kraft, 0, 0, PW, ph, Papeterie.L, Papeterie.H, a, lumiere);
        else DA.rect(g, 0, 0, PW, ph, r << 16 | v << 8 | b, a);
        if (kraft != null) {
            // une page sur cinq a le coin extérieur du bas corné
            if (genre == Genre.CARNET && Math.floorMod(n * 3 + 1, 5) == 0) corne(g, gauche, a, lumiere);
        } else if (papier == Papier.SEYES) {
            // grands carreaux : lignes fines tous les quarts, lignes fortes sur les lignes d'écriture, colonnes, marge rouge
            float base = RIGLE0 - RIGLE * 4;
            for (float y = base; y < ph - 4; y += RIGLE / 4f) if (y > 4) DA.rect(g, 0, y, PW, 0.35f, 0x7896D2, 0.25f * a);
            for (float y = RIGLE0 - RIGLE; y < ph - 4; y += RIGLE) DA.rect(g, 0, y, PW, 0.45f, 0x9678C8, 0.45f * a);
            for (float x = 4; x < PW; x += RIGLE) DA.rect(g, x, 4, 0.4f, ph - 8, 0x9678C8, 0.3f * a);
            float m = (gauche ? 14f : 17f) - 4f;
            DA.rect(g, m, 0, 0.9f, ph, 0xD65050, 0.6f * a);
        } else if (papier == Papier.CARBONE) {
            // le bleu du carbone bave un peu sur les bords
            DA.rect(g, 0, 0, PW, 2, CARBONE_BLEU, 0.08f * a);
            DA.rect(g, 0, ph - 2, PW, 2, CARBONE_BLEU, 0.08f * a);
        } else {
            // fibres du kraft
            for (int i = 0; i < 70; i++) {
                float x = (i * 53.7f) % PW, y = (i * 97.3f) % ph;
                DA.rect(g, x, y, 3 + i % 5, 0.4f, 0x8A6A40, 0.25f * a);
            }
        }
        // ombre douce sur la reliure
        if (genre == Genre.CARNET) {
            for (int i = 0; i < 6; i++) DA.rect(g, gauche ? PW - 6 + i : i, 0, 1, ph, 0x000000, 0.035f * (gauche ? i : 6 - i) * a);
        }
    }

    private int nbVues() {
        return genre == Genre.CARNET ? (pages.size() + 1) / 2 : pages.size();
    }

    // ------------------------------------------------------------------ commandes

    private void tourner(int d) {
        if (sens != 0 || fermeture >= 0) return;
        if (Dessin.maintenant() < encre - 150) return; // pas pendant l'ouverture
        int cible = vue + d;
        if (cible < 0 || cible >= nbVues()) return;
        sens = d;
        tourne = Dessin.maintenant();
        son(SoundEvents.BOOK_PAGE_TURN, 0.9f + (float) Math.random() * 0.25f, 1f);
    }

    @Override
    public boolean keyPressed(int key, int scan, int mods) {
        if (key == GLFW.GLFW_KEY_RIGHT || key == GLFW.GLFW_KEY_D || key == GLFW.GLFW_KEY_PAGE_DOWN || key == GLFW.GLFW_KEY_SPACE) {
            tourner(1);
            return true;
        }
        if (key == GLFW.GLFW_KEY_LEFT || key == GLFW.GLFW_KEY_A || key == GLFW.GLFW_KEY_Q || key == GLFW.GLFW_KEY_PAGE_UP) {
            tourner(-1);
            return true;
        }
        return super.keyPressed(key, scan, mods);
    }

    @Override
    public boolean mouseClicked(double x, double y, int bouton) {
        tourner(x >= width / 2.0 ? 1 : -1);
        return true;
    }

    @Override
    public boolean mouseScrolled(double x, double y, double h, double v) {
        if (v != 0) tourner(v < 0 ? 1 : -1);
        return true;
    }

    @Override
    public void onClose() {
        if (fermeture >= 0) return;
        fermeture = Dessin.maintenant();
        son(SoundEvents.BOOK_PUT, 1f, 0.9f);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    // ------------------------------------------------------------------ dessin

    @Override
    public void renderBackground(GuiGraphics g, int mx, int my, float pt) {
        // pas de flou : le monde s'assombrit doucement autour du carnet
        float a = fondu();
        g.fill(0, 0, width, height, Dessin.argb(0x07060A, 0.45f * a));
        Dessin.texture(g, Dessin.VIGNETTE, 0, 0, width, height, 0f, 0f, 0f, 0.9f * a);
    }

    private float fondu() {
        long t = Dessin.maintenant();
        float a = Dessin.lisse((t - ouverture) / 250f);
        if (fermeture >= 0) a *= 1f - Dessin.lisse((t - fermeture) / (DUREE_FERMETURE * 1000f));
        return a;
    }

    @Override
    public void render(GuiGraphics g, int mx, int my, float pt) {
        renderBackground(g, mx, my, pt);
        long t = Dessin.maintenant();
        if (fermeture >= 0 && t - fermeture > DUREE_FERMETURE * 1000) {
            Minecraft.getInstance().setScreen(null);
            return;
        }
        if (sens != 0 && t - tourne > DUREE_TOURNE * 1000) {
            vue += sens;
            sens = 0;
            encre = tourne + (long) (DUREE_TOURNE * 1000);
        }
        try {
            if (genre == Genre.CARNET) dessinerCarnet(g, t, mx);
            else dessinerDocument(g, t);
        } catch (Throwable e) {
            AtheriaHud.LOG.error("[HUD] carnet", e);
            Minecraft.getInstance().setScreen(null);
        }
    }

    /** Taille d'une page à l'écran (en pixels d'interface). */
    private float hauteurPage() {
        float h = Math.min(height * 0.84f, width * 0.44f * ph / PW);
        return genre == Genre.DOCUMENT ? Math.min(height * 0.88f, width * 0.6f * ph / PW) : h;
    }

    private void dessinerCarnet(GuiGraphics g, long t, int mx) {
        float gh = hauteurPage(), k = gh / ph, gw = PW * k;
        float cx = width / 2f, y0 = (height - gh) / 2f + 4;
        float a = fondu() * (fermeture >= 0 ? 1f : Dessin.lisse((t - ouverture) / 180f));
        float ouv = Math.min(1f, (t - ouverture) / (DUREE_OUVERTURE * 1000f));
        float ferm = fermeture >= 0 ? Math.min(1f, (t - fermeture) / (DUREE_FERMETURE * 1000f)) : 0f;

        // angle de la couverture : 0 fermée sur la page de droite, PI ouverte à plat à gauche
        double theta = fermeture >= 0 ? (1f - Dessin.lisse(ferm)) * Math.PI : Dessin.lisse((ouv - 0.22f) / 0.78f) * Math.PI;
        float sxGauche = (float) Math.max(0, -Math.cos(theta)), sxCouv = (float) Math.max(0, Math.cos(theta));
        boolean ouvre = fermeture >= 0 || ouv < 1f;
        if (!ouvre) sxGauche = 1f;

        // ombre portée, intérieur du cuir (le cuir déborde de 5 px autour des pages), tranche des pages
        g.fill(Math.round(cx - (gw + 5) * sxGauche + 4), Math.round(y0 - 1), Math.round(cx + gw + 9), Math.round(y0 + gh + 9), Dessin.argb(0x000000, 0.35f * a));
        blitTinte(g, AtheriaHud.rl("textures/gui/couverture_int.png"), cx, y0 - 5, gw + 5, gh + 10, 512, 640, a, 1f);
        if (sxGauche > 0.01f) {
            // (pas de miroir : une échelle négative ferait disparaître la texture)
            blitTinte(g, AtheriaHud.rl("textures/gui/couverture_int.png"), cx - (gw + 5) * sxGauche, y0 - 5, (gw + 5) * sxGauche, gh + 10, 512, 640, a, 0.92f);
        }
        for (int i = 3; i >= 1; i--) g.fill(Math.round(cx), Math.round(y0 + gh + i * 0.7f), Math.round(cx + gw - i), Math.round(y0 + gh + i * 0.7f + 1), Dessin.argb(i % 2 == 0 ? 0xC9B993 : 0xB1A37F, a));

        int gauche = 2 * vue, droite = 2 * vue + 1;
        if (sens > 0) droite = 2 * (vue + 1) + 1;
        if (sens < 0) gauche = 2 * (vue - 1);
        feuille(g, droite, cx, y0, k, 1f, false, a, t, 0f);
        feuille(g, gauche, cx, y0, k, sxGauche, true, a, t, ouvre ? 1f - sxGauche : 0f);

        // feuille qui tourne
        if (sens != 0) {
            float p = Dessin.lisse(Math.min(1f, (t - tourne) / (DUREE_TOURNE * 1000f)));
            float c = (float) Math.cos(p * Math.PI);
            if (sens > 0) {
                if (c > 0) feuille(g, 2 * vue + 1, cx, y0, k, c, false, a, t, 1f - c);
                else feuille(g, 2 * (vue + 1), cx, y0, k, -c, true, a, t, 1f + c);
            } else {
                if (c > 0) feuille(g, 2 * vue, cx, y0, k, c, true, a, t, 1f - c);
                else feuille(g, 2 * (vue - 1) + 1, cx, y0, k, -c, false, a, t, 1f + c);
            }
        }

        // couverture de cuir qui pivote à l'ouverture et à la fermeture
        if (sxCouv > 0.004f) {
            float apparait = 1f;
            float echelle = 0.95f + 0.05f * apparait;
            g.pose().pushPose();
            g.pose().translate(cx, y0 + gh / 2f, 0);
            g.pose().scale(echelle, echelle, 1f);
            g.pose().translate(0, -gh / 2f - 5, 0);
            g.pose().scale(sxCouv, 1f, 1f);
            blitTinte(g, AtheriaHud.rl("textures/gui/couverture.png"), -3, 0, gw + 8, gh + 10, 512, 640, a * apparait, 0.7f + 0.3f * sxCouv);
            g.pose().popPose();
        }

        // repères discrets : flèches à l'encre et numéros de page
        if (!ouvre && fermeture < 0 && sens == 0) {
            boolean dDroite = mx >= cx;
            if (vue + 1 < nbVues()) Dessin.ecrit(g, MAIN_TITRE, "›", cx + gw - 14 * k, y0 + gh - 15 * k, ENCRE, a * (dDroite ? 0.95f : 0.45f), k, false);
            if (vue > 0) Dessin.ecrit(g, MAIN_TITRE, "‹", cx - gw + 8 * k, y0 + gh - 15 * k, ENCRE, a * (!dDroite ? 0.95f : 0.45f), k, false);
        }
    }

    /** Feuille vue de face avec une largeur réduite (sx de 1 à 0) pour la tourne, et un voile d'ombre. */
    private void feuille(GuiGraphics g, int n, float cx, float y0, float k, float sx, boolean gauche, float a, long t, float ombre) {
        if (sx < 0.004f) return;
        float gw = PW * k, gh = ph * k;
        g.pose().pushPose();
        float x = gauche ? cx - gw * sx : cx;
        g.pose().translate(x, y0, 0);
        g.pose().scale(k * sx, k, 1f);
        papier(g, a, 1f - 0.35f * ombre, gauche, n);
        if (n < 0 || n >= pages.size()) {
            g.pose().popPose();
            return;
        }
        // texte : jamais en miroir
        float marge = gauche ? 14f : 17f;
        List<Ligne> lignes = pages.get(n);
        float depuis = (t - encre) / 1000f;
        boolean neuve = sens == 0 && depuis < 3f && n >= 2 * vue && n <= 2 * vue + 1;
        int i = 0;
        boolean aPlat = sx > 0.999f && ombre < 0.001f && sens == 0 && fermeture < 0 && Dessin.maintenant() > encre;
        for (Ligne l : lignes) {
            float al = a * (1f - 0.35f * ombre);
            if (neuve) al *= Dessin.lisse((depuis - (n % 2) * 0.12f - i * 0.045f) / 0.22f);
            if (l.illu() != null) {
                if (al > 0.02f) Illustration.dessiner(g, l.illu(), PW, l.decalage(), l.pas(), al, aPlat);
                i++;
                continue;
            }
            if (al > 0.02f) g.drawString(font, l.texte(), Math.round(marge), Math.round(l.decalage() - 8), Dessin.argb(0xFFFFFF, al), false);
            if (al > 0.02f && l.trait() != 0) souligner(g, marge, l.decalage() + 3.2f, Math.abs(l.trait()), l.trait() < 0, al, n * 31 + i);
            i++;
        }
        // numéro de page en bas, au crayon
        String num = String.valueOf(n + 1);
        float xn = (PW - font.width(Component.literal(num).withStyle(corps()))) / 2f;
        g.drawString(font, Component.literal(num).withStyle(corps().withColor(papier == Papier.KRAFT ? 0x5A4A36 : CRAYON)), Math.round(xn), Math.round(ph - 15f), Dessin.argb(0xFFFFFF, a * 0.8f), false);
        g.pose().popPose();
    }

    private void dessinerDocument(GuiGraphics g, long t) {
        float gh = hauteurPage(), k = gh / ph, gw = PW * k;
        float cx = width / 2f, y0 = (height - gh) / 2f;
        float a = fondu();
        float arrivee = Dessin.lisse((t - ouverture) / 350f);
        float ferm = fermeture >= 0 ? Dessin.lisse((t - fermeture) / (DUREE_FERMETURE * 1000f)) : 0f;
        // la feuille glisse depuis le bas en se redressant
        float dy = (1f - arrivee) * 40f + ferm * 30f, rot = (1f - arrivee) * 6f - 1.2f + ferm * 3f;
        if (sens != 0) {
            float p = Dessin.lisse(Math.min(1f, (t - tourne) / (DUREE_TOURNE * 1000f)));
            // la feuille suivante attend dessous, la feuille courante part sur le côté
            sheet(g, vue + sens, cx, y0, k, gw, gh, 0, -1.2f + 0.8f * sens, a, t, false);
            sheet(g, vue, cx + sens * -p * gw * 1.2f, y0 - p * 6, k, gw, gh, 0, -1.2f - sens * p * 9f, a * (1f - p * p), t, true);
            return;
        }
        sheet(g, vue, cx, y0 + dy, k, gw, gh, 0, rot, a, t, true);
        if (fermeture < 0 && arrivee >= 1f && pages.size() > 1) {
            String s = (vue + 1) + " / " + pages.size();
            Dessin.ecrit(g, Dessin.TEXTE, s, cx, y0 + gh + 6, 0xD8D2C4, a * 0.8f, 1f, true);
        }
    }

    private void sheet(GuiGraphics g, int n, float cx, float y0, float k, float gw, float gh, float dy, float rot, float a, long t, boolean encreNeuve) {
        if (n < 0 || n >= pages.size()) return;
        g.pose().pushPose();
        g.pose().translate(cx, y0 + gh / 2f + dy, 0);
        g.pose().mulPose(Axis.ZP.rotationDegrees(rot));
        g.pose().translate(-gw / 2f, -gh / 2f, 0);
        g.fill(3, 4, Math.round(gw + 3), Math.round(gh + 4), Dessin.argb(0x000000, 0.35f * a));
        g.pose().scale(k, k, 1f);
        papier(g, a, 1f, false, n);

        float depuis = (t - encre) / 1000f;
        int i = 0;
        for (Ligne l : pages.get(n)) {
            float al = a;
            if (encreNeuve && depuis < 3f) al *= Dessin.lisse((depuis - i * 0.035f) / 0.12f); // la machine tape ligne à ligne
            if (al > 0.02f) g.drawString(font, l.texte(), 17, Math.round(l.decalage()), Dessin.argb(0xFFFFFF, al), false);
            i++;
        }
        // tampon rouge sur la dernière feuille d'un document de la PAF
        if (confidentiel && n == pages.size() - 1) {
            float at = Dessin.lisse((depuis - 0.9f) / 0.15f) * a;
            if (at > 0.02f) {
                String tx = "NE PAS COMMUNIQUER";
                float tw = font.width(Component.literal(tx).withStyle(TAMPON));
                g.pose().pushPose();
                g.pose().translate(PW / 2f, ph - 30, 0);
                g.pose().mulPose(Axis.ZP.rotationDegrees(-6f));
                float bw = tw + 10, bh = 14;
                int c = 0xB2241C;
                DA.rect(g, -bw / 2f, -bh / 2f, bw, 1.4f, c, 0.8f * at);
                DA.rect(g, -bw / 2f, bh / 2f - 1.4f, bw, 1.4f, c, 0.8f * at);
                DA.rect(g, -bw / 2f, -bh / 2f, 1.4f, bh, c, 0.8f * at);
                DA.rect(g, bw / 2f - 1.4f, -bh / 2f, 1.4f, bh, c, 0.8f * at);
                g.drawString(font, Component.literal(tx).withStyle(TAMPON), Math.round(-tw / 2f), -4, Dessin.argb(c, 0.85f * at), false);
                g.pose().popPose();
            }
        }
        g.pose().popPose();
    }

    /** Trait de crayon tremblé sous un nom (deux traits rouges sous un titre de partie). */
    private static void souligner(GuiGraphics g, float x, float y, float l, boolean double_, float a, int graine) {
        int c = double_ ? 0x8E2A1E : 0x3A3024;
        float fin = l + 3f + (graine & 3);
        for (int passe = 0; passe < (double_ ? 2 : 1); passe++) {
            float yy = y + passe * 2.1f, depart = x - 1.5f + passe * 2.5f;
            float pente = (((graine >> 2) & 7) - 3.5f) * 0.012f;
            for (float u = 0; u < fin - passe * 4f; u += 0.8f) {
                float o = (float) Math.sin((u + graine) * 0.35f) * 0.35f + u * pente;
                float ep = 0.55f + 0.15f * (float) Math.sin(u * 1.7f + graine);
                DA.rect(g, depart + u, yy + o, 0.9f, ep, c, 0.62f * a);
            }
        }
    }

    /** Coin du bas replié vers l'intérieur : triangle de papier plus clair, ombre portée dessous. */
    private void corne(GuiGraphics g, boolean gauche, float a, float lumiere) {
        float c = 13f;
        int fond = 0x2A1F12;
        for (int i = 0; i < 26; i++) {
            float t = i / 26f, h = c / 26f, y = ph - c + t * c;
            float l = c * t;
            float x1 = gauche ? 0 : PW - l, x2 = gauche ? l : PW;
            // le morceau caché par le pli disparaît (fond de l'écran), puis l'ombre et le rabat
            DA.rect(g, x1, y, x2 - x1, h + 0.05f, fond, 0.85f * a);
            float lr = c * (1 - t);
            float rx1 = gauche ? l : PW - l - lr, rx2 = gauche ? l + lr : PW - l;
            DA.rect(g, gauche ? rx1 : rx1 - 0.8f, y - 0.6f, rx2 - rx1 + 0.8f, h + 0.05f, 0x000000, 0.18f * a);
            DA.rect(g, rx1, y, rx2 - rx1, h + 0.05f, 0xD7BC8E, a * lumiere);
        }
    }

    /** Texture entière étirée sur (x, y, l, h), assombrie par « lumiere ». */
    private static void blitTinte(GuiGraphics g, ResourceLocation t, float x, float y, float l, float h, int tw, int th, float a, float lumiere) {
        if (a <= 0.003f) return;
        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        g.setColor(lumiere, lumiere, lumiere, Math.min(1f, a));
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(l / tw, h / th, 1f);
        g.blit(t, 0, 0, tw, th, 0f, 0f, tw, th, tw, th);
        g.pose().popPose();
        g.setColor(1f, 1f, 1f, 1f);
    }
}
