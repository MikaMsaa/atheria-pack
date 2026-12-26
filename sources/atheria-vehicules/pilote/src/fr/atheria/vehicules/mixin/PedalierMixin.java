package fr.atheria.vehicules.mixin;

import minecrafttransportsimulator.entities.instances.PartEngine;
import minecrafttransportsimulator.jsondefs.JSONPart;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

// en selle, Immersive Vehicles refusait de démarrer un moteur sans carburant même s'il n'en utilise pas : « plus d'essence » sur un vélo
@Mixin(value = PartEngine.class, remap = false)
public abstract class PedalierMixin {
    @Inject(method = "autoStartEngine", at = @At("HEAD"), cancellable = true, require = 0)
    private void atheria$sansCarburant(CallbackInfo ci) {
        var m = (PartEngine) (Object) this;
        if (((JSONPart) m.definition).engine.type != JSONPart.EngineType.MAGIC) return;
        if (!m.running && !m.outOfHealth && !m.vehicleOn.outOfHealth) m.magnetoVar.setTo(1.0, false);
        ci.cancel();
    }
}
