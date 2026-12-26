package fr.atheria.vehicules.mixin;

import mcinterface1211.InterfaceRender;
import minecrafttransportsimulator.baseclasses.Point3D;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.LevelRenderer;
import net.minecraft.core.BlockPos;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

// Immersive Vehicles lit la lumière brute des blocs : phares, lampes et torches tenues en main n'éclairaient jamais ses véhicules
@Mixin(value = InterfaceRender.class, remap = false)
public abstract class EclairageMixin {
    @Inject(method = "getLightingAtPosition", at = @At("HEAD"), cancellable = true, require = 0)
    private void atheria$lumiereVivante(Point3D p, CallbackInfoReturnable<Integer> r) {
        var monde = Minecraft.getInstance().level;
        if (monde != null) r.setReturnValue(LevelRenderer.getLightColor(monde, BlockPos.containing(p.x, p.y, p.z)));
    }
}
