package fr.atheria.vehicules;

import mcinterface1211.BuilderEntityLinkedSeat;
import minecrafttransportsimulator.entities.instances.PartSeat;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.client.model.geom.ModelPart;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.HumanoidArm;
import net.minecraft.world.entity.LivingEntity;

/** À part de PoseMotard : le jeu doit démarrer même sans Entity Model Features. */
public final class Selle {
    /** Tour de manivelle par tour d'arbre : le même que dans jsondefs/parts/pedalier.json. */
    private static final float DEMULTIPLICATION = 0.385F;

    /** Conducteur de n'importe quel véhicule (Immersive Vehicles lui met les mains sur le volant), ou passager d'une moto. */
    static boolean posee(Entity qui) {
        return de(qui) != null || qui.getVehicle() instanceof BuilderEntityLinkedSeat monture && monture.entity instanceof PartSeat siege
                && siege.vehicleOn != null && siege.placementDefinition.isController;
    }

    /** La place occupée sur une moto Atheria, ou null. */
    static PartSeat de(Entity qui) {
        return qui.getVehicle() instanceof BuilderEntityLinkedSeat monture && monture.entity instanceof PartSeat siege
                && siege.vehicleOn != null && deuxRoues(siege.vehicleOn.cachedItem.getRegistrationName()) ? siege : null;
    }

    private static boolean deuxRoues(String nom) { return nom.startsWith("atheriavh.moto_") || nom.startsWith("atheriavh.velo"); }

    public static void poser(Entity qui, HumanoidModel<?> m) {
        PartSeat siege = de(qui);
        if (siege == null) return;
        boolean pilote = siege.placementDefinition.isController;
        float bras = pilote ? -1.22F : -0.95F, ecart = pilote ? 0.10F : -0.30F;
        // guidon tourné : une main avance, l'autre recule
        float tour = pilote ? (float) siege.vehicleOn.rudderInputVar.currentValue * 0.005F : 0;
        m.rightArm.setRotation(bras + tour, ecart, 0);
        m.leftArm.setRotation(bras - tour, -ecart, 0);
        if (qui instanceof LivingEntity l) mainLibre(l, m, pilote);
        String nom = siege.vehicleOn.cachedItem.getRegistrationName();
        // scooter : pieds à plat sur le plancher ; vélo : les jambes suivent les manivelles
        float jambe = pilote && nom.startsWith("atheriavh.moto_scooter") ? -1.15F : -0.70F, ouvre = jambe < -1 ? 0.06F : 0.16F, pedale = 0;
        if (nom.startsWith("atheriavh.velo") && !siege.vehicleOn.engines.isEmpty())
            pedale = 0.34F * Mth.sin((float) Math.toRadians(siege.vehicleOn.engines.get(0).getDriveshaftRotation(0) * DEMULTIPLICATION));
        m.rightLeg.setRotation(jambe + pedale, ouvre + 0.04F, ouvre);
        m.leftLeg.setRotation(jambe - pedale, -ouvre - 0.04F, -ouvre);
    }

    /** Le pilote lâche le guidon d'une main pour viser, manger ou frapper ; le passager a les deux mains libres. */
    private static void mainLibre(LivingEntity l, HumanoidModel<?> m, boolean pilote) {
        var pile = l.getMainHandItem();
        if (pile.isEmpty()) return;
        boolean droitier = l.getMainArm() == HumanoidArm.RIGHT;
        ModelPart bras = droitier ? m.rightArm : m.leftArm, autre = droitier ? m.leftArm : m.rightArm;
        float cote = droitier ? 1 : -1;
        if (BuiltInRegistries.ITEM.getKey(pile.getItem()).toString().equals("tacz:modern_kinetic_gun")) {
            bras.setRotation(m.head.xRot - 1.50F, m.head.yRot - 0.08F * cote, 0);
            if (!pilote) autre.setRotation(m.head.xRot - 1.45F, m.head.yRot + 0.55F * cote, 0);
        } else if (l.isUsingItem() && l.getUsedItemHand() == InteractionHand.MAIN_HAND) bras.setRotation(-1.55F, -0.50F * cote, 0);
        else if (m.attackTime > 0) bras.setRotation(-1.22F - Mth.sin(m.attackTime * Mth.PI) * 1.1F, 0.10F * cote, 0);
    }
}
