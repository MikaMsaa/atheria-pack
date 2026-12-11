package fr.atheria.hud;

import io.netty.buffer.ByteBuf;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ChatScreen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvents;
import net.neoforged.fml.ModList;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;

/**
 * Étape 6 (Mika 24/11) : titres d'entrée en image, à la manière de Visual Traveler's Titles. Le mod serveur atheria-ile
 * envoie le paquet « atheria_ile:titre_lieu » aux clients qui le connaissent, sinon un /title vanilla (les gros titres
 * « bugués »). Ce mod client déclare le même paquet : le serveur envoie alors le titre en image au lieu du /title.
 * Une bande d'encre au pinceau se dessine, l'emblème du lieu (ville, région, lieu-dit) apparaît, le nom se resserre.
 */
final class Titres {
    private Titres() {
    }

    /** Même format que fr.atheria.ile.ReseauIle.TitreLieu (version de canal « 2 »). */
    record Lieu(String titre, String sousTitre, int genre, int style, int couleurTitre, int couleurTraits, String ornement) implements CustomPacketPayload {
        static final Type<Lieu> TYPE = new Type<>(ResourceLocation.fromNamespaceAndPath("atheria_ile", "titre_lieu"));
        static final StreamCodec<ByteBuf, Lieu> CODEC = StreamCodec.of((b, t) -> {
            ByteBufCodecs.STRING_UTF8.encode(b, t.titre());
            ByteBufCodecs.STRING_UTF8.encode(b, t.sousTitre());
            ByteBufCodecs.VAR_INT.encode(b, t.genre());
            ByteBufCodecs.VAR_INT.encode(b, t.style());
            ByteBufCodecs.INT.encode(b, t.couleurTitre());
            ByteBufCodecs.INT.encode(b, t.couleurTraits());
            ByteBufCodecs.STRING_UTF8.encode(b, t.ornement());
        }, b -> new Lieu(ByteBufCodecs.STRING_UTF8.decode(b), ByteBufCodecs.STRING_UTF8.decode(b), ByteBufCodecs.VAR_INT.decode(b),
                ByteBufCodecs.VAR_INT.decode(b), ByteBufCodecs.INT.decode(b), ByteBufCodecs.INT.decode(b), ByteBufCodecs.STRING_UTF8.decode(b)));

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    static void canal(RegisterPayloadHandlersEvent ev) {
        // si le mod de l'île est aussi installé côté client, c'est lui qui déclare le paquet (et l'affiche)
        if (ModList.get().isLoaded("atheria_ile")) return;
        ev.registrar("2").optional().playToClient(Lieu.TYPE, Lieu.CODEC, (t, ctx) -> ctx.enqueueWork(() -> montrer(t)));
    }

    static final ResourceLocation PINCEAU = AtheriaHud.rl("textures/gui/pinceau.png");
    private static final ResourceLocation[] EMBLEMES = {AtheriaHud.rl("textures/gui/embleme_region.png"),
            AtheriaHud.rl("textures/gui/embleme_ville.png"), AtheriaHud.rl("textures/gui/embleme_lieu.png")};

    private static Lieu courant;
    private static long debut, dernier;
    private static final float DUREE = 5.2f;

    static void montrer(Lieu t) {
        if (t == null || t.titre() == null || t.titre().isBlank()) return;
        courant = t;
        debut = Dessin.maintenant();
        Minecraft.getInstance().getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.BOOK_PAGE_TURN, 0.6f, 0.5f));
    }

    static void tout() {
        courant = null;
    }

    static boolean actif() {
        return courant != null;
    }

    static void tick() {
        long t = Dessin.maintenant();
        long dt = dernier == 0 ? 0 : t - dernier;
        dernier = t;
        Minecraft mc = Minecraft.getInstance();
        if (courant != null && (mc.screen != null && !(mc.screen instanceof ChatScreen) || Disposition.alerteAuCentre() || Disposition.banniereAuCentre() || Cycle.actif())) debut += dt;
        if (courant != null && (t - debut) / 1000f > DUREE + 1.2f) courant = null;
    }

    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (courant == null || mc.player == null || mc.options.hideGui) return;
        if (mc.screen != null && !(mc.screen instanceof ChatScreen)) return;
        if (Disposition.alerteAuCentre() || Disposition.banniereAuCentre() || Cycle.actif()) return; // un seul affichage au centre
        try {
            Disposition.debutCentre(g, Disposition.hautCentre() + 4, 100);
            dessinerTitre(g);
            Disposition.finCentre(g);
        } catch (Throwable e) {
            Disposition.finCentre(g);
            AtheriaHud.LOG.warn("[HUD] titre d'entrée : {}", e.toString());
            courant = null;
        }
    }

    private static float[] rgb(int c) {
        return new float[]{(c >> 16 & 255) / 255f, (c >> 8 & 255) / 255f, (c & 255) / 255f};
    }

    private static void dessinerTitre(GuiGraphics g) {
        long t = Dessin.maintenant();
        float age = (t - debut) / 1000f;
        float sortie = 1f - Dessin.lisse((age - DUREE) / 1.1f);
        if (sortie <= 0.01f) return;
        int L = g.guiWidth(), H = g.guiHeight();
        Lieux.Design dz = Lieux.design(courant.titre());
        int ct = dz != null ? dz.titre() : (courant.couleurTitre() & 0xFFFFFF) == 0 ? 0xF4EFE4 : courant.couleurTitre() & 0xFFFFFF;
        int cl = dz != null ? dz.accent() : (courant.couleurTraits() & 0xFFFFFF) == 0 ? Dessin.AMBRE : courant.couleurTraits() & 0xFFFFFF;
        boolean coin = false; // le coin en bas à gauche est celui du chat : toujours au centre
        String titre = courant.titre();
        String sous = courant.sousTitre() == null ? "" : courant.sousTitre();
        float e = coin ? 1.15f : 1.6f;
        // le nom se resserre en apparaissant : les lettres arrivent espacées puis se rapprochent
        float serre = Dessin.lisse((age - 0.35f) / 1.3f);
        float lt = Dessin.largeur(Dessin.TITRE, titre) * e;
        float bw = Math.max(lt + 140, 230), bh = 54;
        float cx = coin ? 8 + bw / 2 : L / 2f;
        // sous la silhouette de First Aid (en haut au centre)
        float y = Disposition.hautCentre() + 50;

        // bande d'encre au pinceau qui se dessine de gauche à droite
        float bande = Dessin.lisse(age / 0.75f);
        float bx = cx - bw / 2;
        g.enableScissor(Math.round(bx), Math.round(y - 44), Math.round(bx + bw * bande), Math.round(y + 54));
        float[] tb = dz != null ? rgb(dz.teinte()) : new float[]{0.035f, 0.03f, 0.028f};
        var fond = dz != null ? dz.bande() : Lieux.Bande.PINCEAU;
        float ab = fond == Lieux.Bande.BRUME ? 0.95f : fond == Lieux.Bande.PLAQUE ? 0.82f : 0.78f;
        float bh2 = fond == Lieux.Bande.BRUME ? bh * 1.6f : fond == Lieux.Bande.PINCEAU ? bh : 92;
        Dessin.texture(g, fond.texture, bx, y + 5 - bh2 / 2, bw, bh2, tb[0], tb[1], tb[2], ab * sortie);
        g.disableScissor();
        if (dz != null) particules(g, dz.particules(), cl, bx, y - bh / 2, bw, bh, age, sortie);

        // emblème du lieu, au-dessus du nom
        float ae = Dessin.lisse((age - 0.2f) / 0.6f) * sortie;
        float[] c = rgb(cl);
        int genre = Math.max(0, Math.min(2, courant.genre()));
        float te = 30 + (1f - Dessin.lisse((age - 0.2f) / 0.6f)) * 6;
        var em = dz != null ? dz.embleme() : EMBLEMES[genre];
        // ombre douce sous l'emblème : il reste lisible sur un ciel clair ou la neige
        Dessin.texture(g, em, cx - te / 2 + 1, y - 30f - te / 2, te, te, 0f, 0f, 0f, 0.55f * ae);
        Dessin.texture(g, em, cx - te / 2, y - 31f - te / 2, te, te, c[0], c[1], c[2], 0.95f * ae);

        // filets de part et d'autre de l'emblème
        float tr = Dessin.lisse((age - 0.4f) / 0.8f) * sortie;
        float lf = (lt / 2 + 10) * tr;
        g.fill(Math.round(cx - 21 - lf), Math.round(y - 25), Math.round(cx - 21), Math.round(y - 24), Dessin.argb(cl, 0.8f * tr));
        g.fill(Math.round(cx + 21), Math.round(y - 25), Math.round(cx + 21 + lf), Math.round(y - 24), Dessin.argb(cl, 0.8f * tr));

        // le nom
        float an = Dessin.lisse((age - 0.35f) / 0.7f) * sortie;
        nomEspace(g, titre, cx, y - 9, ct, an, e, (1f - serre) * 5f);

        // sous-titre espacé, avec l'ornement
        if (!sous.isEmpty()) {
            float as = Dessin.lisse((age - 0.9f) / 0.7f) * sortie;
            String orn = courant.ornement() == null || courant.ornement().isEmpty() || courant.ornement().equals("aucun") ? "" : courant.ornement();
            String s = Dessin.espace(sous.toUpperCase());
            if (!orn.isEmpty()) s = orn + "   " + s + "   " + orn;
            Dessin.ecrit(g, Dessin.TEXTE, s, cx, y + 12, cl, as, 0.8f, true);
        }
    }

    /** Nom centré, lettre par lettre, avec un espacement supplémentaire « ecart » (en pixels avant échelle) qui se résorbe. */
    private static void nomEspace(GuiGraphics g, String s, float cx, float y, int rgb, float a, float e, float ecart) {
        int[] cps = s.codePoints().toArray();
        float total = 0;
        float[] w = new float[cps.length];
        for (int i = 0; i < cps.length; i++) {
            w[i] = Dessin.largeur(Dessin.TITRE, new String(Character.toChars(cps[i])));
            total += w[i] + (i < cps.length - 1 ? ecart : 0);
        }
        float x = cx - total * e / 2;
        for (int i = 0; i < cps.length; i++) {
            Dessin.ecrit(g, Dessin.TITRE, new String(Character.toChars(cps[i])), x, y, rgb, a, e, false);
            x += (w[i] + ecart) * e;
        }
    }

    /** Particules propres au lieu, dans la bande : cendres, neige, spores, feuilles, braises, embruns, poussière, lucioles. */
    private static void particules(GuiGraphics g, Lieux.Particules p, int accent, float x, float y, float w, float h, float age, float sortie) {
        if (p == Lieux.Particules.AUCUNE) return;
        float a0 = Dessin.lisse((age - 0.5f) / 0.8f) * sortie;
        if (a0 <= 0.01f) return;
        int n = 22;
        for (int i = 0; i < n; i++) {
            // position de départ pseudo-aléatoire, fixe pour chaque particule
            float u = (float) ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1, v = (float) ((Math.sin(i * 78.233) * 12543.123) % 1 + 1) % 1;
            float ph = (float) ((Math.sin(i * 3.7) * 9631.7) % 1 + 1) % 1;
            float px = x + u * w, py = y + v * h, taille = 1f, al = 0.6f;
            int c = accent;
            switch (p) {
                case CENDRES -> { py = y + ((v + age * 0.06f) % 1f) * h; px += (float) Math.sin(age * 0.8 + i) * 4; c = 0xB0B0B0; }
                case NEIGE -> { py = y + ((v + age * 0.09f) % 1f) * h; px += (float) Math.sin(age * 1.3 + i) * 3; c = 0xFFFFFF; al = 0.8f; }
                case SPORES -> { py = y + ((v - age * 0.04f) % 1f + 1f) % 1f * h; px += (float) Math.sin(age * 0.9 + i * 2) * 5; taille = 1.5f; }
                case FEUILLES -> { px = x + ((u + age * 0.05f) % 1f) * w; py += (float) Math.sin(age * 1.6 + i) * 3; taille = 1.5f; al = 0.55f; }
                case BRAISES -> { py = y + ((v - age * 0.12f) % 1f + 1f) % 1f * h; px += (float) Math.sin(age * 2 + i) * 2; c = 0xFFA040; al = 0.5f + 0.5f * (float) Math.abs(Math.sin(age * 6 + i)); }
                case EMBRUNS -> { px = x + ((u + age * 0.08f) % 1f) * w; py += (float) Math.sin(age * 2.2 + i) * 2; c = 0xE8F4F8; al = 0.5f; }
                case POUSSIERE -> { px = x + ((u + age * 0.035f) % 1f) * w; py += (float) Math.sin(age + i) * 2; al = 0.45f; }
                case LUCIOLES -> { px += (float) Math.sin(age * 0.7 + i) * 6; py += (float) Math.cos(age * 0.6 + i * 1.3) * 4; c = 0xE8F080; al = 0.2f + 0.8f * Math.max(0f, (float) Math.sin(age * 2.5 + ph * 6.28)); taille = 1.5f; }
                default -> { }
            }
            // les particules s'estompent vers les bords de la bande
            float bord = Math.min(1f, Math.min((px - x) / 30f, (x + w - px) / 30f));
            float a = a0 * al * Math.max(0f, bord);
            if (a <= 0.02f) continue;
            g.fill(Math.round(px), Math.round(py), Math.round(px + taille), Math.round(py + taille), Dessin.argb(c, a));
        }
    }
}
