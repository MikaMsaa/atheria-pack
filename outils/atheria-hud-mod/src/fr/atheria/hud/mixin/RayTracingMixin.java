package fr.atheria.hud.mixin;

import net.minecraft.client.Minecraft;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Jade abandonne quand le regard ne touche rien (pas de bloc à portée) : ses rappels de visée ne sont alors pas appelés,
 * et les véhicules MTS, que Minecraft ne sait pas viser, n'auraient jamais d'infobulle. On remplace ce « rien » par
 * un raté de bloc (MISS) : Jade appelle alors nos rappels (JadeAtheria), qui cherchent un véhicule sous le regard.
 */
@Mixin(targets = "snownee.jade.overlay.RayTracing", remap = false)
public abstract class RayTracingMixin {
    @Shadow(remap = false)
    private HitResult target;

    @Inject(method = "fire", at = @At("RETURN"), remap = false)
    private void atheria$ratePlutotQueRien(CallbackInfo ci) {
        if (target != null) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null) return;
        Vec3 oeil = mc.player.getEyePosition(1f);
        Vec3 fin = oeil.add(mc.player.getViewVector(1f).scale(5.0));
        target = BlockHitResult.miss(fin, Direction.getNearest(fin.x - oeil.x, fin.y - oeil.y, fin.z - oeil.z), BlockPos.containing(fin));
    }
}
