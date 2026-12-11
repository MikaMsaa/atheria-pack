package fr.atheria.emotes.mixin;

import fr.atheria.emotes.Emotes;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Redirect;

/** Même chose qu'ItemInHandLayerMixin pour la couche d'objets des PNJ Easy NPC (leurs mains ne passent pas par la couche vanilla). */
@Pseudo
@Mixin(targets = "de.markusbordihn.easynpc.client.renderer.entity.layers.EasyNPCItemAttachmentLayer")
public abstract class EasyNpcObjetsMixin {
    @Redirect(method = "render(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/MultiBufferSource;ILnet/minecraft/world/entity/LivingEntity;FFFFFF)V",
            at = @At(value = "INVOKE", target = "Lnet/minecraft/world/entity/LivingEntity;getMainHandItem()Lnet/minecraft/world/item/ItemStack;"), require = 0)
    private ItemStack atheriaEmotes$main(LivingEntity e) {
        return Emotes.objet(e, true, e.getMainHandItem());
    }

    @Redirect(method = "render(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/MultiBufferSource;ILnet/minecraft/world/entity/LivingEntity;FFFFFF)V",
            at = @At(value = "INVOKE", target = "Lnet/minecraft/world/entity/LivingEntity;getOffhandItem()Lnet/minecraft/world/item/ItemStack;"), require = 0)
    private ItemStack atheriaEmotes$autre(LivingEntity e) {
        return Emotes.objet(e, false, e.getOffhandItem());
    }
}
