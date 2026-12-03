package fr.atheria.ile;

import com.mojang.serialization.Codec;
import net.minecraft.core.BlockPos;
import net.minecraft.core.BlockPos.MutableBlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.WorldGenRegion;
import net.minecraft.tags.BlockTags;
import net.minecraft.world.level.WorldGenLevel;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.BushBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.chunk.LevelChunk;
import net.minecraft.world.level.levelgen.RandomState;
import net.minecraft.world.level.levelgen.Heightmap.Types;
import net.minecraft.world.level.levelgen.feature.Feature;
import net.minecraft.world.level.levelgen.feature.FeaturePlaceContext;
import net.minecraft.world.level.levelgen.feature.configurations.NoneFeatureConfiguration;

public final class RouteFeature extends Feature<NoneFeatureConfiguration> {
   private static final int MARGE = 12;
   private static final int DEBLAI_MAX = 48;
   private static final int REMBLAI_MAX = 40;
   private static final BlockState AIR = Blocks.AIR.defaultBlockState();
   private static final BlockState ASPHALTE = Blocks.BLACK_CONCRETE_POWDER.defaultBlockState();
   private static final BlockState TUF = Blocks.TUFF.defaultBlockState();
   private static final BlockState GRAVIER = Blocks.GRAVEL.defaultBlockState();
   private static final BlockState TERRE_GROSSIERE = Blocks.COARSE_DIRT.defaultBlockState();
   private static final BlockState LIGNE = Blocks.LIGHT_GRAY_CONCRETE_POWDER.defaultBlockState();
   private static final BlockState HERBE_BLOC = Blocks.GRASS_BLOCK.defaultBlockState();
   private static final BlockState TERRE = Blocks.DIRT.defaultBlockState();
   private static final BlockState PIERRE = Blocks.STONE.defaultBlockState();
   private static final BlockState PONT = Blocks.POLISHED_ANDESITE.defaultBlockState();
   private static final BlockState HERBE = Blocks.SHORT_GRASS.defaultBlockState();
   private static final BlockState TERRE_RACINES = Blocks.ROOTED_DIRT.defaultBlockState();
   private static final ThreadLocal<boolean[]> EAU = ThreadLocal.withInitial(() -> new boolean[1]);
   static final int FL = 18;
   private static final ThreadLocal<LevelChunk> DIRECT = new ThreadLocal<>();
   private static final BlockState PARAPET = Blocks.ANDESITE_WALL.defaultBlockState();

   public RouteFeature(Codec<NoneFeatureConfiguration> var1) {
      super(var1);
   }

   static boolean bassins(WorldGenLevel var0, CarteIle var1, int var2, int var3) {
      boolean var4 = false;
      MutableBlockPos var5 = new MutableBlockPos();
      BlockState var6 = Blocks.WATER.defaultBlockState();
      BlockState var7 = Blocks.SAND.defaultBlockState();
      BlockState var8 = Blocks.AIR.defaultBlockState();

      for (int var9 = var2 - 8; var9 < var2 + 24; var9++) {
         for (int var10 = var3 - 8; var10 < var3 + 24; var10++) {
            boolean var11 = var9 >= var2 && var9 < var2 + 16 && var10 >= var3 && var10 < var3 + 16;
            double[] var12 = var1.bassinA(var9, var10);
            if (var12 == null) {
               if (var11 && var1.bordBassin(var9, var10, 3) && !var1.dansLot(var9, var10)) {
                  int var17 = 62;

                  for (double[] var22 : var1.bassins) {
                     var17 = (int)var22[7];
                  }

                  int var19 = var0.getHeight(Types.OCEAN_FLOOR_WG, var9, var10) - 1;
                  if (var19 < var17) {
                     for (int var23 = var19 + 1; var23 <= var17; var23++) {
                        var5.set(var9, var23, var10);
                        BlockState var25 = var0.getBlockState(var5);
                        if ((!var25.is(Blocks.WATER) || !var25.getFluidState().isSource())
                           && (var25.isAir() || var25.canBeReplaced() || var25.is(BlockTags.LEAVES))) {
                           var0.setBlock(var5, var6, 2);
                           var4 = true;
                        }
                     }
                  }
               }
            } else {
               int var13 = CarteIle.fondBassin(var12, var9, var10);
               int var14 = (int)var12[7];
               if (var11) {
                  for (int var15 = var13 - 1; var15 <= var13; var15++) {
                     var0.setBlock(var5.set(var9, var15, var10), var7, 2);
                  }
               }

               for (int var20 = var13 + 1; var20 <= var14; var20++) {
                  var5.set(var9, var20, var10);
                  BlockState var16 = var0.getBlockState(var5);
                  if (!var16.is(Blocks.WATER) || !var16.getFluidState().isSource()) {
                     var0.setBlock(var5, var6, 2);
                  }
               }

               for (int var21 = var14 + 1; var21 <= var14 + 8; var21++) {
                  var5.set(var9, var21, var10);
                  BlockState var24 = var0.getBlockState(var5);
                  if (!var24.isAir() && (var11 || var24.is(BlockTags.LEAVES) || var24.is(BlockTags.LOGS) || var24.canBeReplaced())) {
                     var0.setBlock(var5, var8, 2);
                  }
               }

               var4 = true;
            }
         }
      }

      return var4;
   }

   public boolean place(FeaturePlaceContext<NoneFeatureConfiguration> var1) {
      CarteIle var2 = CarteIle.active();
      if (var2 == null) {
         return false;
      } else {
         WorldGenLevel var3 = var1.level();
         BlockPos var4 = var1.origin();
         int var5 = var4.getX() & -16;
         int var6 = var4.getZ() & -16;
         ChunkGenerator var7 = var1.chunkGenerator();
         RandomState var8 = var3 instanceof WorldGenRegion var9 ? var9.getLevel().getChunkSource().randomState() : null;
         if (var8 == null) {
            return false;
         } else {
            ServerLevel var23 = ((WorldGenRegion)var3).getLevel();
            int var10 = var7.getSeaLevel();
            boolean var11 = Rivieres.poser(var3, var2, var5, var6, var7, var8, var10);
            if (!var2.bassins.isEmpty()) {
               var11 |= bassins(var3, var2, var5, var6);
            }

            double[] var12 = new double[1];
            MutableBlockPos var13 = new MutableBlockPos();

            for (Route var15 : var2.routes) {
               if (var15.pres(var5 + 8, var6 + 8)
                  || var15.pres(var5, var6)
                  || var15.pres(var5 + 15, var6 + 15)
                  || var15.pres(var5, var6 + 15)
                  || var15.pres(var5 + 15, var6)) {
                  for (int var16 = var6 - 12; var16 < var6 + 16 + 12; var16++) {
                     for (int var17 = var5 - 12; var17 < var5 + 16 + 12; var17++) {
                        int var18 = var15.proche(var17, var16, var12);
                        if (var18 >= 0 && !var2.dansLot(var17, var16)) {
                           double var19 = Math.sqrt(var12[0]);
                           boolean var21 = var17 >= var5 && var17 < var5 + 16 && var16 >= var6 && var16 < var6 + 16;
                           int var22 = var15.y(var18, var7, var3, var8, var10, var23);
                           if (!var21) {
                              if (var19 <= (double)var15.demiLargeur + 0.5 + (double)(var15.tablier[var18] ? 1 : var15.basCotes)) {
                                 degager(var3, var13, var17, var16, var22);
                              }
                           } else {
                              var11 |= var15.tablier[var18]
                                 ? tablier(var3, var2, var15, var13, var17, var16, var18, var19, var22, Types.WORLD_SURFACE_WG)
                                 : colonne(var3, var2, var15, var13, var17, var16, var18, var19, var22, Types.WORLD_SURFACE_WG);
                           }
                        }
                     }
                  }
               }
            }

            return var11;
         }
      }
   }

   private static boolean vegetal(BlockState var0) {
      return var0.isAir()
         || var0.is(BlockTags.LEAVES)
         || var0.is(BlockTags.LOGS)
         || var0.canBeReplaced()
         || var0.is(Blocks.SNOW)
         || var0.is(BlockTags.FLOWERS)
         || var0.is(Blocks.BAMBOO)
         || var0.is(Blocks.VINE)
         || var0.is(Blocks.CACTUS)
         || var0.is(Blocks.SUGAR_CANE)
         || var0.is(BlockTags.SAPLINGS)
         || var0.getBlock() instanceof BushBlock
         || var0.is(Blocks.MUSHROOM_STEM)
         || var0.is(Blocks.BROWN_MUSHROOM_BLOCK)
         || var0.is(Blocks.RED_MUSHROOM_BLOCK);
   }

   private static int sol(WorldGenLevel var0, MutableBlockPos var1, int var2, int var3, int var4, boolean[] var5) {
      int var6 = var0.getMinBuildHeight();
      var5[0] = false;

      for (int var7 = var4; var7 > var6; var7--) {
         BlockState var8 = var0.getBlockState(var1.set(var2, var7, var3));
         if (!var8.getFluidState().isEmpty()) {
            var5[0] = true;
         } else if (!vegetal(var8)) {
            return var7;
         }
      }

      return var6;
   }

   private static int dessus(WorldGenLevel var0, MutableBlockPos var1, int var2, int var3, int var4, int var5) {
      int var6 = Math.min(var4 + var5, var0.getMaxBuildHeight() - 1);

      for (int var7 = var6; var7 > var4; var7--) {
         if (!var0.getBlockState(var1.set(var2, var7, var3)).isAir()) {
            return var7;
         }
      }

      return var4;
   }

   private static void pose(WorldGenLevel var0, BlockPos var1, BlockState var2, int var3) {
      LevelChunk var4 = DIRECT.get();
      if (var4 != null && var0 instanceof ServerLevel var5) {
         if (var1.getX() >> 4 == var4.getPos().x && var1.getZ() >> 4 == var4.getPos().z) {
            BlockPos var6 = var1.immutable();
            if (var4.getBlockEntity(var6) != null) {
               var4.removeBlockEntity(var6);
            }

            if (var4.setBlockState(var6, var2, false) != null) {
               var4.setUnsaved(true);
               var5.getChunkSource().blockChanged(var6);
               var5.getChunkSource().getLightEngine().checkBlock(var6);
            }
         }
      } else {
         var0.setBlock(var1, var2, var3);
      }
   }

   private static void degager(WorldGenLevel var0, MutableBlockPos var1, int var2, int var3, int var4) {
      int var5 = dessus(var0, var1, var2, var3, var4, 40);

      for (int var6 = var5; var6 > var4; var6--) {
         BlockState var7 = var0.getBlockState(var1.set(var2, var6, var3));
         if (!var7.isAir() && var7.getFluidState().isEmpty() && vegetal(var7)) {
            pose(var0, var1, AIR, 18);
         }
      }
   }

   private static boolean colonne(
      WorldGenLevel var0, CarteIle var1, Route var2, MutableBlockPos var3, int var4, int var5, int var6, double var7, int var9, Types var10
   ) {
      if (var7 > (double)var2.demiLargeur + 0.5 && var1.distanceRiviere(var4, var5) <= 10.0) {
         return false;
      } else {
         int var11 = Math.max(var0.getHeight(var10, var4, var5), dessus(var0, var3, var4, var5, var9, 48));
         boolean[] var12 = EAU.get();
         int var13 = sol(var0, var3, var4, var5, Math.max(var11, var9 + 2), var12);
         double var14 = (double)var2.demiLargeur + 0.5 + (double)var2.basCotes;
         if (var7 > var14) {
            double var22 = Math.min(1.0, (var7 - var14) / (double)var2.talus);
            var22 = var22 * var22 * (3.0 - 2.0 * var22);
            int var26 = (int)Math.round((double)var9 + (double)(var13 - var9) * var22);
            if (!var12[0] && var26 != var13) {
               if (var26 > var13) {
                  if (var26 - var13 > 40) {
                     return false;
                  }

                  for (int var27 = var13 + 1; var27 < var26; var27++) {
                     pose(var0, var3.set(var4, var27, var5), TERRE, 18);
                  }

                  pose(var0, var3.set(var4, var26, var5), HERBE_BLOC, 18);
               } else {
                  if (var13 - var26 > 48) {
                     return false;
                  }

                  for (int var28 = Math.max(var11, var13); var28 > var26; var28--) {
                     pose(var0, var3.set(var4, var28, var5), AIR, 18);
                  }

                  BlockState var29 = var0.getBlockState(var3.set(var4, var26, var5));
                  if (var29.is(BlockTags.DIRT) || var29.is(Blocks.SAND) || var29.is(Blocks.GRAVEL)) {
                     pose(var0, var3, HERBE_BLOC, 18);
                  }
               }

               return true;
            } else {
               return false;
            }
         } else {
            for (int var16 = Math.min(Math.max(var11, var13), var9 + 48); var16 > var9; var16--) {
               BlockState var17 = var0.getBlockState(var3.set(var4, var16, var5));
               if (!var17.isAir()) {
                  pose(var0, var3, AIR, 18);
               }
            }

            boolean var21 = var7 <= (double)var2.demiLargeur + 0.5;
            pose(var0, var3.set(var4, var9, var5), var21 ? surface(var1, var4, var5, var7, var2.abs[var6]) : basCote(var1, var4, var5), 18);
            boolean var24 = false;

            for (int var18 = var9 - 1; var18 >= var9 - 40 && var18 > var0.getMinBuildHeight(); var18--) {
               BlockState var19 = var0.getBlockState(var3.set(var4, var18, var5));
               if (!var19.getFluidState().isEmpty()) {
                  var24 = true;
                  break;
               }

               if (!vegetal(var19) && var18 < var9 - 2) {
                  break;
               }

               pose(var0, var3, var18 >= var9 - 2 ? (var21 ? PIERRE : TERRE) : (var21 ? PIERRE : TERRE), 18);
            }

            if (var24) {
               pose(var0, var3.set(var4, var9 - 1, var5), PONT, 18);
            }

            double var25 = var1.bruit((double)var4 * 1.37, (double)var5 * 1.37, 517L);
            BlockState var20 = var0.getBlockState(var3.set(var4, var9, var5));
            if (var20.is(Blocks.GRASS_BLOCK) && var25 > 0.55 || var20.is(Blocks.COARSE_DIRT) && var21 && var25 > 0.75) {
               pose(var0, var3.set(var4, var9 + 1, var5), HERBE, 18);
            }

            return true;
         }
      }
   }

   private static boolean tablier(
      WorldGenLevel var0, CarteIle var1, Route var2, MutableBlockPos var3, int var4, int var5, int var6, double var7, int var9, Types var10
   ) {
      double var11 = (double)var2.demiLargeur + 0.5;
      if (var7 > var11 + 1.0) {
         return false;
      } else {
         int var13 = Math.max(var0.getHeight(var10, var4, var5), dessus(var0, var3, var4, var5, var9, 48));

         for (int var14 = Math.min(var13, var9 + 48); var14 > var9; var14--) {
            BlockState var15 = var0.getBlockState(var3.set(var4, var14, var5));
            if (!var15.isAir()) {
               pose(var0, var3, AIR, 18);
            }
         }

         if (var7 <= var11) {
            pose(var0, var3.set(var4, var9, var5), surface(var1, var4, var5, var7, var2.abs[var6]), 18);
         } else {
            pose(var0, var3.set(var4, var9, var5), PONT, 18);
            pose(var0, var3.set(var4, var9 + 1, var5), PARAPET, 18);
         }

         pose(var0, var3.set(var4, var9 - 1, var5), PONT, 18);

         for (int var16 = var9 - 2; var16 >= var9 - 4; var16--) {
            BlockState var17 = var0.getBlockState(var3.set(var4, var16, var5));
            if (!var17.isAir() && var17.getFluidState().isEmpty()) {
               pose(var0, var3, AIR, 18);
            } else if (!var17.isAir() && !var17.getFluidState().isSource()) {
               pose(var0, var3, AIR, 18);
            }
         }

         return true;
      }
   }

   static int finir(ServerLevel var0, CarteIle var1, int var2, int var3) {
      LevelChunk var4 = var0.getChunkSource().getChunkNow(var2, var3);
      if (var4 == null) {
         return 0;
      } else {
         DIRECT.set(var4);

         int var5;
         try {
            var5 = finirDans(var0, var1, var2, var3);
         } finally {
            DIRECT.remove();
         }

         return var5;
      }
   }

   private static int finirDans(ServerLevel var0, CarteIle var1, int var2, int var3) {
      int var4 = var2 << 4;
      int var5 = var3 << 4;
      int var6 = 0;
      double[] var7 = new double[1];
      MutableBlockPos var8 = new MutableBlockPos();

      for (Route var10 : var1.routes) {
         if (var10.profilPret()
            && (
               var10.pres(var4 + 8, var5 + 8)
                  || var10.pres(var4, var5)
                  || var10.pres(var4 + 15, var5 + 15)
                  || var10.pres(var4, var5 + 15)
                  || var10.pres(var4 + 15, var5)
            )) {
            for (int var11 = var5; var11 < var5 + 16; var11++) {
               for (int var12 = var4; var12 < var4 + 16; var12++) {
                  int var13 = var10.proche(var12, var11, var7);
                  if (var13 >= 0 && !var1.dansLot(var12, var11)) {
                     double var14 = Math.sqrt(var7[0]);
                     int var16 = var10.y(var13);
                     if (var10.tablier[var13]) {
                        if (tablier(var0, var1, var10, var8, var12, var11, var13, var14, var16, Types.WORLD_SURFACE)) {
                           var6++;
                        }
                     } else if (var14 <= (double)var10.demiLargeur + 0.5 + (double)var10.basCotes
                        && colonne(var0, var1, var10, var8, var12, var11, var13, var14, var16, Types.WORLD_SURFACE)) {
                        var6++;
                     }
                  }
               }
            }
         }
      }

      return var6;
   }

   private static BlockState surface(CarteIle var0, int var1, int var2, double var3, float var5) {
      double var6 = Math.abs(var0.bruit((double)var1 / 9.0, (double)var2 / 9.0, 511L) + 0.5 * var0.bruit((double)var1 / 3.5, (double)var2 / 3.5, 512L));
      if (var6 < 0.035) {
         return GRAVIER;
      } else {
         double var8 = var0.bruit((double)var1 / 6.0, (double)var2 / 6.0, 513L) * 0.6 + var0.bruit((double)var1 * 0.9, (double)var2 * 0.9, 514L) * 0.4;
         if (var3 < 0.8 && (int)(var5 / 4.0F) % 3 == 0 && var0.bruit((double)var1 * 0.7, (double)var2 * 0.7, 515L) > 0.1) {
            return LIGNE;
         } else if (var8 > 0.55) {
            return TERRE_GROSSIERE;
         } else if (var8 > 0.35) {
            return GRAVIER;
         } else {
            return var8 < -0.45 ? TUF : ASPHALTE;
         }
      }
   }

   private static BlockState basCote(CarteIle var0, int var1, int var2) {
      double var3 = var0.bruit((double)var1 / 5.0, (double)var2 / 5.0, 516L);
      if (var3 > 0.5) {
         return TERRE_RACINES;
      } else {
         return var3 > 0.3 ? TERRE : HERBE_BLOC;
      }
   }
}
