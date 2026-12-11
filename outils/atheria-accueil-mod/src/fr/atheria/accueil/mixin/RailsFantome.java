package fr.atheria.accueil.mixin;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.LoadingOverlay;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * 1.0.9 (bêta du 5/12 : « ne répond pas » puis fermeture pendant la barre de chargement). Plantage relevé le 5/12 à
 * 18 h 51 : ArrayIndexOutOfBoundsException dans SpriteContents.upload, appelé par Steam 'n' Rails
 * (PhantomSpriteManager.renderTick). Pendant le chargement des ressources, Rails renvoie ses textures de rails fantômes
 * à la carte graphique à chaque tick, alors qu'un autre fil est en train de fabriquer leurs niveaux de détail : selon
 * le moment, le tableau change de taille en cours de route et le jeu se ferme (1 lancement sur 5 ici).
 * Tant que l'écran de chargement des ressources est là, on saute ce renvoi ; Rails le refait de lui-même au premier
 * tick qui suit (son drapeau hasChanged reste levé).
 */
@Pseudo
@Mixin(targets = "com.railwayteam.railways.content.custom_tracks.phantom.PhantomSpriteManager", remap = false)
public abstract class RailsFantome {
    @Inject(method = "renderTick", at = @At("HEAD"), cancellable = true, remap = false, require = 0)
    private static void atheria$pasPendantLeChargement(CallbackInfo ci) {
        Minecraft mc = Minecraft.getInstance();
        if (mc == null || mc.getOverlay() instanceof LoadingOverlay) ci.cancel();
    }
}
