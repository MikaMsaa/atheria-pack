package fr.atheria.vehicules;

import mcinterface1211.BuilderEntityLinkedSeat;
import minecrafttransportsimulator.entities.instances.PartSeat;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.world.entity.Entity;

/** À part de PoseMotard : le jeu doit démarrer même sans Entity Model Features. */
public final class Selle {
    /** Conducteur de n'importe quel véhicule (Immersive Vehicles lui met les mains sur le volant), ou passager d'une moto. */
    static boolean posee(Entity qui) {
        return de(qui) != null || qui.getVehicle() instanceof BuilderEntityLinkedSeat monture && monture.entity instanceof PartSeat siege
                && siege.vehicleOn != null && siege.placementDefinition.isController;
    }

    /** La place occupée sur une moto Atheria, ou null. */
    static PartSeat de(Entity qui) {
        return qui.getVehicle() instanceof BuilderEntityLinkedSeat monture && monture.entity instanceof PartSeat siege
                && siege.vehicleOn != null && siege.vehicleOn.cachedItem.getRegistrationName().startsWith("atheriavh.moto_") ? siege : null;
    }

    public static void poser(Entity qui, HumanoidModel<?> m) {
        PartSeat siege = de(qui);
        if (siege == null) return;
        boolean pilote = siege.placementDefinition.isController;
        float bras = pilote ? -1.22F : -0.95F, ecart = pilote ? 0.10F : -0.30F;
        // guidon tourné : une main avance, l'autre recule
        float tour = pilote ? (float) siege.vehicleOn.rudderInputVar.currentValue * 0.005F : 0;
        m.rightArm.setRotation(bras + tour, ecart, 0);
        m.leftArm.setRotation(bras - tour, -ecart, 0);
        m.rightLeg.setRotation(-0.70F, 0.20F, 0.16F);
        m.leftLeg.setRotation(-0.70F, -0.20F, -0.16F);
    }
}
