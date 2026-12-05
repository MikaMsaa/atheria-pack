package fr.atheria.ile.mixin;

import fr.atheria.ile.CarteIle;
import java.util.function.Function;
import net.minecraft.core.BlockPos;
import net.minecraft.core.BlockPos.MutableBlockPos;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.feature.OreFeature;
import net.minecraft.world.level.levelgen.feature.configurations.OreConfiguration;
import net.minecraft.world.level.levelgen.feature.configurations.OreConfiguration.TargetBlockState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin({OreFeature.class})
public abstract class MineraisVolumesMixin {
   @Inject(
      method = {"canPlaceOre"},
      at = {@At("HEAD")},
      cancellable = true
   )
   private static void atheriaIle$pasDeMinerai(
      BlockState var0,
      Function<BlockPos, BlockState> var1,
      RandomSource var2,
      OreConfiguration var3,
      TargetBlockState var4,
      MutableBlockPos var5,
      CallbackInfoReturnable<Boolean> var6
   ) {
      CarteIle var7 = CarteIle.active();
      if (var7 != null && var7.volumes.reserve(var5.getX(), var5.getY(), var5.getZ())) {
         var6.setReturnValue(false);
      }
   }
}
