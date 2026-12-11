package fr.atheria.hud;

import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ChatScreen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.ClickEvent;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.contents.TranslatableContents;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.item.ItemStack;
import net.neoforged.neoforge.client.event.ClientChatReceivedEvent;
import net.neoforged.neoforge.client.event.ScreenEvent;

import java.util.ArrayList;
import java.util.List;

/**
 * Carte d'invitation d'alliance (Mika 24/11) : les deux lignes de FTB Teams dans le chat (« X t'a invité » puis
 * « [Accepter] [Refuser] ») deviennent une carte en haut à droite, au-dessus de la radio. Ses deux boutons se cliquent
 * chat ouvert (la souris est alors libre) et lancent les mêmes commandes que les liens du chat.
 */
final class Alliance {
    private Alliance() {
    }

    private static String qui;
    private static String accepter, refuser;
    private static long debut = -1, attenteBoutons = -1;
    private static final float DUREE = 60f;
    private static final float LARGEUR = 196, HAUTEUR = 70;
    private static float[][] zones = new float[0][];

    static void tout() {
        debut = -1;
    }

    static boolean visible() {
        return debut >= 0;
    }

    /** Place prise dans la colonne de droite (la radio passe dessous). */
    static float hauteur() {
        return visible() ? HAUT_U * k(Minecraft.getInstance().getWindow().getGuiScaledWidth()) + 14 : 0;
    }

    // ------------------------------------------------------------------ planche A8 : le brassard de gaffer
    private static final float W = 440, HAUT_U = 226;
    private static String equipe;
    private static List<String> membres = List.of();

    private static float k(int L) {
        return Math.min(1f, L / 960f * 0.72f);
    }

    private static float px(float css) {
        return css / 11.5f;
    }

    /** L'alliance de celui qui invite, d'après FTB Teams côté client (nom et membres) ; rien si inconnue. */
    private static void lireEquipe(String nom) {
        equipe = null;
        membres = new ArrayList<>(List.of(nom));
        try {
            var api = dev.ftb.mods.ftbteams.api.FTBTeamsAPI.api();
            if (!api.isClientManagerLoaded()) return;
            var cm = api.getClientManager();
            for (var p : cm.knownClientPlayers()) {
                if (!p.name().equalsIgnoreCase(nom)) continue;
                var t = cm.getTeamByID(p.teamId());
                if (t.isEmpty() || !t.get().isPartyTeam()) return;
                equipe = t.get().getName().getString();
                List<String> l = new ArrayList<>();
                for (java.util.UUID id : t.get().getMembers()) cm.getKnownPlayer(id).ifPresent(m -> l.add(m.name()));
                if (!l.isEmpty()) membres = l;
                return;
            }
        } catch (Throwable e) {
            AtheriaHud.LOG.debug("[HUD] alliance : équipe illisible", e);
        }
    }

    /** Démonstration : une invitation de ce joueur. */
    static void montrer(String nom, String oui, String non) {
        qui = nom;
        lireEquipe(nom);
        accepter = oui;
        refuser = non;
        debut = Dessin.maintenant();
        Minecraft.getInstance().getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.NOTE_BLOCK_CHIME.value(), 1.2f, 0.7f));
    }

    /** Lignes du chat de FTB Teams : renvoie vrai si la ligne est reprise par la carte (à retirer du chat). */
    static boolean chat(ClientChatReceivedEvent ev) {
        Component m = ev.getMessage();
        long t = Dessin.maintenant();
        if (m.getContents() instanceof TranslatableContents tc && tc.getKey().equals("ftbteams.message.invite_sent")) {
            Object[] a = tc.getArgs();
            String nom = a.length > 0 ? (a[0] instanceof Component c ? c.getString() : String.valueOf(a[0])) : "?";
            montrer(nom, null, null);
            attenteBoutons = t;
            return true;
        }
        if (attenteBoutons >= 0 && t - attenteBoutons < 3000) {
            List<String> cmd = new ArrayList<>();
            commandes(m, cmd);
            if (cmd.size() >= 2) {
                accepter = cmd.get(0);
                refuser = cmd.get(1);
                attenteBoutons = -1;
                return true;
            }
        }
        return false;
    }

    private static void commandes(Component c, List<String> l) {
        ClickEvent e = c.getStyle().getClickEvent();
        if (e != null && e.getAction() == ClickEvent.Action.RUN_COMMAND && e.getValue().contains("ftbteams")) l.add(e.getValue());
        for (Component s : c.getSiblings()) commandes(s, l);
    }

    /** Chat ouvert : un clic sur un bouton de la carte. */
    static void clic(ScreenEvent.MouseButtonPressed.Pre ev) {
        if (!visible() || !(ev.getScreen() instanceof ChatScreen) || ev.getButton() != 0) return;
        for (int i = 0; i < zones.length; i++) {
            float[] z = zones[i];
            if (ev.getMouseX() >= z[0] && ev.getMouseX() < z[2] && ev.getMouseY() >= z[1] && ev.getMouseY() < z[3]) {
                String c = i == 0 ? accepter : refuser;
                var mc = Minecraft.getInstance();
                if (c != null && mc.player != null) mc.player.connection.sendCommand(c.startsWith("/") ? c.substring(1) : c);
                mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK.value(), 1f, 0.6f));
                debut = -1;
                ev.setCanceled(true);
                return;
            }
        }
    }

    private static ItemStack icone;

    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (!visible() || mc.player == null || mc.options.hideGui) return;
        if (mc.screen != null && !(mc.screen instanceof ChatScreen)) return;
        float age = (Dessin.maintenant() - debut) / 1000f;
        if (age > DUREE + 0.6f) {
            debut = -1;
            return;
        }
        try {
            carte(g, age, mc.screen instanceof ChatScreen);
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] invitation d'alliance : {}", e.toString());
            debut = -1;
        }
    }

    private static void carte(GuiGraphics g, float age, boolean chatOuvert) {
        int L = g.guiWidth(), H = g.guiHeight();
        float k = k(L);
        float a = Dessin.lisse(age / 0.35f) * (1f - Dessin.lisse((age - DUREE) / 0.6f));
        float x = L - 8 - W * k + (1f - Dessin.lisse(age / 0.35f)) * 14;
        float y = Disposition.hautDroite(H) + 6 + (Alertes.rappelTempete() ? 22 : 0);
        Minecraft mc = Minecraft.getInstance();
        double mx = mc.mouseHandler.xpos() * L / mc.getWindow().getScreenWidth(), my = mc.mouseHandler.ypos() * H / mc.getWindow().getScreenHeight();
        float ux = (float) (mx - x) / k, uy = (float) (my - y) / k;

        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(k, k, 1f);
        // le morceau de gaffer, bords déchirés en haut et en bas
        float hC = 118;
        DA.rect(g, 0, 8, W, hC, 0x000000, 0.3f * a);
        float[] dents = {0, 4, 9, 15, 22, 30, 38, 46, 54, 62, 70, 78, 86, 93, 100};
        for (int i = 0; i + 1 < dents.length; i++) {
            float xa = dents[i] / 100f * W, xb = dents[i + 1] / 100f * W;
            float ha = (i % 2 == 0 ? 0.04f : 0f) * hC, hb = (i % 2 == 0 ? 0f : 0.03f) * hC;
            for (float xx = xa; xx < xb; xx += 2) {
                float f = (xx - xa) / (xb - xa);
                float top = ha + (hb - ha) * f, bas = hC - ((i % 2 == 0 ? 0f : 0.03f) + ((i % 2 == 0 ? 0.03f : 0f) - (i % 2 == 0 ? 0f : 0.03f)) * f) * hC;
                DA.rect(g, xx, top, Math.min(2, xb - xx), bas - top, 0xB4B7B9, a);
            }
        }
        for (float yy = 6; yy < hC - 4; yy += 4) DA.rect(g, 0, yy, W, 1, 0xFFFFFF, 0.10f * a);
        for (float xx = 0; xx < W; xx += 5) DA.rect(g, xx, 5, 1, hC - 10, 0x000000, 0.05f * a);
        // la tête de celui qui invite
        DA.rect(g, 24, 21, 76, 76, 0x1D1F21, a);
        DA.tete(g, null, qui, 28, 25, 68, a);
        float tx = 118, ty = 26;
        DA.t(g, DA.NARROW_GRAS, Dessin.espace("INVITATION D'ALLIANCE").replace("   ", "  "), tx, ty, 0x2C2E30, a, px(15), 0);
        ty += 18;
        DA.t(g, DA.SCOTCH, raccourci(DA.SCOTCH, qui, px(26), W - tx - 20), tx, ty, 0x141516, a, px(26), 0);
        ty += 36;
        String phrase = equipe != null ? "te propose de rejoindre « " + equipe + " »" : "t'invite à rejoindre son alliance";
        DA.t(g, DA.ARCHIVO_GRAS, raccourci(DA.ARCHIVO_GRAS, phrase, px(17), W - tx - 20), tx, ty, 0x141516, a, px(17), 0);

        // les membres : quatre places
        float my0 = hC + 14;
        float sx = 6;
        DA.cerne(g, DA.NARROW_GRAS, "Membres", sx, my0 + 6, 0xF3F4F1, 0x000000, a, px(19), 0, 1f);
        sx += DA.l(DA.NARROW_GRAS, "Membres") * px(19) + 10;
        for (int i = 0; i < 4; i++) {
            if (i < membres.size()) {
                DA.rect(g, sx, my0, 30, 30, 0x1D1F21, a);
                DA.tete(g, null, membres.get(i), sx + 2, my0 + 2, 26, a);
            } else {
                for (float d = 0; d < 30; d += 6) {
                    DA.rect(g, sx + d, my0, 3, 2, 0xF3F4F1, 0.8f * a);
                    DA.rect(g, sx + d, my0 + 28, 3, 2, 0xF3F4F1, 0.8f * a);
                    DA.rect(g, sx, my0 + d, 2, 3, 0xF3F4F1, 0.8f * a);
                    DA.rect(g, sx + 28, my0 + d, 2, 3, 0xF3F4F1, 0.8f * a);
                }
            }
            sx += 40;
        }
        int libres = Math.max(0, 4 - membres.size());
        String pl = libres == 0 ? "complet" : libres == 1 ? "1 place libre sur 4" : libres + " places libres sur 4";
        DA.cerne(g, DA.NARROW_GRAS, pl, sx, my0 + 6, 0xF3F4F1, 0x000000, a, px(19), 0, 1f);

        // les deux boutons
        float by = my0 + 30 + 16, bh = 44;
        String[] txt = {"Rejoindre", "Refuser"};
        int[] fond = {0x3F7A46, 0xD8402F}, ombreC = {0x24472A, 0x7E2218};
        zones = new float[2][];
        float bx = 6;
        for (int i = 0; i < 2; i++) {
            float bw = DA.l(DA.NARROW_GRAS, txt[i]) * px(18) + 48;
            boolean actif = (i == 0 ? accepter : refuser) != null;
            boolean survol = chatOuvert && actif && ux >= bx && ux < bx + bw && uy >= by && uy < by + bh;
            float enfonce = survol ? 2 : 0;
            DA.rect(g, bx, by + 4, bw, bh, ombreC[i], a);
            DA.rect(g, bx, by + enfonce, bw, bh, survol ? (fond[i] & 0xFEFEFE) + 0x101010 : fond[i], a * (actif ? 1f : 0.5f));
            DA.t(g, DA.NARROW_GRAS, txt[i], bx + bw / 2f, by + enfonce + 13, 0xFFFFFF, a * (actif ? 1f : 0.6f), px(18), 0.5f);
            zones[i] = new float[]{x + bx * k, y + by * k, x + (bx + bw) * k, y + (by + bh) * k};
            bx += bw + 14;
        }
        String aide = chatOuvert ? "clique pour répondre" : "ou ouvre le chat pour cliquer";
        DA.cerne(g, DA.NARROW_GRAS, raccourci(DA.NARROW_GRAS, aide, px(17), W - bx), bx, by + 13, 0xCFD6D0, 0x000000, a, px(17), 0, 1f);
        g.pose().popPose();
    }

    private static String raccourci(net.minecraft.network.chat.Style st, String s, float e, float max) {
        if (DA.l(st, s) * e <= max) return s;
        while (s.length() > 1 && DA.l(st, s + "…") * e > max) s = s.substring(0, s.length() - 1);
        return s.trim() + "…";
    }
}
