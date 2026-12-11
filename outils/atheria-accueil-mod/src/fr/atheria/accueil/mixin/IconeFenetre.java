package fr.atheria.accueil.mixin;

import com.mojang.blaze3d.platform.IconSet;
import com.mojang.blaze3d.platform.Window;
import fr.atheria.accueil.client.Fenetre;
import net.minecraft.server.packs.PackResources;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** Icône de la fenêtre : la nôtre à la place de celle de Minecraft (sauf macOS, où le jeu garde la sienne). */
@Mixin(Window.class)
public abstract class IconeFenetre {
    @Shadow @Final private long window;

    @Inject(method = "setIcon", at = @At("HEAD"), cancellable = true)
    private void atheria$icone(PackResources pack, IconSet set, CallbackInfo ci) {
        if (Fenetre.poserIcone(this.window)) ci.cancel();
    }
}
