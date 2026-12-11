package fr.atheria.correctifs.mixin;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.Constant;
import org.spongepowered.asm.mixin.injection.ModifyConstant;

// Immersive Vehicles ecrit « Health: 160/160 » en dur dans son affichage de conduite (aucune cle de traduction).
// Test beta du 04/12 : seul texte anglais a l'ecran au volant.
@Mixin(targets = "minecrafttransportsimulator.guis.instances.GUIHUD", remap = false)
public abstract class HudVehiculeMixin {
    @ModifyConstant(method = "setStates", constant = @Constant(stringValue = "Health: %d/%d"), remap = false, require = 0)
    private String atheria$etat(String texte) {
        return "État : %d/%d";
    }
}
