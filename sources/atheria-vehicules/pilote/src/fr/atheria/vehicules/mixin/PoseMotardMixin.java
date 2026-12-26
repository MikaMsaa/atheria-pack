package fr.atheria.vehicules.mixin;

import fr.atheria.vehicules.Selle;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.world.entity.LivingEntity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

// après Immersive Vehicles (priorité 1000), qui met les mains sur un volant de voiture
@Mixin(value = HumanoidModel.class, priority = 1500)
public abstract class PoseMotardMixin {
    @Inject(method = "setupAnim(Lnet/minecraft/world/entity/LivingEntity;FFFFF)V", at = @At("TAIL"), require = 0)
    private void atheria$poseMotard(LivingEntity qui, float a, float b, float c, float d, float e, CallbackInfo ci) {
        Selle.poser(qui, (HumanoidModel<?>) (Object) this);
    }
}
