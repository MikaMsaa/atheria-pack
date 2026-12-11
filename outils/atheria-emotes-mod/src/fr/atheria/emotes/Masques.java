package fr.atheria.emotes;

import net.minecraft.client.Minecraft;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.player.Player;

import java.util.*;

/**
 * PNJ cachés pour ce joueur seulement (kubejs/server_scripts/atheria_pnj_masques.js : étape de quête déjà faite).
 * Le serveur envoie la liste complète des UUID à cacher ; ces PNJ sont retirés du monde du client et ne peuvent plus y
 * entrer : rien à voir, à viser, à cliquer ni à pousser, et pas de point sur la mini-carte. Les joueurs ne sont jamais cachés.
 */
public final class Masques {
    private Masques() {
    }

    private static Set<UUID> caches = Collections.emptySet();

    public static void definir(String liste) {
        Set<UUID> s = new HashSet<>();
        if (liste != null) for (String u : liste.split(",")) {
            if (u.isBlank()) continue;
            try {
                s.add(UUID.fromString(u.trim()));
            } catch (IllegalArgumentException ignore) {
            }
        }
        caches = s;
        Minecraft mc = Minecraft.getInstance();
        if (mc.level == null || s.isEmpty()) return;
        List<Integer> retirer = new ArrayList<>();
        for (Entity e : mc.level.entitiesForRendering()) if (cache(e)) retirer.add(e.getId());
        for (int id : retirer) mc.level.removeEntity(id, Entity.RemovalReason.DISCARDED);
    }

    public static boolean cache(Entity e) {
        return !caches.isEmpty() && !(e instanceof Player) && caches.contains(e.getUUID());
    }

    static void vider() {
        caches = Collections.emptySet();
    }
}
