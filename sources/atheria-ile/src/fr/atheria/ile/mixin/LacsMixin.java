package fr.atheria.ile.mixin;

import fr.atheria.ile.CarteIle;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.tags.FluidTags;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.WorldGenLevel;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.levelgen.Heightmap.Types;
import net.minecraft.world.level.levelgen.feature.ConfiguredFeature;
import net.minecraft.world.level.levelgen.feature.Feature;
import net.minecraft.world.level.levelgen.feature.LakeFeature;
import net.minecraft.world.level.levelgen.feature.SpringFeature;
import net.minecraft.world.level.levelgen.feature.LakeFeature.Configuration;
import net.minecraft.world.level.levelgen.feature.configurations.SpringConfiguration;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin({ConfiguredFeature.class})
public abstract class LacsMixin {
   @Inject(
      method = {"place"},
      at = {@At("HEAD")},
      cancellable = true
   )
   private void atheriaIle$lacs(WorldGenLevel var1, ChunkGenerator var2, RandomSource var3, BlockPos var4, CallbackInfoReturnable<Boolean> var5) {
      CarteIle var6 = CarteIle.active();
      if (var6 != null && (!(var6.rnLacsHorsLots <= 0.0) || !(var6.rnLaveHorsVolcan <= 0.0))) {
         ConfiguredFeature var7 = (ConfiguredFeature)(Object)this;
         Feature var8 = var7.feature();
         ResourceLocation var9 = BuiltInRegistries.FEATURE.getKey(var7.feature());
         String var10 = var9 == null ? "" : var9.getPath();
         boolean var11 = var8 instanceof LakeFeature || var10.contains("lake") || var10.contains("pond");
         boolean var12 = var8 instanceof SpringFeature || var10.contains("spring");
         if (var11 || var12) {
            int var13 = var4.getX();
            int var14 = var4.getZ();
            if (var6.rnLacsHorsLots > 0.0 && var6.zoneSansLac(var13, var14)) {
               var5.setReturnValue(false);
            } else {
               if (var6.rnLaveHorsVolcan > 0.0 && !var6.dansVolcan(var13, var14)) {
                  boolean var15 = var10.contains("lava");

                  try {
                     if (var7.config() instanceof Configuration var16) {
                        var15 |= var16.fluid().getState(RandomSource.create(0L), var4).is(Blocks.LAVA);
                     }

                     if (var7.config() instanceof SpringConfiguration var19) {
                        var15 |= var19.state.is(FluidTags.LAVA);
                     }
                  } catch (Exception var18) {
                  }

                  if (var15 && var4.getY() >= var1.getHeight(Types.WORLD_SURFACE_WG, var13, var14) - 12) {
                     var5.setReturnValue(false);
                  }
               }
            }
         }
      }
   }
}
