package fr.atheria.correctifs;

import java.util.Collections;
import java.util.Map;
import java.util.WeakHashMap;

import minecrafttransportsimulator.baseclasses.BoundingBox;
import minecrafttransportsimulator.entities.components.AEntityA_Base;
import minecrafttransportsimulator.entities.instances.APart;
import minecrafttransportsimulator.entities.instances.EntityVehicleF_Physics;

// Vehicules Immersive Vehicles gares : chacun, avec toutes ses pieces (roues, sieges, moteur), refait sa physique a chaque tick,
// cote jeu et cote serveur, meme a l'arret et sans personne autour. Mesure du test beta (4/12, Longoni, 22 vehicules charges) :
// 40 % du fil de rendu et 30 % du fil serveur. Ici un vehicule « dort » quand il est pose depuis 10 s, a l'arret, moteur coupe,
// sans passager, sans remorque, et qu'aucun joueur n'est a moins de 24 blocs. Il se reveille des qu'une de ces conditions tombe
// (verifie chaque seconde) et fait de toute facon un tick toutes les 5 s (sol retire, eau qui monte...).
public final class SommeilVehicules {
    private static final double RAYON = 24;
    // interrupteur (mesures avant/apres, ou coupure sans retirer le mod) : false = tous les vehicules tiquent comme avant
    public static volatile boolean ACTIF = true;
    // vehicule -> { prochaine verification (ms), 1 s'il dort }
    private static final Map<EntityVehicleF_Physics, long[]> ETAT = Collections.synchronizedMap(new WeakHashMap<>());

    private SommeilVehicules() {
    }

    public static boolean dort(AEntityA_Base entite) {
        EntityVehicleF_Physics v;
        if (entite instanceof EntityVehicleF_Physics x) v = x;
        else if (entite instanceof APart p) v = p.vehicleOn;
        else return false;
        if (!ACTIF || v == null || !v.isValid) return false;
        long maintenant = System.currentTimeMillis();
        long[] e = ETAT.computeIfAbsent(v, k -> new long[] {0L, 0L});
        if (maintenant >= e[0]) {
            e[0] = maintenant + 1000L;
            boolean calme;
            try {
                calme = calme(v);
            } catch (RuntimeException ex) {
                calme = false;
            }
            e[1] = calme ? 1L : 0L;
        }
        if (e[1] == 0L) return false;
        // un tick toutes les 5 s (fenetre de 50 ms, propre a chaque vehicule)
        return Math.floorMod(maintenant / 50L + System.identityHashCode(v), 100L) != 0L;
    }

    private static boolean calme(EntityVehicleF_Physics v) {
        if (v.ticksExisted < 200) return false;
        if (Math.abs(v.velocity) > 0.001) return false;
        if (v.enginesOn || v.enginesStarting || v.enginesRunning) return false;
        if (v.rider != null) return false;
        if (v.towedByConnection != null || !v.towingConnections.isEmpty()) return false;
        for (APart p : v.allParts) if (p.rider != null) return false;
        return v.world.getPlayersWithin(new BoundingBox(v.position, RAYON)).isEmpty();
    }
}
