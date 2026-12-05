package fr.atheria.ile.mixin;

import fr.atheria.ile.CarteIle;
import java.util.function.Function;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.BlockPos.MutableBlockPos;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.chunk.CarvingMask;
import net.minecraft.world.level.chunk.ChunkAccess;
import net.minecraft.world.level.levelgen.Aquifer;
import net.minecraft.world.level.levelgen.carver.CarverConfiguration;
import net.minecraft.world.level.levelgen.carver.CarvingContext;
import net.minecraft.world.level.levelgen.carver.WorldCarver;
import org.apache.commons.lang3.mutable.MutableBoolean;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin({WorldCarver.class})
public abstract class CarversVolumesMixin {
   @Inject(
      method = {"carveBlock"},
      at = {@At("HEAD")},
      cancellable = true
   )
   private void atheriaIle$pasDansLesVolumes(
      CarvingContext var1,
      CarverConfiguration var2,
      ChunkAccess var3,
      Function<BlockPos, Holder<Biome>> var4,
      CarvingMask var5,
      MutableBlockPos var6,
      MutableBlockPos var7,
      Aquifer var8,
      MutableBoolean var9,
      CallbackInfoReturnable<Boolean> var10
   ) {
      CarteIle var11 = CarteIle.active();
      if (var11 != null && var11.volumes.reserve(var6.getX(), var6.getY(), var6.getZ())) {
         var10.setReturnValue(false);
      }
   }
}
