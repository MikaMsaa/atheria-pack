package fr.atheria.emotes;

import net.minecraft.client.Minecraft;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;

import java.lang.reflect.Method;
import java.util.List;

/**
 * Emotes d'action : le personnage joue l'animation de ce qu'il fait dans le jeu, vue par tous et à la première personne.
 * Calculé sur chaque client à partir de ce que Minecraft synchronise déjà (objet en cours d'utilisation, accroupi,
 * état inconscient de First Aid) : aucun paquet de plus.
 *  - se soigner avec un bandage ou un pansement : se bander le bras ;
 *  - secourir un joueur à terre (accroupi à côté, bandage/pansement en main) : premiers soins ; défibrillateur : massage cardiaque ;
 *  - achever un joueur à terre (accroupi à côté, arme ou outil en main) : coup de matraque.
 * Une emote venue du serveur (dialogue, roue) passe avant.
 */
public final class Actions {
    private Actions() {
    }

    private static final double PORTEE = 48, PRES = 2.6;
    private static Method inconscient;
    private static boolean sansFirstAid;

    static boolean inconscient(LivingEntity e) {
        if (sansFirstAid) return false;
        try {
            if (inconscient == null)
                inconscient = Class.forName("ichttt.mods.firstaid.client.RenderStateExtensions").getMethod("shouldApplyUnconsciousAttributes", LivingEntity.class);
            return (Boolean) inconscient.invoke(null, e);
        } catch (Throwable t) {
            sansFirstAid = true;
            return false;
        }
    }

    private static Method enAttente;
    private static boolean sansAttente;

    /** Joueur local : soin First Aid en cours (partie du corps choisie, Utiliser maintenu), ou objet de soin en utilisation. */
    private static boolean soinLocal(Minecraft mc) {
        Player p = mc.player;
        if (p.isUsingItem() && soin(id(p.getUseItem()))) return true;
        if (sansAttente || !mc.options.keyUse.isDown()) return false;
        try {
            if (enAttente == null)
                enAttente = Class.forName("ichttt.mods.firstaid.client.ClientEventHandler").getMethod("hasValidPendingHealingSelection", net.minecraft.world.InteractionHand.class);
            for (net.minecraft.world.InteractionHand h : net.minecraft.world.InteractionHand.values())
                if ((Boolean) enAttente.invoke(null, h) && soin(id(p.getItemInHand(h)))) return true;
        } catch (Throwable t) {
            sansAttente = true;
        }
        return false;
    }

    private static String id(ItemStack s) {
        return s.isEmpty() ? "" : BuiltInRegistries.ITEM.getKey(s.getItem()).toString();
    }

    private static boolean soin(String id) {
        return id.equals("firstaid:bandage") || id.equals("firstaid:plaster");
    }

    /** L'emote d'action de ce joueur maintenant, ou null. */
    private static String action(Player p, List<? extends Player> tous) {
        if (p.isSpectator() || p.isPassenger() || inconscient(p)) return null;
        if (p == Minecraft.getInstance().player ? soinLocal(Minecraft.getInstance()) : p.isUsingItem() && soin(id(p.getUseItem())))
            return "sp_se_bander_le_bras";
        if (!p.isCrouching()) return null;
        Player cible = null;
        for (Player q : tous) {
            if (q != p && q.distanceToSqr(p) < PRES * PRES && inconscient(q)) {
                cible = q;
                break;
            }
        }
        if (cible == null) return null;
        String m = id(p.getMainHandItem()), a = id(p.getOffhandItem());
        if (m.equals("firstaid:defibrillator") || a.equals("firstaid:defibrillator")) return "sp_massage_cardiaque";
        if (soin(m) || soin(a)) return "premiers_soins";
        if (!m.isEmpty()) return "coup_matraque";
        return null;
    }

    private static String locale = "";

    /** Action du joueur local qui ne se voit pas chez les autres (soin : l'objet n'est utilisé que côté client) ; "" sinon.
     * Le script client la relaie au serveur, qui l'annonce aux joueurs proches. */
    public static String actionLocale() {
        return locale;
    }

    static void tick() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.level == null || mc.player == null || mc.isPaused()) {
            locale = "";
            return;
        }
        List<? extends Player> tous = mc.level.players();
        locale = !inconscient(mc.player) && soinLocal(mc) ? "sp_se_bander_le_bras" : "";
        for (Player p : tous) {
            if (p.distanceToSqr(mc.player) > PORTEE * PORTEE) continue;
            String a = action(p, tous);
            if (a != null) Emotes.entretenir(p.getId(), a);
        }
    }
}
