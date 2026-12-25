package fr.atheria.horloge.mixin;
import fr.atheria.horloge.Vue;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.resources.PlayerSkin;
import net.minecraft.resources.ResourceLocation;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
@Mixin(value = AbstractClientPlayer.class, priority = 3000)
public abstract class JoueurMixin {
    @Unique private static final PlayerSkin atheria$heros = new PlayerSkin(ResourceLocation.fromNamespaceAndPath("atheria_horloge", "textures/joueur.png"), null, null, null, PlayerSkin.Model.WIDE, true);
    @Inject(method = "getSkin", at = @At("HEAD"), cancellable = true)
    private void atheria$skin(CallbackInfoReturnable<PlayerSkin> c) { if (Vue.skin && (Object) this == Minecraft.getInstance().player) c.setReturnValue(atheria$heros); }
}
