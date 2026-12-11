package fr.atheria.accueil.mixin;

import fr.atheria.accueil.client.Fenetre;
import net.minecraft.client.Minecraft;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/** Titre de la fenêtre : « Atheria Zombie Edition » au lieu de « Minecraft* 1.21.1 - … ». */
@Mixin(Minecraft.class)
public abstract class TitreFenetre {
    @Inject(method = "createTitle", at = @At("HEAD"), cancellable = true)
    private void atheria$titre(CallbackInfoReturnable<String> cir) {
        cir.setReturnValue(Fenetre.TITRE);
    }
}
