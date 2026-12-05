package fr.atheria.ile;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import net.minecraft.core.BlockPos.MutableBlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.BlockTags;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.LevelChunk;
import net.minecraft.world.level.levelgen.Heightmap.Types;
import net.neoforged.neoforge.common.Tags.Blocks;

final class ValidationVolumes {
   private ValidationVolumes() {
   }

   static List<Long> chunks(CarteIle var0) {
      LinkedHashSet var1 = new LinkedHashSet();
      Volumes var2 = var0.volumes;

      for (int var3 = 0; var3 < var2.elements(); var3++) {
         double[] var4 = var2.boite(var3);

         for (int var5 = (int)Math.floor((var4[1] - (double)var2.marge) / 16.0); var5 <= (int)Math.floor((var4[3] + (double)var2.marge) / 16.0); var5++) {
            for (int var6 = (int)Math.floor((var4[0] - (double)var2.marge) / 16.0); var6 <= (int)Math.floor((var4[2] + (double)var2.marge) / 16.0); var6++) {
               if (var2.chunkTouche(var6, var5)) {
                  var1.add(Long.valueOf(ChunkPos.asLong(var6, var5)));
               }
            }
         }
      }

      return new ArrayList<>(var1);
   }

   static void mesurer(ServerLevel var0, CarteIle var1) throws Exception {
      Volumes var2 = var1.volumes;
      StringBuilder var3 = new StringBuilder("VALIDATION DES VOLUMES SOUTERRAINS (blocs reels ; volume + marge " + var2.marge + ", sous la surface - 2)\n");
      MutableBlockPos var4 = new MutableBlockPos();
      int var5 = var2.noms.length;
      long[] var6 = new long[var5];
      long[] var7 = new long[var5];
      long[] var8 = new long[var5];
      long[] var9 = new long[var5];
      long[] var10 = new long[var5];
      int[] var11 = new int[var5];
      int[] var12 = new int[var5];
      int[] var13 = new int[var5];
      int[] var14 = new int[var5];
      Arrays.fill(var11, Integer.MAX_VALUE);
      StringBuilder[] var15 = new StringBuilder[var5];

      for (int var16 = 0; var16 < var5; var16++) {
         var15[var16] = new StringBuilder();
      }

      for (int var32 = 0; var32 < var2.elements(); var32++) {
         int var17 = var2.nomElement(var32);
         var14[var17] = Math.max(var14[var17], var2.yMax(var32));
         double[] var18 = var2.boite(var32);
         int var19 = (int)Math.floor(var18[0]) - var2.marge;
         int var20 = (int)Math.ceil(var18[2]) + var2.marge;
         int var21 = (int)Math.floor(var18[1]) - var2.marge;
         int var22 = (int)Math.ceil(var18[3]) + var2.marge;
         int var23 = var2.yMin(var32) - var2.marge - 4;
         int var24 = Math.min(var0.getMaxBuildHeight() - 1, var2.yMax(var32) + var2.marge);

         for (int var25 = var21; var25 <= var22; var25++) {
            for (int var26 = var19; var26 <= var20; var26++) {
               LevelChunk var27 = var0.getChunkSource().getChunkNow(var26 >> 4, var25 >> 4);
               if (var27 == null) {
                  var10[var17]++;
               } else {
                  int var28 = var27.getHeight(Types.OCEAN_FLOOR, var26 & 15, var25 & 15);
                  if (var2.yMax(var32) < 400 && var2.dansEmprise(var32, var26, var25)) {
                     int var29 = var28 - var2.yMax(var32);
                     if (var29 < var11[var17]) {
                        var11[var17] = var29;
                        var12[var17] = var26;
                        var13[var17] = var25;
                     }
                  }

                  for (int var34 = var23; var34 <= Math.min(var24, var28 - 3); var34++) {
                     if (var2.reserve(var26, var34, var25)) {
                        BlockState var30 = var27.getBlockState(var4.set(var26, var34, var25));
                        var6[var17]++;
                        boolean var31 = !var30.getFluidState().isEmpty();
                        if (var30.isAir() || var31) {
                           var7[var17]++;
                           if (var31) {
                              var8[var17]++;
                           }

                           if (var15[var17].length() < 200) {
                              var15[var17]
                                 .append(
                                    String.format(" %d,%d,%d=%s", var26, var34, var25, var30.getBlock().getDescriptionId().replace("block.minecraft.", ""))
                                 );
                           }
                        } else if (var30.is(Blocks.ORES) || var30.is(BlockTags.COAL_ORES) || var30.is(BlockTags.IRON_ORES) || var30.is(BlockTags.COPPER_ORES)) {
                           var9[var17]++;
                        }
                     }
                  }
               }
            }
         }
      }

      for (int var33 = 0; var33 < var5; var33++) {
         var3.append(String.format("%s : %d blocs mesures, colonnes non chargees %d%n", var2.noms[var33], var6[var33], var10[var33]));
         var3.append(
            String.format(
               "   vides (air, eau, lave) : %d dont fluides %d%s%n",
               var7[var33],
               var8[var33],
               var15[var33].length() > 0 ? " (" + var15[var33].toString().trim() + ")" : ""
            )
         );
         var3.append(String.format("   minerais : %d%n", var9[var33]));
         if (var11[var33] != Integer.MAX_VALUE) {
            var3.append(String.format("   couverture reelle min (surface - y_max) : %d a %d, %d (visee >= 5)%n", var11[var33], var12[var33], var13[var33]));
         } else {
            var3.append("   couverture : puits vers la surface (non mesuree)\n");
         }
      }

      Tests.ecrireRapport(var1, "rapport-volumes.txt", var3.toString());
      CarteIle.LOG.info("[atheria_ile] validation des volumes souterrains ecrite : rapport-volumes.txt");
   }
}
