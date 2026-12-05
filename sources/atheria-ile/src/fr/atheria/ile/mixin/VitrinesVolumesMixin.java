package fr.atheria.ile.mixin;

import fr.atheria.ile.PoseVolumes;
import net.minecraft.world.level.WorldGenLevel;
import net.minecraft.world.level.chunk.ChunkAccess;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Pseudo
@Mixin(
   targets = {"fr.atheria.monde.FinitionVitrines"},
   remap = false
)
public abstract class VitrinesVolumesMixin {
   @Inject(
      method = {"finir"},
      at = {@At("HEAD")},
      require = 0
   )
   private static void atheriaIle$leverReserve(WorldGenLevel var0, ChunkAccess var1, CallbackInfo var2) {
      if (PoseVolumes.autoriseNamespace("atheria_monde")) {
         PoseVolumes.entrer();
      }
   }

   @Inject(
      method = {"finir"},
      at = {@At("RETURN")},
      require = 0
   )
   private static void atheriaIle$retablirReserve(WorldGenLevel var0, ChunkAccess var1, CallbackInfo var2) {
      if (PoseVolumes.autoriseNamespace("atheria_monde")) {
         PoseVolumes.sortir();
      }
   }
}
