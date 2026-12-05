package fr.atheria.ile;

import java.util.Arrays;
import net.minecraft.core.BlockPos.MutableBlockPos;
import net.minecraft.tags.BlockTags;
import net.minecraft.tags.FluidTags;
import net.minecraft.world.level.LevelHeightAccessor;
import net.minecraft.world.level.WorldGenLevel;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.BushBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.levelgen.RandomState;
import net.minecraft.world.level.levelgen.Heightmap.Types;

final class Rivieres {
   static final int LIT = 6;
   static final int BERGE = 18;
   static final int ANNEAU = 24;
   static final int CREUSE_MAX = 12;
   static final int REMBLAI_MAX = 4;
   private static final short INCONNU = -32768;
   private static volatile short[] solPixel;
   private static volatile CarteIle carteCache;
   private static final BlockState AIR = Blocks.AIR.defaultBlockState();
   private static final BlockState EAU = Blocks.WATER.defaultBlockState();
   private static final BlockState GRAVIER = Blocks.GRAVEL.defaultBlockState();
   private static final BlockState SABLE = Blocks.SAND.defaultBlockState();
   private static final BlockState TERRE = Blocks.DIRT.defaultBlockState();
   private static final BlockState HERBE = Blocks.GRASS_BLOCK.defaultBlockState();

   private Rivieres() {
   }

   private static boolean eauPx(CarteIle var0, int var1) {
      return var0.dRiviere[var1] < 0.5F || var0.dLac[var1] < 0.5F;
   }

   private static int sol(CarteIle var0, int var1, ChunkGenerator var2, LevelHeightAccessor var3, RandomState var4) {
      short[] var5 = solPixel;
      if (var5 == null || carteCache != var0) {
         synchronized (Rivieres.class) {
            if (solPixel == null || carteCache != var0) {
               short[] var7 = new short[var0.w * var0.h];
               Arrays.fill(var7, (short)-32768);
               solPixel = var7;
               carteCache = var0;
            }

            var5 = solPixel;
         }
      }

      short var12 = var5[var1];
      if (var12 == -32768) {
         int var13 = var1 % var0.w;
         int var8 = var1 / var0.w;
         int var9 = (int)Math.floor(var0.origineX + ((double)var13 + 0.5) * (double)var0.bpp);
         int var10 = (int)Math.floor(var0.origineZ + ((double)var8 + 0.5) * (double)var0.bpp);
         var12 = (short)(var2.getBaseHeight(var9, var10, Types.OCEAN_FLOOR_WG, var3, var4) - 1);
         var5[var1] = var12;
      }

      return var12;
   }

   private static int niveau(CarteIle var0, int var1, int var2, ChunkGenerator var3, LevelHeightAccessor var4, RandomState var5) {
      int var6 = var1 % var0.w;
      int var7 = var1 / var0.w;
      int var8 = Integer.MAX_VALUE;

      for (int var9 = -1; var9 <= 1; var9++) {
         for (int var10 = -1; var10 <= 1; var10++) {
            int var11 = var6 + var10;
            int var12 = var7 + var9;
            if (var11 >= 0 && var12 >= 0 && var11 < var0.w && var12 < var0.h) {
               int var13 = var12 * var0.w + var11;
               if (eauPx(var0, var13)) {
                  var8 = Math.min(var8, sol(var0, var13, var3, var4, var5));
               }
            }
         }
      }

      return Math.max(var2, var8);
   }

   private static boolean vegetal(BlockState var0) {
      return var0.isAir()
         || var0.is(BlockTags.LEAVES)
         || var0.is(BlockTags.LOGS)
         || var0.canBeReplaced()
         || var0.is(BlockTags.FLOWERS)
         || var0.is(BlockTags.SAPLINGS)
         || var0.getBlock() instanceof BushBlock
         || var0.is(Blocks.SNOW);
   }

   private static boolean fondMeuble(BlockState var0) {
      return var0.is(BlockTags.SAND)
         || var0.is(Blocks.GRAVEL)
         || var0.is(Blocks.DIRT)
         || var0.is(Blocks.CLAY)
         || var0.is(Blocks.MUD)
         || var0.is(Blocks.COARSE_DIRT);
   }

   private static boolean berge(
      WorldGenLevel var0, CarteIle var1, int var2, int var3, ChunkGenerator var4, RandomState var5, int var6, MutableBlockPos var7, int var8
   ) {
      double var9 = var1.distanceRiviere(var2, var3);
      double var11 = var1.distanceLac(var2, var3);
      double var13 = var9 > 12.0 ? CarteIle.lisse(36.0, 26.0, var9) * CarteIle.lisse(12.0, 16.0, var9) : 0.0;
      double var15 = CarteIle.lisse(16.0, 8.0, var11);
      double var17 = Math.max(var13, var15);
      if (var17 <= 0.0) {
         return false;
      } else {
         var17 *= var1.forceNaturel((double)var2, (double)var3);
         if (var17 < 0.02) {
            return false;
         } else {
            double var19 = ((double)var2 + 0.5 - var1.origineX) / (double)var1.bpp;
            double var21 = ((double)var3 + 0.5 - var1.origineZ) / (double)var1.bpp;
            int var23 = (int)Math.floor(var19);
            int var24 = (int)Math.floor(var21);
            int var25 = -1;
            double var26 = Double.MAX_VALUE;

            for (int var28 = -4; var28 <= 4; var28++) {
               for (int var29 = -4; var29 <= 4; var29++) {
                  int var30 = var23 + var29;
                  int var31 = var24 + var28;
                  if (var30 >= 0 && var31 >= 0 && var30 < var1.w && var31 < var1.h) {
                     int var32 = var31 * var1.w + var30;
                     if (eauPx(var1, var32)) {
                        double var33 = (double)var30 + 0.5 - var19;
                        double var35 = (double)var31 + 0.5 - var21;
                        double var37 = var33 * var33 + var35 * var35;
                        if (var37 < var26) {
                           var26 = var37;
                           var25 = var32;
                        }
                     }
                  }
               }
            }

            if (var25 < 0) {
               return false;
            } else {
               int var49 = niveau(var1, var25, var6, var4, var0, var5);
               int var50 = Math.min(var0.getMaxBuildHeight() - 1, var0.getHeight(Types.WORLD_SURFACE_WG, var2, var3) + 1);
               int var51 = var8;
               boolean var52 = false;
               int var53 = var8;

               for (int var54 = var50; var54 > var8; var54--) {
                  BlockState var34 = var0.getBlockState(var7.set(var2, var54, var3));
                  if (var34.is(BlockTags.LOGS)) {
                     var52 = true;
                  }

                  if (var53 == var8 && var34.getFluidState().isSource() && var34.getFluidState().is(FluidTags.WATER)) {
                     var53 = var54;
                  }

                  if (var34.getFluidState().isEmpty() && !vegetal(var34)) {
                     var51 = var54;
                     break;
                  }
               }

               if (var51 <= var8) {
                  return false;
               } else {
                  double var55 = 3.0 + (var1.rnBerges - 3.0) * (0.5 + 0.5 * var1.bruit((double)var2 / 23.0, (double)var3 / 23.0, 4901L));
                  int var56 = var51 < var49 && var53 > var51 ? Math.min(var49, var53) : var49;
                  int var36 = var51 - var56;
                  int var57 = Math.abs(var36);
                  if (var57 >= 1 && !((double)var57 >= var55 + 5.0)) {
                     double var38 = (double)var57 <= var55 ? 0.35 * (double)var57 : 0.35 * var55 + ((double)var57 - var55) * (var55 + 5.0 - 0.35 * var55) / 5.0;
                     int var40 = Math.max(1, (int)Math.round((double)var57 - var17 * ((double)var57 - var38)));
                     if (var36 < 0 && var9 > 15.0 && var9 <= 24.5) {
                        var40 = Math.max(var40, var56 - (var49 - 4));
                     }

                     if (var40 >= var57) {
                        return false;
                     } else if (var36 < 0 && var1.distanceBlocs((double)var2, (double)var3) <= 0.0) {
                        return false;
                     } else {
                        if (var36 > 0) {
                           if (var52 || var0.getBlockState(var7.set(var2, var51 + 1, var3)).is(BlockTags.LEAVES)) {
                              return false;
                           }

                           int var41 = var49 + var40;
                           BlockState var42 = var0.getBlockState(var7.set(var2, var51, var3));
                           BlockState var43 = var0.getBlockState(var7.set(var2, var51 + 1, var3));
                           BlockState var44 = var0.getBlockState(var7.set(var2, var51 + 2, var3));
                           boolean var45 = !var43.isAir()
                              && var43.getFluidState().isEmpty()
                              && vegetal(var43)
                              && !var43.is(BlockTags.LEAVES)
                              && !var43.is(Blocks.SNOW);

                           for (int var46 = var51 + 2; var46 > var41; var46--) {
                              BlockState var47 = var0.getBlockState(var7.set(var2, var46, var3));
                              if ((var46 <= var51 || !var47.is(BlockTags.LEAVES) && vegetal(var47)) && !var47.isAir()) {
                                 var0.setBlock(var7, AIR, 2);
                              }
                           }

                           var0.setBlock(var7.set(var2, var41, var3), var42, 2);
                           if (var45) {
                              var0.setBlock(var7.set(var2, var41 + 1, var3), var43, 2);
                              if (!var44.isAir() && vegetal(var44) && !var44.is(BlockTags.LEAVES)) {
                                 var0.setBlock(var7.set(var2, var41 + 2, var3), var44, 2);
                              }
                           }
                        } else {
                           int var58 = var56 - var40;
                           BlockState var59 = var0.getBlockState(var7.set(var2, var51, var3));
                           BlockState var60 = !var59.is(Blocks.GRASS_BLOCK) && !var59.is(Blocks.PODZOL) && !var59.is(Blocks.MYCELIUM)
                              ? (fondMeuble(var59) ? var59 : GRAVIER)
                              : TERRE;
                           if (var60 != var59) {
                              var0.setBlock(var7, var60, 2);
                           }

                           for (int var61 = var51 + 1; var61 <= var58; var61++) {
                              var0.setBlock(var7.set(var2, var61, var3), var60, 2);
                           }

                           for (int var62 = var58 + 1; var62 <= var56; var62++) {
                              BlockState var63 = var0.getBlockState(var7.set(var2, var62, var3));
                              if (var63.is(Blocks.TALL_SEAGRASS) || var63.is(Blocks.KELP) || var63.is(Blocks.KELP_PLANT)) {
                                 var0.setBlock(var7, EAU, 2);
                              }
                           }
                        }

                        return true;
                     }
                  } else {
                     return false;
                  }
               }
            }
         }
      }
   }

   static boolean poser(WorldGenLevel var0, CarteIle var1, int var2, int var3, ChunkGenerator var4, RandomState var5, int var6) {
      if (var1.pixelsRiviere == 0 && var1.pixelsLac == 0) {
         return false;
      } else {
         double var7 = Math.min(var1.distanceRiviere(var2 + 8, var3 + 8), var1.distanceLac(var2 + 8, var3 + 8));
         if (var7 > Math.max(var1.rnDelta > 0.0 ? 60.0 : 24.0, var1.rnBerges > 0.0 ? 36.0 : 0.0) + 12.0) {
            return false;
         } else {
            boolean var9 = false;
            MutableBlockPos var10 = new MutableBlockPos();
            int var11 = var0.getMinBuildHeight();
            if (var1.rnBerges > 0.0) {
               for (int var12 = var3; var12 < var3 + 16; var12++) {
                  for (int var13 = var2; var13 < var2 + 16; var13++) {
                     var9 |= berge(var0, var1, var13, var12, var4, var5, var6, var10, var11);
                  }
               }
            }

            for (int var42 = var3; var42 < var3 + 16; var42++) {
               for (int var43 = var2; var43 < var2 + 16; var43++) {
                  double var14 = var1.distanceRiviere(var43, var42);
                  double var16 = var1.distanceLac(var43, var42);
                  double var18 = (var1.rnDelta > 0.0 || var1.rnBancs > 0.0) && var14 <= 60.0 ? var1.forceNaturel((double)var43, (double)var42) : 0.0;
                  double var20 = 0.0;
                  if (var18 > 0.0 && var1.rnDelta > 0.0) {
                     double var22 = var1.distanceBlocs((double)var43, (double)var42);
                     if (var22 < var1.rnDelta) {
                        var20 = var18 * CarteIle.lisse(var1.rnDelta, 0.0, var22);
                        var14 /= 1.0 + 1.5 * var20;
                     }
                  }

                  if (!(var14 > 24.0) || !(var16 > 3.0)) {
                     double var45 = ((double)var43 + 0.5 - var1.origineX) / (double)var1.bpp;
                     double var24 = ((double)var42 + 0.5 - var1.origineZ) / (double)var1.bpp;
                     int var26 = (int)Math.floor(var45);
                     int var27 = (int)Math.floor(var24);
                     int var28 = -1;
                     double var29 = Double.MAX_VALUE;

                     for (int var31 = -2; var31 <= 2; var31++) {
                        for (int var32 = -2; var32 <= 2; var32++) {
                           int var33 = var26 + var32;
                           int var34 = var27 + var31;
                           if (var33 >= 0 && var34 >= 0 && var33 < var1.w && var34 < var1.h) {
                              int var35 = var34 * var1.w + var33;
                              if (eauPx(var1, var35)) {
                                 double var36 = (double)var33 + 0.5 - var45;
                                 double var38 = (double)var34 + 0.5 - var24;
                                 double var40 = var36 * var36 + var38 * var38;
                                 if (var40 < var29) {
                                    var29 = var40;
                                    var28 = var35;
                                 }
                              }
                           }
                        }
                     }

                     if (var28 >= 0) {
                        boolean var46 = var1.dLac[var28] < 0.5F && !(var1.dRiviere[var28] < 0.5F);
                        int var47 = niveau(var1, var28, var6, var4, var0, var5);
                        int var48 = Math.min(var0.getMaxBuildHeight() - 1, var0.getHeight(Types.WORLD_SURFACE_WG, var43, var42) + 1);
                        int var49 = var11;

                        for (int var50 = var48; var50 > var11; var50--) {
                           BlockState var52 = var0.getBlockState(var10.set(var43, var50, var42));
                           if (var52.getFluidState().isEmpty() && !vegetal(var52)) {
                              var49 = var50;
                              break;
                           }
                        }

                        if (var49 > var11) {
                           int var51;
                           if (var46) {
                              var51 = Math.min(var49, var47 - 1);
                           } else if (var14 <= 6.0) {
                              var51 = var47 - 3;
                           } else if (var14 <= 18.0) {
                              var51 = var47 - 3 + (int)Math.round(5.0 * (var14 - 6.0) / 12.0);
                           } else {
                              var51 = var47 + 1;
                           }

                           int var53 = var49;
                           if (var49 <= var51 || var49 - var51 > 12 || !var46 && !(var14 <= 18.0)) {
                              if (!var46 && var14 > 15.0 && var49 < var47 + 1 && var47 + 1 - var49 <= 4) {
                                 for (int var54 = var49 + 1; var54 <= var47 + 1; var54++) {
                                    var0.setBlock(var10.set(var43, var54, var42), var54 == var47 + 1 ? HERBE : TERRE, 2);
                                 }

                                 var53 = var47 + 1;
                                 var9 = true;
                              }
                           } else {
                              for (int var37 = Math.min(var48, var49 + 24); var37 > var51; var37--) {
                                 BlockState var56 = var0.getBlockState(var10.set(var43, var37, var42));
                                 if (!var56.isAir()) {
                                    var0.setBlock(var10, AIR, 2);
                                 }
                              }

                              var53 = var51;
                              var0.setBlock(var10.set(var43, var51, var42), var51 < var47 ? (var14 <= 6.0 ? GRAVIER : SABLE) : HERBE, 2);
                              var9 = true;
                           }

                           if (var53 < var47) {
                              BlockState var55 = var0.getBlockState(var10.set(var43, var53, var42));
                              if (var55.is(Blocks.GRASS_BLOCK) || var55.is(Blocks.PODZOL) || var55.is(Blocks.MYCELIUM)) {
                                 var0.setBlock(var10, TERRE, 2);
                              }

                              for (int var57 = var53 + 1; var57 <= var47; var57++) {
                                 BlockState var39 = var0.getBlockState(var10.set(var43, var57, var42));
                                 if (var39.getFluidState().isEmpty() || !var39.getFluidState().isSource()) {
                                    var0.setBlock(var10, EAU, 2);
                                 }
                              }

                              for (int var58 = var47 + 1; var58 <= var47 + 2; var58++) {
                                 BlockState var59 = var0.getBlockState(var10.set(var43, var58, var42));
                                 if (!var59.isAir() && vegetal(var59)) {
                                    var0.setBlock(var10, AIR, 2);
                                 }
                              }

                              var9 = true;
                           }
                        }
                     }
                  }
               }
            }

            return var9;
         }
      }
   }
}
