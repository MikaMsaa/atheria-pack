package fr.atheria.vehicules;

import java.util.HashMap;
import java.util.Map;
import net.minecraft.client.model.geom.ModelPart;
import net.minecraft.client.model.geom.PartPose;
import net.minecraft.world.entity.Entity;
import traben.entity_model_features.EMFAnimationApi;
import traben.entity_model_features.models.parts.EMFModelPartVanilla;

/**
 * Deux-roues Atheria : le pilote tient le guidon, le passager se tient à lui, les jambes descendent sur les cale-pieds.
 * La pose est écrite sur le modèle du jeu (Selle, PoseMotardMixin), puis remise ici après les animations de joueur du pack
 * (Entity Model Features, Fresh Animations), qui l'effaceraient.
 */
public final class PoseMotard extends EMFAnimationApi.EMFAnimationHook {
    private final Map<EMFModelPartVanilla, PartPose> gardees = new HashMap<>();

    @Override
    public boolean onAnimationStart(AnimationContext c, boolean annule) {
        gardees.clear();
        var etat = c.activeState();
        if (etat != null && !etat.isFirstPersonHand() && etat.emfEntity() instanceof Entity qui && Selle.posee(qui))
            c.animatingModelRoot().getAllVanillaPartsByNameEMF().forEach((nom, p) -> { if (!nom.equals("head") && !nom.equals("hat")) gardees.put(p, ((ModelPart) p).storePose()); });
        return true;
    }

    @Override
    public void onAnimationEnd(AnimationContext c, boolean annule) {
        gardees.forEach((p, pose) -> ((ModelPart) p).loadPose(pose));
        gardees.clear();
    }
}
