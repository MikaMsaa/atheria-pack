package fr.atheria.hud;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Style;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.player.Player;
import net.neoforged.neoforge.client.event.RenderGuiLayerEvent;
import net.neoforged.neoforge.client.event.ScreenEvent;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.text.Normalizer;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Dialogues des personnages au style « cinéma », choisi par Mika le 2/12 parmi quatre maquettes : deux bandes noires
 * (en haut, et en bas un fondu qui devient noir), le nom de qui parle en petites capitales ambre, la réplique en
 * sous-titre centré (Newsreader), et les réponses sur une ligne sous le sous-titre, numérotées en ambre, celle choisie
 * soulignée. Beaucoup de réponses passent sur plusieurs lignes, centrées ; une réplique longue rétrécit.
 * Le mod atheria-recit garde tout le reste : caméra, lettres sonores, touches, réseau. Seul le dessin est remplacé ;
 * les zones cliquables des réponses lui sont rendues. Le HUD est caché tant que la boîte est ouverte (rien ne se
 * chevauche). Les noms et rôles affichés viennent de assets/atheria_hud/badges.json, que le pack peut remplacer.
 */
final class Dialogue {
    private Dialogue() {
    }

    private static final String CLASSE = "fr.atheria.recit.client.EcranDialogue";
    private static Class<?> classe;
    private static boolean echec;
    private static Field fNom, fPortrait, fPortraitEntite, fLignes, fChoix, fLigne, fSelection, fAttente, fZones, fMeneur, fNomMeneur;
    private static Method mVisibles, mFinie, mChoixVisibles, mAttenteMeneur, mSon, mActeur, mPnj;
    private static Method lNom, lTexte, lJoueur, cTexte, cStyle;

    private static Screen vu;
    private static long ouverture;
    private static int ligneVue = -1;
    private static long debutLigneVue;
    private static int selVue = -1;
    private static long debutSel;

    private static boolean pret() {
        if (classe != null) return true;
        if (echec) return false;
        try {
            Class<?> c = Class.forName(CLASSE);
            fNom = f(c, "nomPnj");
            fPortrait = f(c, "portrait");
            fPortraitEntite = f(c, "portraitEntite");
            fLignes = f(c, "lignes");
            fChoix = f(c, "choix");
            fLigne = f(c, "ligne");
            fSelection = f(c, "selection");
            fAttente = f(c, "enAttenteServeur");
            fZones = f(c, "zones");
            fMeneur = f(c, "meneur");
            fNomMeneur = f(c, "nomMeneur");
            mVisibles = m(c, "lettresVisibles");
            mFinie = m(c, "ligneFinie");
            mChoixVisibles = m(c, "choixVisibles");
            mAttenteMeneur = m(c, "attenteMeneur");
            mSon = c.getDeclaredMethod("sonLettres", int.class);
            mSon.setAccessible(true);
            mActeur = m(c, "acteur");
            mPnj = m(c, "pnj");
            Class<?> l = Class.forName(CLASSE + "$Ligne"), ch = Class.forName(CLASSE + "$Choix");
            lNom = m(l, "nom");
            lTexte = m(l, "texte");
            lJoueur = m(l, "joueur");
            cTexte = m(ch, "texte");
            cStyle = m(ch, "style");
            classe = c;
            return true;
        } catch (Throwable e) {
            echec = true;
            AtheriaHud.LOG.warn("[HUD] dialogues : boîte du jeu gardée ({})", e.toString());
            return false;
        }
    }

    private static Field f(Class<?> c, String n) throws NoSuchFieldException {
        Field x = c.getDeclaredField(n);
        x.setAccessible(true);
        return x;
    }

    private static Method m(Class<?> c, String n) throws NoSuchMethodException {
        Method x = c.getDeclaredMethod(n);
        x.setAccessible(true);
        return x;
    }

    /** À l'ouverture de la boîte : l'entrée en fondu part de là. */
    static void ouverture(ScreenEvent.Opening ev) {
        Screen s = ev.getNewScreen();
        if (s == null || !s.getClass().getName().equals(CLASSE)) return;
        vu = s;
        ouverture = Dessin.maintenant();
        ligneVue = 0;
        debutLigneVue = ouverture;
        selVue = -1;
    }

    /** Remplace le dessin de la boîte de dialogue. */
    static void rendu(ScreenEvent.Render.Pre ev) {
        Screen s = ev.getScreen();
        if (!s.getClass().getName().equals(CLASSE) || !pret()) return;
        try {
            dessiner(ev.getGuiGraphics(), s, ev.getMouseX(), ev.getMouseY());
            ev.setCanceled(true);
        } catch (Throwable e) {
            echec = true;
            classe = null;
            AtheriaHud.LOG.warn("[HUD] dialogues : retour à la boîte du jeu ({})", e.toString());
        }
    }

    /** Pour la démonstration : ouvre une boîte de dialogue du mod de récit avec cette vue. */
    static void ouvrir(com.google.gson.JsonObject vue) {
        try {
            var k = Class.forName(CLASSE).getDeclaredConstructor(com.google.gson.JsonObject.class);
            k.setAccessible(true);
            Minecraft.getInstance().setScreen((Screen) k.newInstance(vue));
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] dialogues : démonstration impossible ({})", e.toString());
        }
    }

    static boolean estDialogue(Screen s) {
        return s != null && s.getClass().getName().equals(CLASSE);
    }

    /** HUD caché pendant un dialogue : les bandes, le sous-titre et les réponses prennent le haut et le bas de l'écran. */
    static void cacherHud(RenderGuiLayerEvent.Pre ev) {
        Screen s = Minecraft.getInstance().screen;
        if (s != null && classe != null && s.getClass() == classe) ev.setCanceled(true);
    }

    // ---------------------------------------------------------------- badges : factions et rôles
    private record Badge(String nom, String role, int couleur, String objet) {
    }

    private static final int NEUTRE = 0x8A8478;
    private static Map<String, Badge> badges = Map.of();

    /** Clé d'un nom : minuscules, sans accents. */
    private static String cle(String s) {
        return s == null ? "" : Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(java.util.Locale.ROOT).trim();
    }

    private static String txt(JsonObject o, String k) {
        return o != null && o.has(k) && o.get(k).isJsonPrimitive() ? o.get(k).getAsString() : null;
    }

    /** Relit badges.json (à chaque ouverture d'un dialogue : le fichier est petit, et un pack de ressources peut le changer). */
    private static void charger() {
        Map<String, Badge> m = new HashMap<>();
        try {
            var res = Minecraft.getInstance().getResourceManager().getResource(AtheriaHud.rl("badges.json"));
            if (res.isPresent()) {
                try (var r = res.get().openAsReader()) {
                    JsonObject o = JsonParser.parseReader(r).getAsJsonObject();
                    JsonObject f = o.getAsJsonObject("factions"), pnj = o.getAsJsonObject("pnj");
                    if (pnj != null) for (var e : pnj.entrySet()) {
                        JsonObject b = e.getValue().getAsJsonObject();
                        String fac = txt(b, "faction");
                        JsonObject fo = fac != null && f != null && f.has(fac) ? f.getAsJsonObject(fac) : null;
                        int col = NEUTRE;
                        String c = txt(fo, "couleur");
                        if (c != null) col = Integer.parseInt(c.replace("#", ""), 16);
                        String role = txt(b, "role");
                        if (role == null) role = txt(fo, "nom");
                        m.put(cle(e.getKey()), new Badge(txt(b, "nom"), role == null ? "" : role, col, txt(b, "objet")));
                    }
                }
            }
        } catch (Exception err) {
            AtheriaHud.LOG.warn("[HUD] dialogues : badges.json illisible ({})", err.toString());
        }
        badges = m;
    }

    // ---------------------------------------------------------------- mise en page gardée d'une image à l'autre
    private static String miseCle = "";
    private static List<String> rangs = List.of();
    private static float corps = 20;
    private static String locuteurVu;
    private static long debutLocuteur;

    private static final Style TEXTE = DA.SOUS_TITRE, NOM = DA.SOUS_TITRE_GRAS, REPONSE = DA.ARCHIVO_GRAS, AIDE = DA.ARCHIVO;
    private static final float INTER = 1.3f, LARGEUR = 600f, BANDE_HAUT = 52f;
    private static final int AMBRE = 0xE8A33A, JOUEUR = 0xA9C4D6;

    /** Coupe la réplique en lignes de sous-titre ; une réplique longue rétrécit (20, 18, puis 16) pour tenir en 4 lignes. */
    private static void mettreEnPage(String texte, float VW) {
        String k = texte + '|' + Math.round(VW);
        if (k.equals(miseCle)) return;
        miseCle = k;
        float l = Math.min(LARGEUR, VW - 80);
        for (float c : new float[]{20, 18, 16}) {
            corps = c;
            rangs = DA.lignes(TEXTE, texte, l, px(c));
            if (rangs.size() <= 4) return;
        }
        if (rangs.size() > 6) rangs = rangs.subList(0, 6);
    }

    /** Une réponse placée sur une ligne de réponses : son numéro, son texte (coupé si trop long) et sa largeur. */
    private record Place(int index, String texte, float largeur) {
    }

    @SuppressWarnings("unchecked")
    private static void dessiner(GuiGraphics g, Screen s, int mx, int my) throws Exception {
        int W = s.width, H = s.height;
        long t = Dessin.maintenant();
        if (vu != s) {
            vu = s;
            ouverture = t;
            ligneVue = -1;
            selVue = -1;
            locuteurVu = null;
        }
        if (locuteurVu == null) charger();
        // entrée courte (4/12 : la boîte semblait mettre une seconde à s'ouvrir) : bandes en 220 ms, texte lisible tout de suite
        float entree = Dessin.lisse((t - ouverture) / 220f);
        float entreeTexte = Math.min(1f, entree * 3f);

        List<Object> lignes = (List<Object>) fLignes.get(s);
        List<Object> choix = (List<Object>) fChoix.get(s);
        int ligne = Math.min(fLigne.getInt(s), Math.max(0, lignes.size() - 1));
        if (ligne != ligneVue) {
            ligneVue = ligne;
            debutLigneVue = t;
        }
        Object courante = lignes.isEmpty() ? null : lignes.get(ligne);
        boolean joueur = courante != null && (boolean) lJoueur.invoke(courante);
        String texte = courante == null ? "" : (String) lTexte.invoke(courante);
        String nomLigne = courante == null ? null : (String) lNom.invoke(courante);
        String nomPnj = (String) fNom.get(s);
        boolean meneur = fMeneur.getBoolean(s);
        String nomMeneur = (String) fNomMeneur.get(s);
        int vis = Math.min(texte.length(), (int) mVisibles.invoke(s));
        mSon.invoke(s, vis);
        boolean finie = (boolean) mFinie.invoke(s);
        boolean choixVisibles = (boolean) mChoixVisibles.invoke(s);
        boolean attente = fAttente.getBoolean(s);
        boolean attenteMeneur = (boolean) mAttenteMeneur.invoke(s);

        // l'écran de référence fait 540 de haut ; la largeur suit la fenêtre
        float S = H / 540f, VW = W / S, VH = 540f, CX = VW / 2f;

        // ------------------------------------------------------------ qui parle
        String nom, role;
        int couleurNom;
        if (joueur) {
            Entity a = (Entity) mActeur.invoke(s);
            Player pj = a instanceof Player p ? p : Minecraft.getInstance().player;
            nom = pj == null ? "Toi" : pj.getGameProfile().getName();
            role = "";
            couleurNom = JOUEUR;
        } else {
            boolean autre = nomLigne != null && !nomLigne.isEmpty() && !cle(nomLigne).equals(cle(nomPnj));
            String n = autre ? nomLigne : nomPnj == null ? "" : nomPnj;
            Badge b = badges.get(cle(n));
            nom = b != null && b.nom != null ? b.nom : n;
            role = b != null ? b.role : "";
            couleurNom = AMBRE;
        }
        String locuteur = (joueur ? "j:" : "p:") + nom;
        if (!locuteur.equals(locuteurVu)) {
            locuteurVu = locuteur;
            debutLocuteur = t;
        }
        float an = Dessin.lisse((t - debutLocuteur) / 200f) * entreeTexte;

        // ------------------------------------------------------------ les réponses, placées d'abord (elles fixent le bas)
        boolean avecChoix = choixVisibles && !choix.isEmpty();
        float ec = px(12), ecart = 34, hRang = 22, lMax = Math.min(VW - 80, 820), lUne = Math.min(lMax, 520);
        List<List<Place>> rangsChoix = new java.util.ArrayList<>();
        if (avecChoix) {
            List<Place> rang = new java.util.ArrayList<>();
            float lr = 0;
            for (int i = 0; i < choix.size(); i++) {
                String c = (String) cTexte.invoke(choix.get(i));
                if (DA.l(REPONSE, c) * ec > lUne) {
                    while (c.length() > 1 && DA.l(REPONSE, c + "…") * ec > lUne) c = c.substring(0, c.length() - 1);
                    c = c.trim() + "…";
                }
                float li = 16 + DA.l(REPONSE, c) * ec; // le numéro (16) puis le texte
                if (!rang.isEmpty() && lr + ecart + li > lMax) {
                    rangsChoix.add(rang);
                    rang = new java.util.ArrayList<>();
                    lr = 0;
                }
                lr += (rang.isEmpty() ? 0 : ecart) + li;
                rang.add(new Place(i, c, li));
            }
            if (!rang.isEmpty()) rangsChoix.add(rang);
        }
        float hautChoix = VH - 26 - rangsChoix.size() * hRang;

        // ------------------------------------------------------------ le sous-titre, au-dessus des réponses
        mettreEnPage(texte, VW);
        float pas = corps * INTER, e = px(corps);
        float basTexte = avecChoix ? hautChoix - 16 : VH - 44;
        float yT = basTexte - rangs.size() * pas;
        float yNom = yT - 20;

        // ------------------------------------------------------------ les bandes noires
        DA.rect(g, 0, 0, W, BANDE_HAUT * entree * S, 0x000000, 1f);
        float debutFondu = Math.min(VH - 170, yNom - 34), plein = Math.min(VH - 118, yNom - 8);
        int noir = Dessin.argb(0x000000, 0.94f * entree);
        g.fillGradient(0, Math.round(debutFondu * S), W, Math.round(plein * S), 0x00000000, noir);
        g.fill(0, Math.round(plein * S), W, H, noir);

        g.pose().pushPose();
        g.pose().scale(S, S, 1f);

        // le nom, en petites capitales espacées, entre deux tirets : « — E N I Y · M A R C H É  G R I S — »
        String tete = Dessin.espace(nom.toUpperCase(java.util.Locale.FRENCH)).replace("   ", "  ");
        if (!role.isEmpty()) tete += "   ·   " + Dessin.espace(role.toUpperCase(java.util.Locale.FRENCH)).replace("   ", "  ");
        float en = px(11), lt = DA.l(NOM, tete) * en;
        DA.t(g, NOM, tete, CX, yNom, couleurNom, an, en, 0.5f);
        DA.rect(g, CX - lt / 2f - 28, yNom + 6, 16, 1, couleurNom, 0.8f * an);
        DA.rect(g, CX + lt / 2f + 12, yNom + 6, 16, 1, couleurNom, 0.8f * an);

        // la réplique, centrée ; les lettres apparaissent à leur place définitive (la ligne ne glisse pas pendant la frappe)
        int reste = vis;
        float cx = CX, cy = yT;
        for (int i = 0; i < rangs.size(); i++) {
            if (reste <= 0) break;
            String r = rangs.get(i);
            String partie = r.length() > reste ? r.substring(0, reste) : r;
            float x0 = CX - DA.l(TEXTE, r) * e / 2f, y = yT + i * pas;
            ombre(g, TEXTE, partie, x0, y, 0xFFFFFF, entreeTexte, e, 0);
            cx = x0 + DA.l(TEXTE, partie) * e;
            cy = y;
            reste -= r.length() + 1;
        }
        // le curseur ambre : plein pendant la frappe, il bat quand la suite attend
        boolean suite = finie && !attente && !choixVisibles && !(attenteMeneur && choix.isEmpty());
        if (!finie || (suite && (t / 480) % 2 == 0)) DA.rect(g, cx + 3, cy + corps * 0.18f, 1.5f, corps * 0.86f, AMBRE, entree);

        // la ligne d'aide, discrète, tout en bas
        String aide = "";
        int couleurAide = 0x8E887E;
        if ((attenteMeneur && choix.isEmpty()) || (choixVisibles && !meneur)) {
            aide = nomMeneur + " choisit…";
            couleurAide = AMBRE;
        } else if (!choixVisibles && !attente) aide = "Espace : suite";
        if (!aide.isEmpty()) DA.t(g, AIDE, aide.toUpperCase(java.util.Locale.FRENCH), CX, VH - 20, couleurAide, entree * 0.9f, px(10), 0.5f);

        // ------------------------------------------------------------ les réponses
        List<int[]> zones = (List<int[]>) fZones.get(s);
        zones.clear();
        if (avecChoix) {
            int sel = fSelection.getInt(s);
            if (sel != selVue) {
                selVue = sel;
                debutSel = t;
            }
            for (int r = 0; r < rangsChoix.size(); r++) {
                List<Place> rang = rangsChoix.get(r);
                float lr = ecart * (rang.size() - 1);
                for (Place p : rang) lr += p.largeur;
                float x = CX - lr / 2f, y = hautChoix + r * hRang;
                for (Place p : rang) {
                    int i = p.index;
                    float ai = Dessin.lisse((t - debutLigneVue - 120 - i * 70) / 260f) * entree;
                    boolean actif = meneur && i == sel;
                    String style = (String) cStyle.invoke(choix.get(i));
                    int col = !meneur ? 0x8C877E : actif ? 0xFFFFFF : "accepter".equals(style) ? 0xB9D6AE : "refuser".equals(style) ? 0xE0A89D : 0xBDBAB3;
                    if (choix.size() <= 9) DA.t(g, REPONSE, String.valueOf(i + 1), x, y, meneur ? AMBRE : 0x8C877E, ai, ec, 0);
                    DA.t(g, REPONSE, p.texte, x + 16, y, col, ai, ec, 0);
                    if (actif) DA.rect(g, x + 16, y + 15, (p.largeur - 16) * Dessin.lisse((t - debutSel) / 180f), 1.5f, AMBRE, ai);
                    zones.add(new int[]{Math.round((x - 6) * S), Math.round((y - 4) * S), Math.round((x + p.largeur + 6) * S), Math.round((y + hRang - 4) * S)});
                    x += p.largeur + ecart;
                }
            }
        }
        g.pose().popPose();
    }

    private static float px(float css) {
        return css / 11.5f;
    }

    /** Texte de la réplique : ombre portée épaisse pour rester lisible sur n'importe quelle image. */
    private static void ombre(GuiGraphics g, Style st, String s, float x, float y, int rgb, float a, float e, float ancre) {
        if (a < 0.03f) return;
        for (float[] o : new float[][]{{-1.2f, 0}, {1.2f, 0}, {0, -1.2f}, {0, 1.2f}}) DA.t(g, st, s, x + o[0], y + o[1] + 1, 0x000000, a * 0.35f, e, ancre);
        DA.t(g, st, s, x, y + 2, 0x000000, a * 0.8f, e, ancre);
        DA.t(g, st, s, x, y, rgb, a, e, ancre);
    }
}
