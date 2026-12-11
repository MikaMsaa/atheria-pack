package fr.atheria.accueil;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import net.minecraft.core.Holder;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.network.protocol.game.ClientboundSoundPacket;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.entity.MobSpawnType;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.phys.Vec3;
import net.neoforged.neoforge.network.PacketDistributor;

/**
 * Déroulé de l'arrivée, côté serveur.
 * État du chien (persistentData « atheria_accueil_chien ») :
 * 0 jamais, 1 réveil puis vers Bakoutoubo, 2 vers Longoni, 3 compagnon, 4 parti.
 */
public final class Accueil {
    public static final String ETAT = "atheria_accueil_chien";
    static final String DOSSIER = "atheria_accueil_dossier";
    static final String JOUR = "atheria_accueil_jour";
    static final String CARTE = "atheria_accueil_carte";

    private static final Map<UUID, ChienGuide> CHIENS = new HashMap<>();
    private static final List<Tache> TACHES = new ArrayList<>();
    private static final Map<UUID, Integer> FIN_PREVUE = new HashMap<>();

    private record Tache(long quand, UUID joueur, java.util.function.Consumer<ServerPlayer> action) {}

    private Accueil() {}

    static int etat(ServerPlayer p) { return p.getPersistentData().getInt(ETAT); }
    static void etat(ServerPlayer p, int e) { p.getPersistentData().putInt(ETAT, e); }

    private static void plus(ServerPlayer p, int ticks, java.util.function.Consumer<ServerPlayer> a) {
        TACHES.add(new Tache(p.server.getTickCount() + ticks, p.getUUID(), a));
    }

    static void plusTard(ServerPlayer p, int ticks, java.util.function.Consumer<ServerPlayer> a) { plus(p, ticks, a); }

    // ------------------------------------------------------------------ réveil

    /** Début de l'arrivée (appelé par KubeJS à la fin du zoom d'intro). force = rejouer pour un essai. */
    public static boolean reveil(ServerPlayer p, boolean force) { return reveil(p, force, null); }

    /** Réveil avec la porte de la cabane du joueur (ouverture du jour 1 : chaque cabane a la sienne). */
    public static boolean reveil(ServerPlayer p, boolean force, Vec3 porteCabane) {
        if (!force && etat(p) != 0) return false;
        dossier(p);
        etat(p, 1);
        retirer(p.getUUID());
        int d = Reglages.DELAI_REVEIL.get();
        // Mika 3/12 : jour 1, les joueurs attendent déjà réveillés dans la cabane -> pas de paupières, seulement
        // le chien à la porte, le zoom sur lui et l'indice (valeur négative = délai de l'indice, sans paupières)
        int paupieres = porteCabane != null ? -90 : 110;
        plus(p, d, j -> PacketDistributor.sendToPlayer(j, new Paquets.Reveil(paupieres)));
        Vec3 porte = porteCabane != null ? porteCabane : Reglages.pos(Reglages.PORTE);
        // on gratte à la porte pendant le noir, puis un gémissement
        for (int i = 0; i < 4; i++) plus(p, d + 16 + i * 9, j -> son(j, porte, SoundEvents.BRUSH_GENERIC, 0.9f));
        plus(p, d + 58, j -> son(j, porte, SoundEvents.WOLF_WHINE, 1.0f));
        plus(p, d + 80, j -> {
            ChienGuide c = chien(j, porte);
            if (c != null) { c.attendreDevantPorte(); c.getLookControl().setLookAt(j); c.aboyer(); }
        });
        // les yeux ouverts : court plan POV, le regard se tourne vers le chien (zoom doux), avec l'indice
        plus(p, d + 112, j -> {
            ChienGuide c = CHIENS.get(j.getUUID());
            if (c != null && !c.isRemoved())
                PacketDistributor.sendToPlayer(j, new Paquets.Regard(c.getX(), c.getY() + 0.45, c.getZ()));
        });
        // l'indice « Un chien t'attend devant la porte » est affiché par le client à la fin du réveil (ClientAccueil.indice)
        AtheriaAccueil.LOG.info("[Atheria accueil] réveil de {}", p.getScoreboardName());
        return true;
    }

    static void son(ServerPlayer p, Vec3 v, SoundEvent s, float vol) {
        p.connection.send(new ClientboundSoundPacket(Holder.direct(s), SoundSource.NEUTRAL, v.x, v.y, v.z, vol,
                0.9f + p.getRandom().nextFloat() * 0.2f, p.getRandom().nextLong()));
    }

    // ------------------------------------------------------------------ chien

    /** Crée (ou recrée) le chien du joueur à la position donnée. */
    static ChienGuide chien(ServerPlayer p, Vec3 ou) {
        retirer(p.getUUID());
        ServerLevel sl = p.serverLevel();
        ChienGuide c = AtheriaAccueil.CHIEN.get().create(sl);
        if (c == null) return null;
        c.preparer(p);
        c.moveTo(ou.x, ou.y, ou.z, p.getRandom().nextFloat() * 360f, 0f);
        c.finalizeSpawn(sl, sl.getCurrentDifficultyAt(c.blockPosition()), MobSpawnType.EVENT, null);
        c.preparer(p); // finalizeSpawn retire la variante choisie
        if (etat(p) == 2) c.viser(Reglages.pos(Reglages.LONGONI), Reglages.route());
        else c.viser(but(p));
        sl.addFreshEntity(c);
        CHIENS.put(p.getUUID(), c);
        return c;
    }

    private static Vec3 but(ServerPlayer p) {
        return switch (etat(p)) {
            case 1 -> Reglages.pos(Reglages.BAKOUTOUBO);
            case 2 -> Reglages.pos(Reglages.LONGONI);
            default -> null;
        };
    }

    static void retirer(UUID id) {
        ChienGuide c = CHIENS.remove(id);
        if (c != null && !c.isRemoved()) c.discard();
    }

    /** Le prologue est fini (KubeJS) : le chien dit au revoir et repart vers le hameau. */
    public static boolean fin(ServerPlayer p) {
        int e = etat(p);
        if (e == 0 || e == 4) return false;
        if (e < 3) { FIN_PREVUE.put(p.getUUID(), 1); return true; } // il finit d'abord de guider jusqu'à Longoni
        partir(p);
        return true;
    }

    private static void partir(ServerPlayer p) {
        etat(p, 4);
        FIN_PREVUE.remove(p.getUUID());
        ChienGuide c = CHIENS.get(p.getUUID());
        if (c == null || c.isRemoved()) return;
        c.setOrderedToSit(false);
        c.aboyer();
        plus(p, 30, j -> { if (!c.isRemoved()) c.aboyer(); });
        // il s'éloigne en trottinant, puis disparaît hors de la vue
        Vec3 loin = c.position().add(c.position().subtract(p.position()).normalize().scale(30));
        plus(p, 50, j -> { if (!c.isRemoved()) c.getNavigation().moveTo(loin.x, loin.y, loin.z, 1.2); });
        plus(p, 220, j -> retirer(j.getUUID()));
        p.displayClientMessage(Component.translatable("atheria_accueil.chien.depart"), true);
    }

    /** Toutes les secondes, pour chaque joueur : avancer l'histoire du chien et le recréer s'il a disparu. */
    static void seconde(ServerPlayer p) {
        int e = etat(p);
        if (e < 1 || e > 3) return;
        ChienGuide c = CHIENS.get(p.getUUID());
        boolean reveilEnCours = TACHES.stream().anyMatch(t -> t.joueur().equals(p.getUUID()));
        if (reveilEnCours) return;
        if (c == null || c.isRemoved() || c.level() != p.level()) {
            if (p.isSpectator() || !p.isAlive()) return;
            Vec3 regard = p.getLookAngle();
            c = chien(p, p.position().subtract(regard.x * 3, 0, regard.z * 3));
            if (c == null) return;
        }
        if (e == 1 && p.getTags().contains(Reglages.TAG_BAKOUTOUBO.get())) {
            etat(p, 2);
            c.viser(Reglages.pos(Reglages.LONGONI), Reglages.route());
            c.aboyer();
        } else if (e == 2) {
            Vec3 lon = Reglages.pos(Reglages.LONGONI);
            boolean arrive = p.position().distanceTo(lon) < 14 && c.position().distanceTo(lon) < 16
                    || p.position().distanceTo(lon) < 8;
            if (arrive) {
                etat(p, 3);
                c.viser(null);
                c.aboyer();
                p.displayClientMessage(Component.translatable("atheria_accueil.chien.compagnon"), true);
                if (FIN_PREVUE.containsKey(p.getUUID())) plus(p, 100, Accueil::partir);
            }
        }
    }

    static void tick(MinecraftServer server) {
        if (TACHES.isEmpty()) return;
        long t = server.getTickCount();
        List<Tache> pretes = new ArrayList<>();
        for (Iterator<Tache> it = TACHES.iterator(); it.hasNext(); ) {
            Tache x = it.next();
            if (x.quand() <= t) { pretes.add(x); it.remove(); }
        }
        for (Tache x : pretes) {
            ServerPlayer p = server.getPlayerList().getPlayer(x.joueur());
            if (p != null) x.action().accept(p);
        }
    }

    static void deconnexion(ServerPlayer p) {
        retirer(p.getUUID());
        TACHES.removeIf(t -> t.joueur().equals(p.getUUID()));
        // un réveil coupé reprend au chien (état 1) à la prochaine connexion
    }

    static void arret() {
        CHIENS.values().forEach(c -> { if (!c.isRemoved()) c.discard(); });
        CHIENS.clear();
        TACHES.clear();
        FIN_PREVUE.clear();
    }

    // ------------------------------------------------------------------ papiers

    /** Numéro de dossier dans l'ordre d'arrivée, et jour d'arrivée, attribués une seule fois. */
    static int dossier(ServerPlayer p) {
        CompoundTag d = p.getPersistentData();
        if (!d.contains(DOSSIER)) {
            d.putInt(DOSSIER, Registre.get(p.server).suivant());
            d.putInt(JOUR, (int) (p.server.overworld().getDayTime() / 24000L) + 1);
        }
        return d.getInt(DOSSIER);
    }

    static List<String> mentions(ServerPlayer p) {
        List<String> m = new ArrayList<>();
        for (String ligne : Reglages.MENTIONS.get()) {
            String[] x = ligne.split("\\|");
            if (x.length == 3 && p.getTags().contains(x[2].trim())) m.add(x[0].trim());
        }
        return m;
    }

    static CarteData carte(ServerPlayer p) {
        int n = dossier(p);
        return new CarteData(p.getUUID(), p.getGameProfile().getName(), n, p.getPersistentData().getInt(JOUR), mentions(p));
    }

    /** Checkpoint de la PAF : photo, puis la carte est remise. */
    public static void photo(ServerPlayer p) {
        CarteData data = carte(p);
        PacketDistributor.sendToPlayer(p, new Paquets.Photo(data));
        plus(p, 120, j -> donnerCarte(j, false));
    }

    /** Donne la carte si le joueur n'en a pas (ou toujours si force). */
    public static boolean donnerCarte(ServerPlayer p, boolean force) {
        if (!force && aSaCarte(p)) return false;
        ItemStack s = new ItemStack(AtheriaAccueil.CARTE_ITEM.get());
        s.set(AtheriaAccueil.CARTE.get(), carte(p));
        if (!p.getInventory().add(s)) p.drop(s, false);
        p.getPersistentData().putBoolean(CARTE, true);
        return true;
    }

    private static boolean aSaCarte(ServerPlayer p) {
        for (ItemStack s : p.getInventory().items) {
            CarteData d = s.get(AtheriaAccueil.CARTE.get());
            if (d != null && d.titulaire().equals(p.getUUID())) return true;
        }
        return false;
    }

    /** Toutes les 5 s : remet à jour les mentions des cartes que le joueur porte. */
    static void majCartes(ServerPlayer p) {
        List<String> m = null;
        for (ItemStack s : p.getInventory().items) {
            CarteData d = s.get(AtheriaAccueil.CARTE.get());
            if (d == null || !d.titulaire().equals(p.getUUID())) continue;
            if (m == null) m = mentions(p);
            if (!d.mentions().equals(m)) {
                boolean nouvelle = m.size() > d.mentions().size();
                s.set(AtheriaAccueil.CARTE.get(), new CarteData(d.titulaire(), d.nom(), d.dossier(), d.jour(), m));
                if (nouvelle) {
                    p.displayClientMessage(Component.translatable("atheria_accueil.carte.mention"), true);
                    son(p, p.position(), SoundEvents.BOOK_PAGE_TURN, 0.8f);
                }
            }
        }
    }
}
