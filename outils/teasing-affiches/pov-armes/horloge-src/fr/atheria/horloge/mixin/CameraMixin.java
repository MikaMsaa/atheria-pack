package fr.atheria.horloge.mixin;
import fr.atheria.horloge.Vue;
import net.minecraft.client.Camera;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.BlockGetter;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(value = Camera.class, priority = 3000)
public abstract class CameraMixin {
    @Shadow private boolean detached;
    @Shadow protected abstract void setPosition(double x, double y, double z);
    @Shadow(remap = false) protected abstract void setRotation(float yaw, float pitch, float roll);
    @Inject(method = "setup", at = @At("RETURN"))
    private void atheria$vue(BlockGetter n, Entity e, boolean d, boolean m, float pt, CallbackInfo ci) {
        if (!Vue.active) return;
        detached = true; setRotation(Vue.lacet, Vue.tangage, Vue.roulis); setPosition(Vue.x, Vue.y, Vue.z);
    }
}
