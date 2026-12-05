package fr.atheria.ile;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import it.unimi.dsi.fastutil.longs.LongSet;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.Map.Entry;
import net.minecraft.core.BlockPos.MutableBlockPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.BlockTags;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.LevelChunk;
import net.minecraft.world.level.levelgen.Heightmap.Types;
import net.minecraft.world.level.levelgen.structure.Structure;
import net.neoforged.neoforge.common.Tags.Blocks;

final class Sondes {
   static final LinkedHashSet<Long> VOLUMES = new LinkedHashSet<>();

   private Sondes() {
   }

   static List<Long> choisirVolumes(CarteIle var0) {
      VOLUMES.clear();
      if (var0.config.has("sonde_volumes_chunks") && !var0.volumes.vide()) {
         int var1 = var0.config.get("sonde_volumes_chunks").getAsInt();
         List var2 = ValidationVolumes.chunks(var0);
         if (var1 > 0 && !var2.isEmpty()) {
            for (int var3 = 0; var3 < var1; var3++) {
               VOLUMES.add((Long)var2.get((int)(((double)var3 + 0.5) * (double)var2.size() / (double)var1)));
            }

            if (var0.config.has("sonde_volumes_en_plus")) {
               for (JsonElement var4 : var0.config.getAsJsonArray("sonde_volumes_en_plus")) {
                  VOLUMES.add(Long.valueOf(ChunkPos.asLong(var4.getAsJsonArray().get(0).getAsInt(), var4.getAsJsonArray().get(1).getAsInt())));
               }
            }

            return new ArrayList<>(VOLUMES);
         } else {
            return new ArrayList<>();
         }
      } else {
         return new ArrayList<>();
      }
   }

   static boolean garder(int var0, int var1) {
      return VOLUMES.contains(Long.valueOf(ChunkPos.asLong(var0, var1)));
   }

   static void volumes(ServerLevel var0, CarteIle var1) {
      if (!VOLUMES.isEmpty()) {
         Volumes var2 = var1.volumes;
         StringBuilder var3 = new StringBuilder(
            "SONDE DES VOLUMES (" + VOLUMES.size() + " chunks de chunks_volumes ; reserve = volume + marge " + var2.marge + ", sous la surface - 2)\n"
         );
         MutableBlockPos var4 = new MutableBlockPos();
         long var5 = 0L;
         long var7 = 0L;
         long var9 = 0L;
         long var11 = 0L;

         for (long var14 : VOLUMES) {
            int var16 = ChunkPos.getX(var14);
            int var17 = ChunkPos.getZ(var14);
            LevelChunk var18 = var0.getChunkSource().getChunkNow(var16, var17);
            if (var18 == null) {
               var3.append(String.format("chunk %d,%d : NON CHARGE%n", var16, var17));
            } else {
               long var19 = 0L;
               long var21 = 0L;
               long var23 = 0L;
               long var25 = 0L;
               StringBuilder var27 = new StringBuilder();
               TreeSet var28 = new TreeSet();

               for (int var29 = 0; var29 < 16; var29++) {
                  for (int var30 = 0; var30 < 16; var30++) {
                     int var31 = var16 * 16 + var30;
                     int var32 = var17 * 16 + var29;
                     int var33 = var18.getHeight(Types.OCEAN_FLOOR, var30, var29);

                     for (int var34 = var0.getMinBuildHeight(); var34 <= var33 - 3; var34++) {
                        if (var2.reserve(var31, var34, var32)) {
                           String var35 = var2.nomA(var31, var34, var32);
                           if (var35 != null) {
                              var28.add(var35);
                           }

                           BlockState var36 = var18.getBlockState(var4.set(var31, var34, var32));
                           var19++;
                           boolean var37 = !var36.getFluidState().isEmpty();
                           if (var36.isAir() || var37) {
                              var21++;
                              if (var37) {
                                 var23++;
                              }

                              if (var27.length() < 160) {
                                 var27.append(
                                    String.format(" %d,%d,%d=%s", var31, var34, var32, var36.getBlock().getDescriptionId().replace("block.minecraft.", ""))
                                 );
                              }
                           } else if (var36.is(Blocks.ORES)
                              || var36.is(BlockTags.COAL_ORES)
                              || var36.is(BlockTags.IRON_ORES)
                              || var36.is(BlockTags.COPPER_ORES)) {
                              var25++;
                              if (var27.length() < 160) {
                                 var27.append(
                                    String.format(" %d,%d,%d=%s", var31, var34, var32, var36.getBlock().getDescriptionId().replace("block.minecraft.", ""))
                                 );
                              }
                           }
                        }
                     }
                  }
               }

               var3.append(
                  String.format(
                     "chunk %d,%d (%s) : %d blocs de reserve, vides %d (fluides %d), minerais %d%s%n",
                     var16,
                     var17,
                     var28.isEmpty() ? "marge seule" : String.join(", ", var28),
                     var19,
                     var21,
                     var23,
                     var25,
                     var27.length() > 0 ? " :" + var27 : ""
                  )
               );
               if (var21 > 0L) {
                  int[] var41 = premierVide(var0, var18, var2, var4);
                  if (var41 != null) {
                     int var42 = var41[0];
                     int var43 = var41[1];
                     int var44 = var42 & 15;
                     int var45 = var43 & 15;
                     StringBuilder var46 = new StringBuilder();
                     String var47 = null;
                     int var48 = 0;
                     int var49 = var18.getHeight(Types.WORLD_SURFACE, var44, var45) + 1;

                     for (int var38 = 20; var38 <= var49 + 1; var38++) {
                        String var39 = var18.getBlockState(var4.set(var42, var38, var43)).getBlock().getDescriptionId().replaceAll("^block\\.[a-z_]+\\.", "");
                        if (!var39.equals(var47)) {
                           if (var47 != null) {
                              var46.append(String.format(" [%d..%d %s]", var48, var38 - 1, var47));
                           }

                           var47 = var39;
                           var48 = var38;
                        }
                     }

                     var46.append(String.format(" [%d.. %s]", var48, var47));
                     var3.append(
                        String.format(
                           "   colonne %d,%d : OCEAN_FLOOR %d, WORLD_SURFACE %d, MOTION_BLOCKING %d, biome %s ;%s%n",
                           var42,
                           var43,
                           var18.getHeight(Types.OCEAN_FLOOR, var44, var45),
                           var18.getHeight(Types.WORLD_SURFACE, var44, var45),
                           var18.getHeight(Types.MOTION_BLOCKING, var44, var45),
                           var0.getBiome(var4.set(var42, 50, var43)).unwrapKey().map(var0x -> var0x.location().toString()).orElse("?"),
                           var46
                        )
                     );
                     if (var18.getAllStarts() != null && !var18.getAllStarts().isEmpty()) {
                        var3.append("   departs de structures dans le chunk : ").append(var18.getAllStarts().keySet().size()).append('\n');
                     }

                     if (!var18.getAllReferences().isEmpty()) {
                        StringBuilder var50 = new StringBuilder();

                        for (Entry var40 : var18.getAllReferences().entrySet()) {
                           if (!((LongSet)var40.getValue()).isEmpty()) {
                              var50.append(' ').append(var0.registryAccess().registryOrThrow(Registries.STRUCTURE).getKey((Structure)var40.getKey()));
                           }
                        }

                        if (var50.length() > 0) {
                           var3.append("   structures qui touchent le chunk :").append((CharSequence)var50).append('\n');
                        }
                     }
                  }
               }

               var5 += var19;
               var7 += var21;
               var9 += var23;
               var11 += var25;
            }
         }

         var3.append(
            String.format(
               "TOTAL : %d blocs, vides %d (fluides %d), minerais %d -> %s%n",
               var5,
               var7,
               var9,
               var11,
               var5 > 0L && var7 == 0L && var11 == 0L ? "OK" : "A VOIR"
            )
         );
         Tests.ecrireRapport(var1, "rapport-sonde-volumes.txt", var3.toString());
         CarteIle.LOG.info("[atheria_ile] sonde des volumes : {} blocs, {} vides, {} minerais", new Object[]{var5, var7, var11});
      }
   }

   private static int[] premierVide(ServerLevel var0, LevelChunk var1, Volumes var2, MutableBlockPos var3) {
      int var4 = var1.getPos().x;
      int var5 = var1.getPos().z;

      for (int var6 = 0; var6 < 16; var6++) {
         for (int var7 = 0; var7 < 16; var7++) {
            int var8 = var4 * 16 + var7;
            int var9 = var5 * 16 + var6;
            int var10 = var1.getHeight(Types.OCEAN_FLOOR, var7, var6);

            for (int var11 = var0.getMinBuildHeight(); var11 <= var10 - 3; var11++) {
               if (var2.reserve(var8, var11, var9)) {
                  BlockState var12 = var1.getBlockState(var3.set(var8, var11, var9));
                  if (var12.isAir() || !var12.getFluidState().isEmpty()) {
                     return new int[]{var8, var9};
                  }
               }
            }
         }
      }

      return null;
   }

   static void villes(ServerLevel var0, CarteIle var1) {
      if (var1.config.has("sonde_villes")) {
         LienLostCities var2 = LienLostCities.pour(var0);
         StringBuilder var3 = new StringBuilder("SONDE DES VILLES LOST CITIES (getChunkInfo sur chaque chunk des boites, sans generation)\n");
         if (var2 == null) {
            var3.append("Lost Cities absent ou ne gere pas ce monde\n");
            Tests.ecrireRapport(var1, "rapport-sonde-villes.txt", var3.toString());
         } else {
            List<int[]> var4 = Exclusions.zonesVilles(var1, new ArrayList<>());
            var3.append(var4.size()).append(" zones_villes\n");

            for (JsonElement var6 : var1.config.getAsJsonArray("sonde_villes")) {
               JsonObject var7 = var6.getAsJsonObject();
               int var8 = var7.get("x1").getAsInt();
               int var9 = var7.get("z1").getAsInt();
               int var10 = var7.get("x2").getAsInt();
               int var11 = var7.get("z2").getAsInt();
               int var12 = 0;
               int var13 = 0;
               int var14 = 0;
               int var15 = 0;
               StringBuilder var16 = new StringBuilder();
               int var17 = 0;
               StringBuilder var18 = new StringBuilder();
               TreeMap<Integer, Integer> var19 = new TreeMap<>();

               for (int var20 = Math.floorDiv(var9, 16); var20 <= Math.floorDiv(var11 - 1, 16); var20++) {
                  for (int var21 = Math.floorDiv(var8, 16); var21 <= Math.floorDiv(var10 - 1, 16); var21++) {
                     var12++;
                     int var22 = var2.rue(var21, var20);
                     if (var22 != Integer.MIN_VALUE) {
                        var13++;
                        var19.merge(var22, 1, Integer::sum);
                        boolean var23 = false;
                        int var24 = var21 * 16;
                        int var25 = var20 * 16;

                        for (int[] var27 : var4) {
                           if (var24 >= var27[0] && var24 < var27[2] && var25 >= var27[1] && var25 < var27[3]) {
                              var23 = true;
                              break;
                           }
                        }

                        for (int[] var29 : var1.zonesLibres()) {
                           if (var24 + 8 >= var29[0] && var24 + 8 < var29[2] && var25 + 8 >= var29[1] && var25 + 8 < var29[3]) {
                              var17++;
                              if (var18.length() < 400) {
                                 var18.append(' ').append(var24).append(',').append(var25);
                              }
                              break;
                           }
                        }

                        if (var23) {
                           var14++;
                        } else {
                           var15++;
                           if (var16.length() < 200) {
                              var16.append(' ').append(var24).append(',').append(var25);
                           }
                        }
                     }
                  }
               }

               var3.append(
                  String.format(
                     "%s (%d,%d -> %d,%d) : %d chunks sondes, %d chunks de ville (%d dans zones_villes, %d hors zone%s), Y de rue %s%n",
                     var7.has("nom") ? var7.get("nom").getAsString() : "?",
                     var8,
                     var9,
                     var10,
                     var11,
                     var12,
                     var13,
                     var14,
                     var15,
                     var16.length() > 0 ? " :" + var16 : "",
                     var19
                  )
               );
               var3.append(String.format("  dont %d chunks de ville dans zones_relief_libres%s%n", var17, var18.length() > 0 ? " :" + var18 : ""));
            }

            if (var2.erreurs > 0) {
               var3.append("erreurs getChunkInfo : ").append(var2.erreurs).append('\n');
            }

            Tests.ecrireRapport(var1, "rapport-sonde-villes.txt", var3.toString());
            CarteIle.LOG.info("[atheria_ile] sonde des villes ecrite : rapport-sonde-villes.txt");
         }
      }
   }
}
