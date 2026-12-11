package fr.atheria.hud;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Gui;
import net.minecraft.client.gui.components.BossHealthOverlay;
import net.minecraft.client.gui.components.ChatComponent;
import net.minecraft.client.GuiMessage;

import java.lang.reflect.Field;
import java.util.List;
import java.util.Map;

/**
 * Règle de Mika (24/11) : aucun élément du HUD ne doit en chevaucher un autre, ceux du jeu de base et des autres mods
 * compris. Toutes les positions du mod passent par ici. Zones occupées par les autres :
 * <ul>
 * <li>haut à gauche : mini-carte de Xaero (réservée jusqu'à 40 % de la hauteur) ;</li>
 * <li>haut au centre : barres de boss, infobulle de Jade ;</li>
 * <li>haut à droite : effets (2 rangées), silhouette de First Aid (config : sous les effets), notifications ;</li>
 * <li>bas à gauche : chat (lignes récentes, ou tout le chat quand il est ouvert) ;</li>
 * <li>autour du viseur : repères de bruit (cercle de Bruit.PORTEE, 41 px) ;</li>
 * <li>bas au centre : barre d'objets, main gauche, vie/armure/faim/soif (leftHeight/rightHeight), barre d'action,
 * nom de l'objet tenu ;</li>
 * <li>bas à droite : sous-titres (s'ils sont activés) ;</li>
 * <li>au volant d'un véhicule MTS : tableau de bord de 400 × 72 px au ras du bas, au centre, à la place de la barre
 * d'objets.</li>
 * </ul>
 * Au centre, un seul affichage à la fois : alerte, puis bannière, puis titre d'entrée (les autres attendent).
 */
final class Disposition {
    private Disposition() {
    }

    // ------------------------------------------------------------------ lecture des zones du jeu
    private static Field champ(Class<?> c, String nom) {
        try {
            Field f = c.getDeclaredField(nom);
            f.setAccessible(true);
            return f;
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] disposition : champ {}.{} introuvable", c.getSimpleName(), nom);
            return null;
        }
    }

    private static final Field BOSS = champ(BossHealthOverlay.class, "events");
    private static final Field LIGNES = champ(ChatComponent.class, "trimmedMessages");
    private static final Field ACTION = champ(Gui.class, "overlayMessageTime");
    private static final Field OBJET = champ(Gui.class, "toolHighlightTimer");
    private static final Field ACTION_TEXTE = champ(Gui.class, "overlayMessageString");
    private static final Field OBJET_PILE = champ(Gui.class, "lastToolHighlight");
    private static final Field TOASTS = champ(net.minecraft.client.gui.components.toasts.ToastComponent.class, "occupiedSlots");

    /** Bas des notifications du jeu en haut à droite (succès, quêtes, recettes) : 32 px par case occupée. */
    static float toastsBas() {
        try {
            return TOASTS == null ? 0 : ((java.util.BitSet) TOASTS.get(Minecraft.getInstance().getToasts())).length() * 32;
        } catch (Throwable e) {
            return 0;
        }
    }

    static int barresBoss() {
        try {
            return BOSS == null ? 0 : ((Map<?, ?>) BOSS.get(Minecraft.getInstance().gui.getBossOverlay())).size();
        } catch (Throwable e) {
            return 0;
        }
    }

    private static int entier(Field f) {
        try {
            return f == null ? 0 : f.getInt(Minecraft.getInstance().gui);
        } catch (Throwable e) {
            return 0;
        }
    }

    /** Haut de la colonne du centre : sous les barres de boss et l'infobulle de Jade. */
    static float hautCentre() {
        int n = barresBoss();
        // Jade : une infobulle d'environ 40 px de haut ; chaque barre de boss : 19 px
        return Math.max(52, 12 + 19 * n + 44);
    }

    /**
     * Bas de la colonne du centre : au-dessus du viseur et des repères de bruit qui l'entourent (les blocs du centre sont
     * réduits pour finir au-dessus).
     */
    static float finCentre(int H) {
        return H / 2f - Bruit.PORTEE - 3;
    }

    /** Haut de la colonne de droite (radio, cartes) : sous l'objectif de quête, qui est en tête de colonne. */
    static float hautDroite(int H) {
        return baseDroite(H) + Quete.hauteur();
    }

    /** Tête de la colonne de droite (objectif de quête) : sous les effets et la silhouette de First Aid. */
    static float baseDroite(int H) {
        var p = Minecraft.getInstance().player;
        float effets = p != null && !p.getActiveEffects().isEmpty() ? 52 : 0;
        // silhouette de First Aid en haut à droite, décalée sous les effets (config firstaid-client yOffset = 52) : ~40 px
        float firstAid = 52 + 42;
        // et sous la colonne du centre (bannières, titres), qui s'arrête au-dessus du viseur
        // et sous les notifications du jeu (succès, quêtes terminées) tant qu'elles sont là
        return Math.max(Math.max(Math.max(Math.max(H * 0.30f, effets + 8), firstAid + 8), finCentre(H)), toastsBas() + 6);
    }

    /** Haut de la colonne de gauche (notes du carnet) : sous la mini-carte de Xaero. */
    static float hautGauche(int H) {
        return Math.max(Math.max(H * 0.40f, 96), finCentre(H));
    }

    /** Rectangle du chat visible en bas à gauche : {droite, haut} ; haut = H si rien n'est affiché. */
    static float[] chat(int H) {
        Minecraft mc = Minecraft.getInstance();
        ChatComponent c = mc.gui.getChat();
        double e = c.getScale();
        float droite = (float) Math.ceil(c.getWidth() * e) + 8 + (CHAT_HEADS ? 10 : 0);
        int lignes;
        if (c.isChatFocused()) lignes = c.getLinesPerPage();
        else {
            lignes = 0;
            try {
                @SuppressWarnings("unchecked") List<GuiMessage.Line> l = LIGNES == null ? List.of() : (List<GuiMessage.Line>) LIGNES.get(c);
                int maintenant = mc.gui.getGuiTicks();
                for (GuiMessage.Line m : l) {
                    if (maintenant - m.addedTime() < 200) lignes++;
                    else break; // les plus récentes d'abord
                }
            } catch (Throwable x) {
                lignes = 0;
            }
            lignes = Math.min(lignes, c.getLinesPerPage());
        }
        if (lignes == 0 || mc.options.chatVisibility().get() == net.minecraft.world.entity.player.ChatVisiblity.HIDDEN) return new float[]{0, H};
        float ligne = (float) (9 * (mc.options.chatLineSpacing().get() + 1.0) * e);
        return new float[]{droite, basChat(H) - lignes * ligne - 4};
    }

    /**
     * Bas du chat. Il reste à sa place d'origine (40 px au-dessus du bas, Mika 1/12 : « je préférais son emplacement par
     * défaut ») ; il n'est remonté qu'au volant d'un véhicule MTS, juste au-dessus du tableau de bord. Les affichages du
     * coin en bas à gauche (touches de conduite, détecteur) tiennent dessous, sur une ou deux rangées.
     */
    static float basChat(int H) {
        return posChat(H);
    }

    private static int posChat(int H) {
        int y = H - 40;
        if (mtsLargeur(Minecraft.getInstance().getWindow().getGuiScaledWidth()) > 0) y = Math.min(y, H - MTS_HAUT - 6);
        return y;
    }

    /** Chat Heads ajoute la tête du joueur (8 px + marge) devant chaque ligne. */
    static final boolean CHAT_HEADS = net.neoforged.fml.ModList.get().isLoaded("chat_heads");
    private static double largeurVoulue = -1;
    private static int dernierL = -1;

    /**
     * Le chat garde sa place, mais sa largeur s'arrête avant la barre d'objets (main gauche comprise) : le nom de l'objet
     * tenu, la barre d'action et les icônes d'action restent à leur place d'origine sans passer sur ses lignes. Réglé à
     * chaque changement de taille de fenêtre, sans jamais élargir au-delà du réglage du joueur.
     */
    static void largeurChat() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.getWindow() == null) return;
        int L = mc.getWindow().getGuiScaledWidth();
        var opt = mc.options.chatWidth();
        if (largeurVoulue < 0) largeurVoulue = opt.get();
        if (L == dernierL) return;
        dernierL = L;
        double e = mc.options.chatScale().get();
        float maxDroite = L / 2f - 91 - 32;
        double px = (maxDroite - 8 - (CHAT_HEADS ? 10 : 0)) / Math.max(0.1, e);
        double v = Math.max(0, Math.min(largeurVoulue, (px - 40) / 280.0));
        if (Math.abs(opt.get() - v) > 0.004) {
            opt.set(v);
            mc.gui.getChat().rescaleChat();
        }
    }

    static void chatRemonte(net.neoforged.neoforge.client.event.CustomizeGuiOverlayEvent.Chat ev) {
        int H = ev.getWindow().getGuiScaledHeight();
        ev.setPosY(Math.min(ev.getPosY(), posChat(H)));
    }

    /** Bas de la zone libre au-dessus de la barre d'objets, de la vie, de la faim, de la barre d'action et du nom de l'objet. */
    static float basCentre(int H) {
        Gui g = Minecraft.getInstance().gui;
        int cotes = Math.max(g.leftHeight, g.rightHeight);
        float bas = H - Math.max(cotes, 39) - 2;
        // barre d'action (H-68) et nom de l'objet tenu (au-dessus des barres) : toujours laissés libres
        bas = Math.min(bas, H - 80);
        if (entier(OBJET) > 0) bas = Math.min(bas, H - Math.max(cotes, 59) - 14);
        // au volant : au-dessus du tableau de bord MTS et de la barre d'action remontée au-dessus de lui
        if (mtsLargeur(Minecraft.getInstance().getWindow().getGuiScaledWidth()) > 0) bas = Math.min(bas, H - MTS_HAUT - 24);
        return bas;
    }

    // ------------------------------------------------------------------ tableau de bord des véhicules MTS
    /** Hauteur du tableau de bord MTS (demi-HUD, réglage du pack), posé au ras du bas, au centre. */
    static final int MTS_HAUT = 72;

    /**
     * Largeur du tableau de bord MTS (400 px au centre, au ras du bas) quand le joueur est assis dans un véhicule MTS,
     * 0 sinon. La barre d'objets est alors cachée par MTS : ce panneau prend sa place.
     */
    static int mtsLargeur(int L) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.options.hideGui) return 0;
        var v = mc.player.getVehicle();
        if (v == null) return 0;
        var id = net.minecraft.core.registries.BuiltInRegistries.ENTITY_TYPE.getKey(v.getType());
        if (id == null || !"mts".equals(id.getNamespace())) return 0;
        return Math.min(400, L);
    }

    /**
     * Le chat reste à sa place d'origine. Quand il a des lignes, ce qui passe au-dessus de la barre d'objets au centre
     * (nom de l'objet tenu, barre d'action du jeu, icône d'action d'Atheria) est remonté d'un seul bloc juste au-dessus
     * de ses lignes, dans le même ordre : rien ne se chevauche et rien ne part dans la colonne de droite. Rend le
     * décalage vertical (négatif ou 0).
     */
    static float leveeChat(int L, int H) {
        float[] c = chat(H);
        if (c[1] >= H || c[0] < L / 2f - 110) return 0;
        // bas du bloc : le nom de l'objet (H - 59 en survie, 14 px plus bas sans barres de vie en créatif), 9 px de haut
        var gm = Minecraft.getInstance().gameMode;
        float basNom = H - 59 + (gm != null && !gm.canHurtPlayer() ? 14 : 0) + 10;
        return Math.min(0, c[1] - 3 - basNom);
    }

    /** La barre d'action du jeu (H - 68) tombe dans le haut du tableau de bord MTS : elle est remontée au-dessus. */
    private static boolean actionRemontee;
    private static boolean objetDecale;

    static void actionAvant(net.neoforged.neoforge.client.event.RenderGuiLayerEvent.Pre ev) {
        var nom = ev.getName();
        var g = ev.getGuiGraphics();
        int L = g.guiWidth(), H = g.guiHeight();
        var font = Minecraft.getInstance().font;
        if (net.neoforged.neoforge.client.gui.VanillaGuiLayers.SELECTED_ITEM_NAME.equals(nom)) {
            float w = 0;
            try {
                var it = (net.minecraft.world.item.ItemStack) OBJET_PILE.get(Minecraft.getInstance().gui);
                if (it != null && !it.isEmpty()) w = font.width(it.getHoverName()) + 8;
            } catch (Throwable e) { w = 0; }
            float dy = 0; // le nom de l'objet reste à sa place d'origine (Mika 1/12) : c'est le chat qui s'arrête avant
            objetDecale = dy < 0;
            if (objetDecale) { g.pose().pushPose(); g.pose().translate(0, dy, 0); }
            return;
        }
        if (!net.neoforged.neoforge.client.gui.VanillaGuiLayers.OVERLAY_MESSAGE.equals(nom)) return;
        boolean mts = mtsLargeur(L) > 0;
        float dy = mts ? -(MTS_HAUT - 68 + 14) : 0;
        float w = 0;
        try {
            var c = (net.minecraft.network.chat.Component) ACTION_TEXTE.get(Minecraft.getInstance().gui);
            if (c != null) w = font.width(c) + 8;
        } catch (Throwable e) { w = 0; }
        float lc = 0;
        actionRemontee = mts || lc < 0;
        if (!actionRemontee) return;
        g.pose().pushPose();
        g.pose().translate(0, dy + lc, 0);
    }

    static void actionApres(net.neoforged.neoforge.client.event.RenderGuiLayerEvent.Post ev) {
        var nom = ev.getName();
        if (net.neoforged.neoforge.client.gui.VanillaGuiLayers.SELECTED_ITEM_NAME.equals(nom) && objetDecale) {
            ev.getGuiGraphics().pose().popPose();
            objetDecale = false;
            return;
        }
        if (!net.neoforged.neoforge.client.gui.VanillaGuiLayers.OVERLAY_MESSAGE.equals(nom) || !actionRemontee) return;
        ev.getGuiGraphics().pose().popPose();
        actionRemontee = false;
    }

    /** Les sous-titres du jeu occupent le coin en bas à droite. */
    static boolean sousTitres() {
        return Minecraft.getInstance().options.showSubtitles().get();
    }

    // ------------------------------------------------------------------ réduction au-dessus du viseur
    private static boolean reduit;

    /**
     * Le bloc du centre (de « haut » sur « hauteur ») doit finir au-dessus du viseur : s'il n'a pas la place (barres de
     * boss, petit écran), il est réduit autour de son bord haut. À fermer par {@link #finCentre}.
     */
    static void debutCentre(net.minecraft.client.gui.GuiGraphics g, float haut, float hauteur) {
        float libre = finCentre(g.guiHeight()) - 4 - haut;
        float k = Math.max(0.45f, Math.min(1f, libre / hauteur));
        reduit = k < 1f;
        if (!reduit) return;
        float cx = g.guiWidth() / 2f;
        g.pose().pushPose();
        g.pose().translate(cx, haut, 0);
        g.pose().scale(k, k, 1f);
        g.pose().translate(-cx, -haut, 0);
    }

    static void finCentre(net.minecraft.client.gui.GuiGraphics g) {
        if (reduit) g.pose().popPose();
        reduit = false;
    }

    /** Icône d'action : posée au-dessus des barres, et au-dessus du chat s'il est à cet endroit. */
    static float basAction(int L, int H, float x0, float x1) {
        float bas = basCentre(H);
        float[] c = chat(H);
        // le chat est remonté au-dessus de cette bande : l'icône y tient sous ses lignes
        return bas;
    }

    // ------------------------------------------------------------------ colonne du centre : un seul à la fois
    static boolean alerteAuCentre() {
        return Alertes.titreVisible();
    }

    static boolean banniereAuCentre() {
        return Bannieres.auCentre();
    }
}
