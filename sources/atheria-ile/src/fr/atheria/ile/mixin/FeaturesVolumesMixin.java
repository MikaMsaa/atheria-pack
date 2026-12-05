package fr.atheria.ile.mixin;

import fr.atheria.ile.CarteIle;
import fr.atheria.ile.PoseVolumes;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.WorldGenLevel;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.levelgen.feature.ConfiguredFeature;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin({ConfiguredFeature.class})
public abstract class FeaturesVolumesMixin {
   private static boolean atheriaIle$autorisee(ConfiguredFeature<?, ?> var0) {
      CarteIle var1 = CarteIle.active();
      return var1 != null && !var1.volumes.vide() && PoseVolumes.autorise(BuiltInRegistries.FEATURE.getKey(var0.feature()));
   }

   @Inject(
      method = {"place"},
      at = {@At("HEAD")}
   )
   private void atheriaIle$leverReserve(WorldGenLevel var1, ChunkGenerator var2, RandomSource var3, BlockPos var4, CallbackInfoReturnable<Boolean> var5) {
      if (atheriaIle$autorisee((ConfiguredFeature<?, ?>)(Object)this)) {
         PoseVolumes.entrer();
      }
   }

   @Inject(
      method = {"place"},
      at = {@At("RETURN")}
   )
   private void atheriaIle$retablirReserve(WorldGenLevel var1, ChunkGenerator var2, RandomSource var3, BlockPos var4, CallbackInfoReturnable<Boolean> var5) {
      if (atheriaIle$autorisee((ConfiguredFeature<?, ?>)(Object)this)) {
         PoseVolumes.sortir();
      }
   }
}
