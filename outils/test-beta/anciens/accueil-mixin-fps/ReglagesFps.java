package fr.atheria.accueil.mixin;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;

/**
 * 1.0.9 (bêta du 5/12, Mika : « les FPS ne doivent pas être limités à 60, ils doivent correspondre à juste un peu
 * au-dessus du taux de rafraîchissement »). Atheria Réglages pose la limite à la fréquence de l'écran arrondie à la
 * dizaine (60 Hz : 60). On ajoute un cran du curseur : 60 Hz : 70, 75 Hz : 90, 144 Hz : 160, 165 Hz : 180.
 * À reporter dans Atheria Réglages à sa prochaine version, ce correctif devient alors sans effet à retirer.
 */
@Pseudo
@Mixin(targets = "fr.atheria.reglages.Pilote", remap = false)
public abstract class ReglagesFps {
    @ModifyVariable(method = "poserFpsMax", at = @At("STORE"), index = 3, require = 0, remap = false)
    private static int atheria$unPeuAuDessus(int limite) {
        return limite >= 260 ? limite : Math.min(260, limite + 10);
    }
}
