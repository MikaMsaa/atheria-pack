package fr.atheria.ile;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.mojang.datafixers.util.Pair;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.Map.Entry;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.levelgen.structure.Structure;
import net.minecraft.core.HolderSet;
import net.minecraft.core.Registry;
import net.minecraft.core.HolderSet.Named;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.TagKey;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.levelgen.RandomState;
import net.minecraft.world.level.levelgen.Heightmap.Types;
import net.minecraft.world.level.levelgen.structure.placement.RandomSpreadStructurePlacement;
import net.minecraft.world.level.levelgen.structure.placement.StructurePlacement;

final class Recensement {
   private Recensement() {
   }

   static boolean demande(CarteIle var0) {
      return var0.config.has("recensement") && var0.config.get("recensement").isJsonObject();
   }

   static void executer(MinecraftServer var0, CarteIle var1) {
      long var2 = System.currentTimeMillis();
      JsonObject var4 = var1.config.getAsJsonObject("recensement");
      int var5 = var4.has("rayon_blocs") ? var4.get("rayon_blocs").getAsInt() : 3000;
      ServerLevel var6 = var0.overworld();
      ChunkGenerator var7 = var6.getChunkSource().getGenerator();
      RandomState var8 = var6.getChunkSource().randomState();
      Registry<Structure> var9 = var6.registryAccess().registryOrThrow(Registries.STRUCTURE);
      Registry<Biome> var10 = var6.registryAccess().registryOrThrow(Registries.BIOME);
      Set var11 = var7.getBiomeSource().possibleBiomes();
      StringBuilder var12 = new StringBuilder("TAGS DE BIOME UTILISES PAR atheria_ile (registre / source de l'Overworld)\n");
      String[] var13 = new String[]{
         "c:is_snowy",
         "c:is_underground",
         "c:is_cave",
         "minecraft:is_ocean",
         "minecraft:is_deep_ocean",
         "minecraft:is_river",
         "minecraft:is_beach",
         "minecraft:is_mountain"
      };
      if (var4.has("tags_biomes")) {
         ArrayList<String> var14 = new ArrayList<>();

         for (JsonElement var16 : var4.getAsJsonArray("tags_biomes")) {
            var14.add(var16.getAsString());
         }

         var13 = var14.toArray(new String[0]);
      }

      for (String var17 : var13) {
         Optional<Named<Biome>> var18 = var10.getTag(TagKey.create(Registries.BIOME, ResourceLocation.parse(var17)));
         int var19 = 0;
         int var20 = 0;
         StringBuilder var21 = new StringBuilder();
         if (var18.isPresent()) {
            for (Holder<Biome> var23 : var18.get()) {
               var19++;
               if (var11.contains(var23)) {
                  var20++;
                  var21.append(' ').append(var23.unwrapKey().map(var0x -> var0x.location().toString()).orElse("?"));
               }
            }
         }

         var12.append(String.format("#%s : %s, %d biomes, dont %d dans la source :%s%n", var17, var18.isPresent() ? "present" : "ABSENT", var19, var20, var21));
      }

      Tests.ecrireRapport(var1, "rapport-tags.txt", var12.toString());
      CarteIle.LOG.info("[atheria_ile] tags de biome verifies : rapport-tags.txt");
      LinkedHashMap<String, List<Holder<Structure>>> var41 = new LinkedHashMap<>();
      StringBuilder var43 = new StringBuilder("RECENSEMENT DES STRUCTURES (rayon de recherche " + var5 + " blocs, Y = surface du terrain au point trouve)\n");
      if (var4.has("structures")) {
         for (JsonElement var47 : var4.getAsJsonArray("structures")) {
            String var49 = var47.getAsString();
            ArrayList<Holder<Structure>> var51 = new ArrayList<>();
            if (var49.startsWith("#")) {
               ResourceLocation var55 = ResourceLocation.tryParse(var49.substring(1));
               var9.getTag(TagKey.create(Registries.STRUCTURE, var55)).ifPresent(var1x -> {
                  for (Holder<Structure> var3 : var1x) {
                     var51.add(var3);
                  }
               });
            } else {
               ResourceLocation var56 = ResourceLocation.tryParse(var49);
               var9.getHolder(ResourceKey.create(Registries.STRUCTURE, var56)).ifPresent(var51::add);
            }

            if (var51.isEmpty()) {
               var43.append("ABSENT DU REGISTRE (mod absent ou id faux) : ").append(var49).append('\n');
            } else {
               var41.put(var49, var51);
            }
         }
      }

      int[][] var46 = var1.centresRegions();
      ArrayList var48 = new ArrayList();
      ArrayList var50 = new ArrayList();

      for (int var52 = 0; var52 < var46.length; var52++) {
         if (var46[var52] != null) {
            var48.add(var46[var52]);
            var50.add(var1.regions.get(var52).nom);
         }
      }

      var43.append("points de depart (centre de chaque region) :\n");

      for (int var53 = 0; var53 < var48.size(); var53++) {
         var43.append(String.format("   P%d %s : %d, %d%n", var53 + 1, var50.get(var53), ((int[])var48.get(var53))[0], ((int[])var48.get(var53))[1]));
      }

      LinkedHashMap var54 = new LinkedHashMap();
      LinkedHashSet var57 = new LinkedHashSet();

      for (Entry<String, List<Holder<Structure>>> var59 : var41.entrySet()) {
         for (Holder<Structure> var24 : var59.getValue()) {
            String var25 = var24.unwrapKey().map(var0x -> var0x.location().toString()).orElse("?");
            if (var57.add(var25)) {
               if (!var0.isRunning()) {
                  return;
               }

               int var26 = 1;

               for (StructurePlacement var28 : var6.getChunkSource().getGeneratorState().getPlacementsForStructure(var24)) {
                  if (var28 instanceof RandomSpreadStructurePlacement var29) {
                     var26 = Math.max(var26, var29.spacing());
                  }
               }

               int var61 = Math.max(2, (int)Math.ceil((double)var5 / (16.0 * (double)var26)) + 1);
               var43.append(var25).append(" (espacement ").append(var26).append(" chunks) :\n");
               LinkedHashSet var62 = new LinkedHashSet();
               int var63 = 0;
               int var30 = 0;

               for (int var31 = 0; var31 < var48.size(); var31++) {
                  int[] var32 = (int[])var48.get(var31);

                  Pair var33;
                  try {
                     var33 = var7.findNearestMapStructure(var6, HolderSet.direct(new Holder[]{var24}), new BlockPos(var32[0], 64, var32[1]), var61, false);
                  } catch (Throwable var39) {
                     var43.append("   P").append(var31 + 1).append(" : ERREUR ").append(var39).append('\n');
                     continue;
                  }

                  if (var33 == null) {
                     var43.append("   P").append(var31 + 1).append(" : rien\n");
                  } else {
                     BlockPos var34 = (BlockPos)var33.getFirst();
                     int var35 = (int)Math.round(Math.hypot((double)(var34.getX() - var32[0]), (double)(var34.getZ() - var32[1])));
                     String var36 = var34.getX() + "," + var34.getZ();
                     if (var35 <= var5) {
                        var63++;
                     }

                     if (var62.add(var36)) {
                        int var37 = var7.getBaseHeight(var34.getX(), var34.getZ(), Types.WORLD_SURFACE_WG, var6, var8);
                        if (var37 >= 120) {
                           var30++;
                        }

                        String var38 = var1.distanceBlocs((double)var34.getX(), (double)var34.getZ()) < 0.0
                           ? "en mer"
                           : var1.regions.get(var1.region(var34.getX(), var34.getZ())).nom;
                        var43.append(String.format("   P%d : %d blocs -> %d, %d  Y %d  %s%n", var31 + 1, var35, var34.getX(), var34.getZ(), var37, var38));
                     } else {
                        var43.append(String.format("   P%d : %d blocs -> %s (meme que plus haut)%n", var31 + 1, var35, var36));
                     }
                  }
               }

               String var64 = var63 == 0
                  ? "INTROUVABLE a moins de " + var5 + " blocs de tous les points"
                  : var63 + "/" + var48.size() + " points a moins de " + var5 + " blocs, " + var62.size() + " exemplaires distincts, " + var30 + " a Y >= 120";
               var43.append("   => ").append(var64).append('\n');
               var54.put((String)var59.getKey() + "  " + var25, var64);
               CarteIle.LOG.info("[atheria_ile] recensement {} : {}", var25, var64);
            }
         }
      }

      var43.append("\nRESUME\n");
      var54.forEach((var1x, var2x) -> var43.append(var1x).append(" : ").append(var2x).append('\n'));
      var43.append(String.format("duree %.0f s%n", (double)(System.currentTimeMillis() - var2) / 1000.0));
      Tests.ecrireRapport(var1, "rapport-recensement.txt", var43.toString());
   }
}
