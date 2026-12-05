package fr.atheria.ile;

import com.mojang.serialization.Codec;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.BlockPos.MutableBlockPos;
import net.minecraft.core.Direction.Axis;
import net.minecraft.tags.BlockTags;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.WorldGenLevel;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.RotatedPillarBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.Heightmap.Types;
import net.minecraft.world.level.levelgen.feature.Feature;
import net.minecraft.world.level.levelgen.feature.FeaturePlaceContext;
import net.minecraft.world.level.levelgen.feature.configurations.NoneFeatureConfiguration;

public final class DetailsFeature extends Feature<NoneFeatureConfiguration> {
   public DetailsFeature(Codec<NoneFeatureConfiguration> var1) {
      super(var1);
   }

   public boolean place(FeaturePlaceContext<NoneFeatureConfiguration> var1) {
      CarteIle var2 = CarteIle.active();
      if (var2 != null
         && (
            !(var2.detailsDensite <= 0.0)
               || !(var2.rnSols <= 0.0)
               || !(var2.rnDebris <= 0.0)
               || !(var2.rnBancs <= 0.0)
               || !(var2.rnLagonVie <= 0.0)
               || !(var2.rnLagonPoissons <= 0.0)
               || !var2.sculptures.isEmpty()
               || !(var2.rnVegMarges <= 0.0)
         )) {
         WorldGenLevel var3 = var1.level();
         BlockPos var4 = var1.origin();
         int var5 = var4.getX() & -16;
         int var6 = var4.getZ() & -16;
         boolean var7 = var2.rnVegMarges > 0.0 && Nature.vegetationMarges(var2, var3, var1.chunkGenerator(), var5, var6);
         if (var2.chunkExclu(var5 >> 4, var6 >> 4)) {
            return var7;
         } else if (var2.forceNaturel((double)(var5 + 8), (double)(var6 + 8)) < 0.999) {
            return var7;
         } else {
            boolean var8 = var7;
            if (!var2.sculptures.isEmpty()) {
               var8 = var7 | Nature.palmiers(var2, var1.level(), var1.chunkGenerator(), var5, var6);
            }

            if (var2.rnLagonVie > 0.0) {
               var8 |= Nature.lagon(var2, var1.level(), var5, var6, var1.chunkGenerator().getSeaLevel());
            }

            if (var2.rnLagonPoissons > 0.0) {
               var8 |= Nature.poissons(var2, var1.level(), var5, var6, var1.chunkGenerator().getSeaLevel());
            }

            if (var2.rnBancs > 0.0) {
               var8 |= Nature.bancs(var2, var1.level(), var5, var6, var1.chunkGenerator().getSeaLevel());
            }

            if (var2.rnSols > 0.0) {
               var8 |= Nature.sols(var2, var1.level(), var5, var6, var1.chunkGenerator().getSeaLevel());
            }

            if (var2.rnDebris > 0.0) {
               var8 |= Nature.debris(var2, var1.level(), var5, var6, var1.chunkGenerator().getSeaLevel());
            }

            if (var2.detailsDensite <= 0.0) {
               return var8;
            } else {
               RandomSource var9 = RandomSource.create(var2.graineDetails(var5 >> 4, var6 >> 4));
               MutableBlockPos var10 = new MutableBlockPos();
               int var11 = (int)Math.floor(var2.detailsDensite) + (var9.nextDouble() < var2.detailsDensite - Math.floor(var2.detailsDensite) ? 1 : 0);

               for (int var12 = 0; var12 < var11; var12++) {
                  int var13 = var5 + 2 + var9.nextInt(12);
                  int var14 = var6 + 2 + var9.nextInt(12);
                  int var15 = var3.getHeight(Types.OCEAN_FLOOR_WG, var13, var14) - 1;
                  var10.set(var13, var15, var14);
                  BlockState var16 = var3.getBlockState(var10);
                  if (!var3.getFluidState(var10.above()).isEmpty()) {
                     if (var2.distanceBlocs((double)var13, (double)var14) > -14.0
                        && var15 >= var1.chunkGenerator().getSeaLevel() - 3
                        && (var16.is(Blocks.SAND) || var16.is(Blocks.GRAVEL))) {
                        var8 |= tache(var3, var9, var10, var13, var15, var14, Blocks.GRAVEL.defaultBlockState(), 2 + var9.nextInt(2));
                     }
                  } else if (var3.isEmptyBlock(var10.above()) || var3.getBlockState(var10.above()).canBeReplaced()) {
                     int var17 = var9.nextInt(100);
                     BlockState var18 = roche(var16, var9);
                     if (var18 != null) {
                        if (var17 < 38) {
                           var8 |= rocher(var3, var9, var10, var13, var15, var14, var18, var16);
                        } else if (var17 < 58) {
                           var8 |= tache(var3, var9, var10, var13, var15, var14, tacheSol(var16, var9), 2 + var9.nextInt(3));
                        } else if (var17 < 74) {
                           var8 |= affleurement(var3, var9, var10, var13, var15, var14, var18);
                        } else {
                           BlockState var19 = tronc(var3.getBiome(var10));
                           if (var19 != null && (var16.is(BlockTags.DIRT) || var16.is(Blocks.GRASS_BLOCK) || var16.is(Blocks.PODZOL))) {
                              var8 |= troncCouche(var3, var9, var10, var13, var15, var14, var19);
                           }
                        }
                     }
                  }
               }

               return var8;
            }
         }
      } else {
         return false;
      }
   }

   private static BlockState roche(BlockState var0, RandomSource var1) {
      if (!var0.is(Blocks.SAND) && !var0.is(Blocks.SANDSTONE)) {
         if (var0.is(Blocks.RED_SAND) || var0.is(BlockTags.TERRACOTTA)) {
            return var1.nextBoolean() ? Blocks.TERRACOTTA.defaultBlockState() : Blocks.RED_SANDSTONE.defaultBlockState();
         } else if (var0.is(Blocks.SNOW_BLOCK) || var0.is(Blocks.POWDER_SNOW) || var0.is(Blocks.PACKED_ICE)) {
            return var1.nextBoolean() ? Blocks.STONE.defaultBlockState() : Blocks.ANDESITE.defaultBlockState();
         } else if (var0.is(Blocks.BASALT) || var0.is(Blocks.SMOOTH_BASALT) || var0.is(Blocks.BLACKSTONE) || var0.is(Blocks.TUFF)) {
            return var1.nextInt(3) == 0 ? Blocks.TUFF.defaultBlockState() : Blocks.SMOOTH_BASALT.defaultBlockState();
         } else if (var0.is(Blocks.MUD) || var0.is(Blocks.MUDDY_MANGROVE_ROOTS)) {
            return var1.nextInt(4) == 0 ? Blocks.MOSSY_COBBLESTONE.defaultBlockState() : null;
         } else if (var0.is(Blocks.STONE) || var0.is(Blocks.ANDESITE) || var0.is(Blocks.CALCITE) || var0.is(Blocks.DIORITE) || var0.is(Blocks.GRANITE)) {
            return var0.getBlock().defaultBlockState();
         } else if (var0.is(Blocks.GRASS_BLOCK) || var0.is(BlockTags.DIRT) || var0.is(Blocks.PODZOL) || var0.is(Blocks.MOSS_BLOCK)) {
            int var2 = var1.nextInt(10);
            return var2 < 4
               ? Blocks.MOSSY_COBBLESTONE.defaultBlockState()
               : (var2 < 7 ? Blocks.STONE.defaultBlockState() : (var2 < 9 ? Blocks.ANDESITE.defaultBlockState() : Blocks.COBBLESTONE.defaultBlockState()));
         } else {
            return var0.is(Blocks.GRAVEL) ? Blocks.STONE.defaultBlockState() : null;
         }
      } else {
         return var1.nextBoolean() ? Blocks.SANDSTONE.defaultBlockState() : Blocks.SMOOTH_SANDSTONE.defaultBlockState();
      }
   }

   private static BlockState tacheSol(BlockState var0, RandomSource var1) {
      if (var0.is(Blocks.SAND)) {
         return var1.nextBoolean() ? Blocks.GRAVEL.defaultBlockState() : Blocks.SANDSTONE.defaultBlockState();
      } else if (var0.is(Blocks.GRASS_BLOCK)) {
         int var2 = var1.nextInt(3);
         return var2 == 0 ? Blocks.COARSE_DIRT.defaultBlockState() : (var2 == 1 ? Blocks.GRAVEL.defaultBlockState() : Blocks.PODZOL.defaultBlockState());
      } else if (var0.is(BlockTags.DIRT)) {
         return var1.nextBoolean() ? Blocks.GRAVEL.defaultBlockState() : Blocks.STONE.defaultBlockState();
      } else {
         return !var0.is(BlockTags.TERRACOTTA) && !var0.is(Blocks.RED_SAND) ? Blocks.GRAVEL.defaultBlockState() : Blocks.COARSE_DIRT.defaultBlockState();
      }
   }

   private static BlockState tronc(Holder<Biome> var0) {
      String var1 = var0.unwrapKey().map(var0x -> var0x.location().toString()).orElse("");
      if (var1.contains("desert")
         || var1.contains("cendre")
         || var1.contains("ash")
         || var1.contains("volcan")
         || var1.contains("snow")
         || var1.contains("frozen")
         || var1.contains("gel")
         || var1.contains("beach")
         || var1.contains("ocean")) {
         return null;
      } else if (var1.contains("jungle")) {
         return Blocks.JUNGLE_LOG.defaultBlockState();
      } else if (var1.contains("savanna") || var1.contains("baobab") || var1.contains("dry") || var1.contains("shrub")) {
         return Blocks.ACACIA_LOG.defaultBlockState();
      } else if (var1.contains("pine")
         || var1.contains("spruce")
         || var1.contains("taiga")
         || var1.contains("conifer")
         || var1.contains("plateau")
         || var1.contains("highland")) {
         return Blocks.SPRUCE_LOG.defaultBlockState();
      } else if (var1.contains("mangrove") || var1.contains("swamp") || var1.contains("marais") || var1.contains("bayou") || var1.contains("marecage")) {
         return Blocks.MANGROVE_LOG.defaultBlockState();
      } else {
         return var1.contains("birch") ? Blocks.BIRCH_LOG.defaultBlockState() : Blocks.OAK_LOG.defaultBlockState();
      }
   }

   private static boolean libre(WorldGenLevel var0, BlockPos var1) {
      BlockState var2 = var0.getBlockState(var1);
      return (var2.isAir() || var2.canBeReplaced()) && var0.getFluidState(var1).isEmpty();
   }

   private static boolean rocher(WorldGenLevel var0, RandomSource var1, MutableBlockPos var2, int var3, int var4, int var5, BlockState var6, BlockState var7) {
      double var8 = 1.0 + var1.nextDouble() * 1.4;
      double var10 = 1.0 + var1.nextDouble() * 1.4;
      double var12 = 0.9 + var1.nextDouble() * 1.2;
      int var14 = (int)Math.ceil(var8);
      int var15 = (int)Math.ceil(var10);
      int var16 = (int)Math.ceil(var12);
      boolean var17 = false;

      for (int var18 = -1; var18 <= var16; var18++) {
         for (int var19 = -var14; var19 <= var14; var19++) {
            for (int var20 = -var15; var20 <= var15; var20++) {
               double var21 = (double)(var19 * var19) / (var8 * var8)
                  + (double)(var20 * var20) / (var10 * var10)
                  + ((double)var18 + 0.3) * ((double)var18 + 0.3) / (var12 * var12);
               if (!(var21 > 1.0 + var1.nextDouble() * 0.25)) {
                  int var23 = var3 + var19;
                  int var24 = var5 + var20;
                  if (var23 >> 4 == var3 >> 4 && var24 >> 4 == var5 >> 4) {
                     var2.set(var23, var4 + var18, var24);
                     if (var18 <= 0 || libre(var0, var2)) {
                        var0.setBlock(var2, var1.nextInt(5) == 0 && var6.is(Blocks.STONE) ? Blocks.ANDESITE.defaultBlockState() : var6, 2);
                        var17 = true;
                     }
                  }
               }
            }
         }
      }

      return var17;
   }

   private static boolean affleurement(WorldGenLevel var0, RandomSource var1, MutableBlockPos var2, int var3, int var4, int var5, BlockState var6) {
      int var7 = 3 + var1.nextInt(5);
      boolean var8 = false;

      for (int var9 = 0; var9 < var7; var9++) {
         int var10 = var3 + var1.nextInt(5) - 2;
         int var11 = var5 + var1.nextInt(5) - 2;
         if (var10 >> 4 == var3 >> 4 && var11 >> 4 == var5 >> 4) {
            int var12 = var0.getHeight(Types.OCEAN_FLOOR_WG, var10, var11);
            if (Math.abs(var12 - 1 - var4) <= 2) {
               int var13 = 1 + var1.nextInt(var9 == 0 ? 3 : 2);

               for (int var14 = 0; var14 < var13; var14++) {
                  var2.set(var10, var12 + var14, var11);
                  if (!libre(var0, var2)) {
                     break;
                  }

                  var0.setBlock(var2, var6, 2);
                  var8 = true;
               }
            }
         }
      }

      return var8;
   }

   private static boolean tache(WorldGenLevel var0, RandomSource var1, MutableBlockPos var2, int var3, int var4, int var5, BlockState var6, int var7) {
      boolean var8 = false;

      for (int var9 = -var7; var9 <= var7; var9++) {
         for (int var10 = -var7; var10 <= var7; var10++) {
            if (var9 * var9 + var10 * var10 <= var7 * var7 + var1.nextInt(3) - 1) {
               int var11 = var3 + var9;
               int var12 = var5 + var10;
               if (var11 >> 4 == var3 >> 4 && var12 >> 4 == var5 >> 4) {
                  int var13 = var0.getHeight(Types.OCEAN_FLOOR_WG, var11, var12) - 1;
                  if (Math.abs(var13 - var4) <= 1) {
                     var2.set(var11, var13, var12);
                     BlockState var14 = var0.getBlockState(var2);
                     if (var14.is(Blocks.GRASS_BLOCK)
                        || var14.is(BlockTags.DIRT)
                        || var14.is(Blocks.SAND)
                        || var14.is(Blocks.PODZOL)
                        || var14.is(BlockTags.TERRACOTTA)
                        || var14.is(Blocks.RED_SAND)) {
                        var0.setBlock(var2, var6, 2);
                        var8 = true;
                        var2.set(var11, var13 + 1, var12);
                        BlockState var15 = var0.getBlockState(var2);
                        if (!var15.isAir()
                           && var15.canBeReplaced()
                           && var0.getFluidState(var2).isEmpty()
                           && !var6.is(Blocks.PODZOL)
                           && !var6.is(Blocks.COARSE_DIRT)) {
                           var0.setBlock(var2, Blocks.AIR.defaultBlockState(), 2);
                        }
                     }
                  }
               }
            }
         }
      }

      return var8;
   }

   private static boolean troncCouche(WorldGenLevel var0, RandomSource var1, MutableBlockPos var2, int var3, int var4, int var5, BlockState var6) {
      boolean var7 = var1.nextBoolean();
      int var8 = 3 + var1.nextInt(4);
      int var9 = var7 ? 1 : 0;
      int var10 = var7 ? 0 : 1;
      int var11 = var3 - (var7 ? var8 / 2 : 0);
      int var12 = var5 - (var7 ? 0 : var8 / 2);

      for (int var13 = 0; var13 < var8; var13++) {
         int var14 = var11 + var9 * var13;
         int var15 = var12 + var10 * var13;
         if (var14 >> 4 != var3 >> 4 || var15 >> 4 != var5 >> 4) {
            return false;
         }

         int var16 = var0.getHeight(Types.OCEAN_FLOOR_WG, var14, var15);
         if (var16 != var4 + 1) {
            return false;
         }

         var2.set(var14, var16, var15);
         if (!libre(var0, var2)) {
            return false;
         }
      }

      BlockState var17 = (BlockState)var6.setValue(RotatedPillarBlock.AXIS, var7 ? Axis.X : Axis.Z);

      for (int var18 = 0; var18 < var8; var18++) {
         var2.set(var11 + var9 * var18, var4 + 1, var12 + var10 * var18);
         var0.setBlock(var2, var17, 2);
         if (var1.nextInt(3) == 0) {
            var2.move(0, 1, 0);
            if (libre(var0, var2)) {
               var0.setBlock(var2, Blocks.MOSS_CARPET.defaultBlockState(), 2);
            }
         }
      }

      return true;
   }
}
