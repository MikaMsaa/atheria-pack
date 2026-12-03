package fr.atheria.ile.mixin;

import fr.atheria.ile.CarteIle;
import fr.atheria.ile.PoseVolumes;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.WorldGenRegion;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.Heightmap.Types;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin({WorldGenRegion.class})
public abstract class RegionVolumesMixin {
   @Inject(
      method = {"setBlock(Lnet/minecraft/core/BlockPos;Lnet/minecraft/world/level/block/state/BlockState;II)Z"},
      at = {@At("HEAD")},
      cancellable = true
   )
   private void atheriaIle$pasDansLesVolumes(BlockPos var1, BlockState var2, int var3, int var4, CallbackInfoReturnable<Boolean> var5) {
      CarteIle var6 = CarteIle.active();
      if (var6 != null && !var6.volumes.vide()) {
         int var7 = var1.getX();
         int var8 = var1.getY();
         int var9 = var1.getZ();
         if (var6.volumes.reserve(var7, var8, var9)) {
            if (!PoseVolumes.levee()) {
               int var10 = ((WorldGenRegion)(Object)this).getHeight(Types.OCEAN_FLOOR_WG, var7, var9);
               if (var8 < var10 - 2) {
                  var5.setReturnValue(false);
               }
            }
         }
      }
   }
}
