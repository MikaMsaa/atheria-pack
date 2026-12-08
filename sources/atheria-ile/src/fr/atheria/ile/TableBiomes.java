package fr.atheria.ile;

import com.mojang.datafixers.util.Pair;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.Map.Entry;
import net.minecraft.core.Holder;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.tags.BiomeTags;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.biome.Climate;
import net.minecraft.world.level.biome.Climate.Parameter;
import net.minecraft.world.level.biome.Climate.ParameterList;
import net.minecraft.world.level.biome.Climate.ParameterPoint;
import net.neoforged.neoforge.common.Tags.Biomes;

public final class TableBiomes {
   static final int CELLULE_GROTTE = 160;
   final int plageLargeur;
   final int plageMer;
   final int plageHauteur;
   final int mer;
   final CarteIle carte;
   final TableBiomes.RegionBiomes[] regions;
   final Set<Holder<Biome>> sousTerrainSeulement;
   final Set<Holder<Biome>> grottesGardees = new HashSet<>();
   final Holder<Biome>[] passages;
   final Holder<Biome> lagon;
   final Holder<Biome> recif;
   final Holder<Biome> passes;
   final Holder<Biome>[] zones;
   final Holder<Biome> plage;
   final Map<CarteIle.Sculpture, Holder<Biome>> bioSculpt = new HashMap<>();
   final Map<CarteIle.Sculpture, Map<Holder<Biome>, Holder<Biome>>> rempSculpt = new HashMap<>();
   final Map<Holder<Biome>, Holder<Biome>> oceansFroids = new HashMap<>();
   public final List<String> avertissements = new ArrayList<>();

   TableBiomes(CarteIle var1, Set<Holder<Biome>> var2, ParameterList<Holder<Biome>> var3) {
      this.carte = var1;
      HashMap<ResourceLocation, Holder<Biome>> var4 = new HashMap<>();

      for (Holder<Biome> var6 : var2) {
         var6.unwrapKey().<ResourceLocation>map(ResourceKey::location).ifPresent(var2x -> var4.put(var2x, var6));
      }

      this.regions = new TableBiomes.RegionBiomes[var1.regions.size()];

      for (int var17 = 0; var17 < this.regions.length; var17++) {
         CarteIle.Region var19 = var1.regions.get(var17);
         TableBiomes.RegionBiomes var7 = new TableBiomes.RegionBiomes();
         ArrayList<Holder<Biome>> var8 = new ArrayList<>();
         ArrayList<Integer> var9 = new ArrayList<>();

         for (int var10 = 0; var10 < var19.biomes.size(); var10++) {
            Holder var11 = this.trouver(var4, var19.biomes.get(var10), var19.nom);
            if (var11 != null) {
               var8.add(var11);
               var9.add(var19.poids.get(var10));
            }
         }

         var7.biomes = var8.toArray(new Holder[0]);
         var7.cumul = new int[var9.size()];
         int var37 = 0;

         for (int var44 = 0; var44 < var9.size(); var44++) {
            var37 += var9.get(var44);
            var7.cumul[var44] = var37;
         }

         var7.total = var37;
         var7.montagne = var19.montagne == null ? null : this.trouver(var4, var19.montagne, var19.nom);
         var7.cellule = var19.cellule;

         for (Holder var14 : var7.biomes) {
            if (var14.is(Biomes.IS_SNOWY)) {
               var7.froide = true;
            }
         }

         if (var7.montagne != null && var7.montagne.is(Biomes.IS_SNOWY)) {
            var7.froide = true;
         }

         if (var7.biomes.length == 0) {
            this.avertissements.add("region '" + var19.nom + "' : aucun biome valide, la generation d'origine est gardee");
         }

         ArrayList<Holder<Biome>> var46 = new ArrayList<>();
         ArrayList var51 = new ArrayList();

         for (int var55 = 0; var55 < var19.taches.size(); var55++) {
            Holder var61 = this.trouver(var4, var19.taches.get(var55), var19.nom);
            if (var61 != null) {
               long var15 = 300L + (long)var17 * 8L + (long)var55;
               var46.add(var61);
               var51.add(new double[]{(double)var19.tachesTaille.get(var55).intValue(), seuil(var1, var15, var19.tachesPart.get(var55)), (double)var15});
            }
         }

         var7.taches = var46.toArray(new Holder[0]);
         var7.tacheTaille = new double[var51.size()];
         var7.tacheSeuil = new double[var51.size()];
         var7.tacheCanal = new long[var51.size()];

         for (int var56 = 0; var56 < var51.size(); var56++) {
            var7.tacheTaille[var56] = ((double[])var51.get(var56))[0];
            var7.tacheSeuil[var56] = ((double[])var51.get(var56))[1];
            var7.tacheCanal[var56] = (long)((double[])var51.get(var56))[2];
         }

         ArrayList<Holder<Biome>> var57 = new ArrayList<>();
         ArrayList<Integer> var62 = new ArrayList<>();

         for (int var65 = 0; var65 < var19.grottes.size(); var65++) {
            Holder var16 = this.trouver(var4, var19.grottes.get(var65), var19.nom);
            if (var16 != null) {
               var57.add(var16);
               var62.add(var19.grottesPoids.get(var65));
            }
         }

         var7.grottes = var57.toArray(new Holder[0]);
         var7.cumulGrottes = new int[var62.size()];
         int var66 = 0;

         for (int var67 = 0; var67 < var62.size(); var67++) {
            var66 += var62.get(var67);
            var7.cumulGrottes[var67] = var66;
         }

         var7.totalGrottes = var66;
         this.regions[var17] = var7;
      }

      HashSet var18 = new HashSet();
      HashSet var20 = new HashSet();
      if (var3 != null) {
         for (Pair var23 : var3.values()) {
            Parameter var30 = ((ParameterPoint)var23.getFirst()).depth();
            if (var30.min() > 0L && var30.max() < Climate.quantizeCoord(1.0F)) {
               var20.add((Holder)var23.getSecond());
            } else {
               var18.add((Holder)var23.getSecond());
            }
         }
      }

      var20.removeAll(var18);
      this.sousTerrainSeulement = var20;
      Holder var22 = (Holder)var4.get(ResourceLocation.withDefaultNamespace("deep_dark"));
      if (var22 != null) {
         this.grottesGardees.add(var22);
      }

      this.passages = new Holder[var1.passageBiome.size()];

      for (int var24 = 0; var24 < this.passages.length; var24++) {
         int[] var31 = var1.passagePaire.get(var24);
         this.passages[var24] = this.trouver(
            var4, var1.passageBiome.get(var24), "passage " + var1.regions.get(var31[0]).nom + " / " + var1.regions.get(var31[1]).nom
         );
      }

      this.lagon = var1.lagonBiome == null ? null : this.trouver(var4, var1.lagonBiome, "lagon");
      this.recif = var1.recifBiome == null ? null : this.trouver(var4, var1.recifBiome, "recif");
      this.passes = var1.passesBiome == null ? null : this.trouver(var4, var1.passesBiome, "passes du lagon");
      this.zones = new Holder[var1.zoneBiome.length];

      for (int var25 = 0; var25 < this.zones.length; var25++) {
         this.zones[var25] = this.trouver(var4, var1.zoneBiome[var25], "zone " + var1.zoneNom[var25]);
      }

      this.plage = (Holder<Biome>)var4.get(ResourceLocation.withDefaultNamespace("beach"));

      for (CarteIle.Sculpture var32 : var1.sculptures) {
         if (var32.biomeTerre != null) {
            Holder var38 = this.trouver(var4, var32.biomeTerre, var32.nom);
            if (var38 != null) {
               this.bioSculpt.put(var32, var38);
            }
         }
      }

      if (var1.rnOceanChaud > 0.0) {
         Holder var27 = (Holder)var4.get(ResourceLocation.withDefaultNamespace("lukewarm_ocean"));
         Holder var33 = (Holder)var4.get(ResourceLocation.withDefaultNamespace("deep_lukewarm_ocean"));

         for (String var58 : new String[]{"frozen_ocean", "cold_ocean"}) {
            Holder var63 = (Holder)var4.get(ResourceLocation.withDefaultNamespace(var58));
            if (var63 != null && var27 != null) {
               this.oceansFroids.put(var63, var27);
            }
         }

         for (String var59 : new String[]{"deep_frozen_ocean", "deep_cold_ocean"}) {
            Holder var64 = (Holder)var4.get(ResourceLocation.withDefaultNamespace(var59));
            if (var64 != null && var33 != null) {
               this.oceansFroids.put(var64, var33);
            }
         }
      }

      for (CarteIle.Sculpture var34 : var1.sculptures) {
         for (Entry var49 : var34.biomesRemplaces.entrySet()) {
            Holder var54 = this.trouver(var4, (String)var49.getKey(), var34.nom);
            Holder var60 = this.trouver(var4, (String)var49.getValue(), var34.nom);
            if (var54 != null && var60 != null) {
               this.rempSculpt.computeIfAbsent(var34, var0 -> new HashMap<>()).put(var54, var60);
            }
         }
      }

      Holder var29 = (Holder)var4.get(ResourceLocation.withDefaultNamespace("snowy_beach"));
      this.plageLargeur = entier(var1, "plage_largeur_blocs", 24);
      this.plageMer = entier(var1, "plage_cote_mer_blocs", 8);
      this.plageHauteur = entier(var1, "plage_hauteur_max_blocs", 5);
      this.mer = entier(var1, "niveau_mer", 63);

      for (int var35 = 0; var35 < this.regions.length; var35++) {
         CarteIle.Region var42 = var1.regions.get(var35);
         TableBiomes.RegionBiomes var50 = this.regions[var35];
         if (var42.plageDefinie) {
            var50.plage = var42.plage == null ? null : this.trouver(var4, var42.plage, var42.nom);
         } else {
            var50.plage = var50.froide && var29 != null ? var29 : this.plage;
         }
      }

      for (String var43 : this.avertissements) {
         CarteIle.LOG.warn("[atheria_ile] {}", var43);
      }
   }

   private static double seuil(CarteIle var0, long var1, double var3) {
      short var5 = 4096;
      double[] var6 = new double[var5];

      for (int var7 = 0; var7 < var5; var7++) {
         var6[var7] = var0.bruit((double)var7 * 0.6180339887 * 7.3, (double)(var7 % 64) * 1.4142135623 + (double)var7 * 0.0137, var1);
      }

      Arrays.sort(var6);
      int var8 = (int)Math.min((long)(var5 - 1), Math.max(0L, Math.round((1.0 - var3) * (double)var5)));
      return var6[var8];
   }

   private static int entier(CarteIle var0, String var1, int var2) {
      return var0.config.has(var1) && !var0.config.get(var1).isJsonNull() ? var0.config.get(var1).getAsInt() : var2;
   }

   boolean surPlage(int var1, int var2, int var3) {
      if (this.plageLargeur > 0 && var2 >= this.mer - 3 && var2 <= this.mer + this.plageHauteur) {
         double var4 = this.carte.distanceBlocs((double)var1, (double)var3);
         return var4 > (double)(-this.plageMer) && var4 < (double)this.plageLargeur;
      } else {
         return false;
      }
   }

   private Holder<Biome> trouver(Map<ResourceLocation, Holder<Biome>> var1, String var2, String var3) {
      ResourceLocation var4 = ResourceLocation.tryParse(var2);
      Holder var5 = var4 == null ? null : (Holder)var1.get(var4);
      if (var5 == null) {
         this.avertissements.add("region '" + var3 + "' : biome '" + var2 + "' absent du monde, ignore");
      }

      return var5;
   }

   boolean garder(Holder<Biome> var1) {
      return var1.is(BiomeTags.IS_OCEAN) || var1.is(BiomeTags.IS_DEEP_OCEAN) || var1.is(BiomeTags.IS_RIVER) || var1.is(BiomeTags.IS_BEACH) || this.grotte(var1);
   }

   boolean grotte(Holder<Biome> var1) {
      return var1.is(Biomes.IS_UNDERGROUND) || var1.is(Biomes.IS_CAVE) || this.sousTerrainSeulement.contains(var1);
   }

   private static Holder<Biome> tirer(Holder<Biome>[] var0, int[] var1, int var2, double var3) {
      int var5 = (int)(var3 * (double)var2);

      for (int var6 = 0; var6 < var1.length; var6++) {
         if (var5 < var1[var6]) {
            return var0[var6];
         }
      }

      return var0[var0.length - 1];
   }

   public Holder<Biome> choisir(Holder<Biome> var1, int var2, int var3, int var4) {
      Holder var5 = this.choisir0(var1, var2, var3, var4);
      if (!this.oceansFroids.isEmpty()) {
         Holder var6 = this.oceansFroids.get(var5);
         if (var6 != null) {
            var5 = var6;
         }
      }

      if (!this.rempSculpt.isEmpty()) {
         CarteIle.Sculpture var10 = this.carte.sculptureA(var2, var4);
         if (var10 != null) {
            Map var7 = this.rempSculpt.get(var10);
            if (var7 != null) {
               Holder var8 = (Holder)var7.get(var5);
               if (var8 != null) {
                  var5 = var8;
               }
            }
         }
      }

      if (this.carte.rnSculpturesChaudes
         && var5 != this.lagon
         && var5 != this.plage
         && !this.carte.sculptures.isEmpty()
         && !this.grotte(var5)
         && ((Biome)var5.value()).getBaseTemperature() < 0.15F) {
         CarteIle.Sculpture var11 = this.carte.sculptureA(var2, var4);
         if (var11 != null && !var11.ilot) {
            double var12 = (double)var11.haut[(var4 - var11.z0) * var11.w + (var2 - var11.x0)];
            if (var12 < 62.5) {
               if (this.lagon != null) {
                  return this.lagon;
               }
            } else if (var12 < 66.0) {
               Holder var9 = this.plageRegion(var2, var4);
               if (var9 != null) {
                  return var9;
               }
            }
         }
      }

      return var5;
   }

   private Holder<Biome> plageRegion(int var1, int var2) {
      Holder var3 = this.regions[this.carte.region(var1, var2)].plage;
      return var3 != null && ((Biome)var3.value()).getBaseTemperature() >= 0.15F ? var3 : this.plage;
   }

   private Holder<Biome> choisir0(Holder<Biome> var1, int var2, int var3, int var4) {
      if (this.zones.length > 0) {
         int var5 = this.carte.zoneBiome(var2, var4);
         if (var5 >= 0 && this.zones[var5] != null && !this.grotte(var1)) {
            if (!this.carte.zonePlage[var5]
               && !var1.is(BiomeTags.IS_OCEAN)
               && !var1.is(BiomeTags.IS_DEEP_OCEAN)
               && !var1.is(BiomeTags.IS_RIVER)
               && this.carte.distanceBlocs((double)var2, (double)var4) >= 0.0) {
               return this.zones[var5];
            }

            if (this.carte.zoneLacs[var5]
               && (var1.is(BiomeTags.IS_OCEAN) || var1.is(BiomeTags.IS_DEEP_OCEAN) || var1.is(BiomeTags.IS_RIVER))
               && this.carte.classeA((double)var2, (double)var4) >= 3) {
               return this.zones[var5];
            }
         }
      }

      if (!this.carte.sculptures.isEmpty() && !this.grotte(var1)) {
         CarteIle.Sculpture var12 = this.carte.sculptureA(var2, var4);
         if (var12 != null && var12.ilot) {
            double var6 = (double)var12.haut[(var4 - var12.z0) * var12.w + (var2 - var12.x0)];
            if (var6 >= 62.5) {
               Holder var8 = var6 >= 64.5 ? this.bioSculpt.get(var12) : null;
               if (var8 != null) {
                  return var8;
               }

               if (this.plage != null) {
                  return this.plage;
               }
            }

            if (this.lagon != null) {
               return this.lagon;
            }
         }

         if (var12 != null && !var12.ilot && this.carte.rnSculpturesChaudes && ((Biome)var1.value()).getBaseTemperature() < 0.15F) {
            double var19 = (double)var12.haut[(var4 - var12.z0) * var12.w + (var2 - var12.x0)];
            if (var19 < 62.5) {
               if (this.lagon != null) {
                  return this.lagon;
               }
            } else if (var19 < 66.0) {
               Holder var24 = this.plageRegion(var2, var4);
               if (var24 != null) {
                  return var24;
               }
            }
         }
      }

      if (this.carte.rnIlotsChauds > 0.0 && !this.grotte(var1) && this.carte.dansIlotSable(var2, var4, this.carte.rnIlotsChauds)) {
         if (!var1.is(BiomeTags.IS_OCEAN) && !var1.is(BiomeTags.IS_DEEP_OCEAN)) {
            if (this.plage != null) {
               return this.plage;
            }
         } else if (this.lagon != null) {
            return this.lagon;
         }
      }

      if (this.carte.rnLagonBiome > 0.0 && (this.lagon != null || this.recif != null) && !this.grotte(var1) && !var1.is(BiomeTags.IS_RIVER)) {
         int var13 = this.carte.classeA((double)var2, (double)var4);
         if ((var13 == 1 || var13 == 2) && this.carte.distanceCarteBrute(var2, var4) < -48.0 && !this.carte.dansIlotSable(var2, var4)) {
            Holder var20 = var13 == 1 ? this.lagon : this.recif;
            if (var20 != null) {
               return this.passes != null && this.carte.dansPasse(var2, var4) ? this.passes : var20;
            }
         }
      }

      if (this.surPlage(var2, var3, var4)
         && !var1.is(BiomeTags.IS_RIVER)
         && !var1.is(BiomeTags.IS_DEEP_OCEAN)
         && !var1.is(Biomes.IS_UNDERGROUND)
         && !var1.is(Biomes.IS_CAVE)
         && !this.sousTerrainSeulement.contains(var1)) {
         Holder var14 = this.regions[this.carte.region(var2, var4)].plage;
         if (var14 != null) {
            return var14;
         }
      }

      if (this.garder(var1)) {
         if (this.grotte(var1)) {
            if (this.grottesGardees.contains(var1)) {
               return var1;
            } else {
               int var18 = this.carte.region(var2, var4);
               TableBiomes.RegionBiomes var23 = this.regions[var18];
               return var23.grottes.length == 0
                  ? var1
                  : tirer(var23.grottes, var23.cumulGrottes, var23.totalGrottes, this.carte.tirageCellule(var2, var4, 160, var18 + 100));
            }
         } else {
            if ((this.lagon != null || this.recif != null) && var1.is(BiomeTags.IS_OCEAN) && !var1.is(BiomeTags.IS_RIVER)) {
               int var17 = this.carte.classeA((double)var2, (double)var4);
               Holder var22 = var17 == 1 ? this.lagon : (var17 == 2 ? this.recif : null);
               if (var22 != null) {
                  return this.passes != null && this.carte.dansPasse(var2, var4) ? this.passes : var22;
               }
            }

            return this.plage != null && var1.is(BiomeTags.IS_BEACH) && var1.is(Biomes.IS_SNOWY) && !this.regions[this.carte.region(var2, var4)].froide
               ? this.plage
               : var1;
         }
      } else {
         if (this.zones.length > 0) {
            int var15 = this.carte.zoneBiome(var2, var4);
            if (var15 >= 0 && this.zones[var15] != null) {
               return this.zones[var15];
            }
         }

         int var16 = this.carte.regionPassage(var2, var4);
         int var21 = var16 & 0xFF;
         TableBiomes.RegionBiomes var7 = this.regions[var21];
         if (var7.biomes.length == 0) {
            return var1;
         } else if (var7.montagne != null && var1.is(BiomeTags.IS_MOUNTAIN)) {
            return var7.montagne;
         } else {
            int var25 = (var16 >> 8) - 1;
            if (var25 >= 0 && this.passages[var25] != null) {
               return this.passages[var25];
            } else {
               for (int var9 = 0; var9 < var7.taches.length; var9++) {
                  double var10 = var7.tacheTaille[var9];
                  if (this.carte.bruit((double)var2 / var10, (double)var4 / var10, var7.tacheCanal[var9]) > var7.tacheSeuil[var9]) {
                     return var7.taches[var9];
                  }
               }

               return var7.biomes.length == 1
                  ? var7.biomes[0]
                  : tirer(var7.biomes, var7.cumul, var7.total, this.carte.tirageCellule(var2, var4, var7.cellule, var21));
            }
         }
      }
   }

   public boolean attendu(int var1, Holder<Biome> var2, int var3, int var4) {
      if (this.attendu(var1, var2)) {
         return true;
      } else {
         int var5 = this.zones.length == 0 ? -1 : this.carte.zoneBiome(var3, var4);
         return var5 >= 0 && var2.equals(this.zones[var5]);
      }
   }

   public boolean attendu(int var1, Holder<Biome> var2) {
      TableBiomes.RegionBiomes var3 = this.regions[var1];
      if (var2.equals(var3.montagne)) {
         return true;
      } else if (!var2.equals(this.plage) && !var2.equals(var3.plage)) {
         for (Holder var7 : var3.biomes) {
            if (var7.equals(var2)) {
               return true;
            }
         }

         for (Holder var16 : var3.taches) {
            if (var16.equals(var2)) {
               return true;
            }
         }

         for (Holder var17 : var3.grottes) {
            if (var17.equals(var2)) {
               return true;
            }
         }

         for (int var10 = 0; var10 < this.passages.length; var10++) {
            int[] var13 = this.carte.passagePaire.get(var10);
            if ((var13[0] == var1 || var13[1] == var1) && var2.equals(this.passages[var10])) {
               return true;
            }
         }

         return false;
      } else {
         return true;
      }
   }

   static final class RegionBiomes {
      Holder<Biome>[] biomes;
      int[] cumul;
      int total;
      Holder<Biome> montagne;
      int cellule;
      boolean froide;
      Holder<Biome> plage;
      Holder<Biome>[] taches;
      double[] tacheTaille;
      double[] tacheSeuil;
      long[] tacheCanal;
      Holder<Biome>[] grottes;
      int[] cumulGrottes;
      int totalGrottes;
   }
}
