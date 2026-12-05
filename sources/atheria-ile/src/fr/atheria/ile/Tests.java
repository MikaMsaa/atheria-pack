package fr.atheria.ile;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.TreeMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.imageio.ImageIO;
import net.minecraft.core.Holder;
import net.minecraft.core.QuartPos;
import net.minecraft.core.BlockPos.MutableBlockPos;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerChunkCache;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.TicketType;
import net.minecraft.tags.BiomeTags;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.biome.BiomeSource;
import net.minecraft.world.level.biome.Climate.Sampler;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.chunk.LevelChunk;
import net.minecraft.world.level.levelgen.RandomState;
import net.minecraft.world.level.levelgen.Heightmap.Types;
import net.minecraft.world.level.material.MapColor;
import net.neoforged.neoforge.common.Tags.Biomes;

public final class Tests {
   private static final AtomicBoolean RENDU_EN_COURS = new AtomicBoolean(false);
   private static volatile boolean renduFini;
   private static volatile boolean arretDemande;
   private static ArrayDeque<ChunkPos> aGenerer;
   private static int zoneTotal;
   private static int zoneX;
   private static int zoneZ;
   private static int zoneRayon;
   private static final List<int[]> ZONES = new ArrayList<>();
   private static final List<String> ZONES_NOMS = new ArrayList<>();
   private static long zoneDebut;
   private static int zoneFaits;
   private static boolean routesAValider;
   private static boolean volumesAValider;
   private static final int EN_VOL_MAX = 24;
   private static final long ZONE_DELAI_MS = 1800000L;
   private static final TicketType<ChunkPos> TICKET = TicketType.create("atheria_ile_test", Comparator.comparingLong(ChunkPos::toLong));
   private static final List<ChunkPos> enVol = new ArrayList<>();
   private static final List<ChunkPos> tenus = new ArrayList<>();
   private static int compteurReleves;
   private static volatile MinecraftServer serveur;
   private static volatile boolean annule;

   private Tests() {
   }

   static void demarrage(MinecraftServer var0) {
      if (var0.isRunning()) {
         annule = false;
         serveur = var0;
         renduFini = false;
         aGenerer = null;
         CarteIle var1 = CarteIle.active();
         if (var1 == null) {
            CarteIle.LOG
               .info(
                  CarteIle.tentee()
                     ? "[atheria_ile] carte non chargee : pas de rendu ni de tests (voir l'erreur plus haut)"
                     : "[atheria_ile] aucune ile dans ce monde (datapack absent) : le mod ne fait rien"
               );
         } else {
            arretDemande = bool(var1.config, "arret_apres_tests");
            ReliefBake.demarrage(var0, var1);
            if (var1.config.has("commandes_test") && var1.config.get("commandes_test").isJsonArray()) {
               for (JsonElement var3 : var1.config.getAsJsonArray("commandes_test")) {
                  String var4 = var3.getAsString();
                  CarteIle.LOG.info("[atheria_ile] commande de test : {}", var4);
                  var0.getCommands().performPrefixedCommand(var0.createCommandSourceStack(), var4);
               }
            }

            boolean var7 = bool(var1.config, "rendu_au_demarrage");
            JsonElement var8 = var1.config.get("zone_reelle");
            ZONES.clear();
            ZONES_NOMS.clear();
            if (var1.config.has("zones_reelles") && var1.config.get("zones_reelles").isJsonArray()) {
               for (JsonElement var5 : var1.config.getAsJsonArray("zones_reelles")) {
                  JsonObject var6 = var5.getAsJsonObject();
                  ZONES.add(new int[]{var6.get("x").getAsInt(), var6.get("z").getAsInt(), Math.max(1, Math.min(48, var6.get("rayon_chunks").getAsInt()))});
                  ZONES_NOMS.add(var6.has("nom") ? var6.get("nom").getAsString().replaceAll("[^A-Za-z0-9_-]", "_") : "zone" + ZONES.size());
               }

               zoneRayon = ZONES.isEmpty() ? 0 : 1;
            } else if (var8 != null && var8.isJsonObject()) {
               JsonObject var9 = var8.getAsJsonObject();
               zoneX = var9.get("x").getAsInt();
               zoneZ = var9.get("z").getAsInt();
               zoneRayon = Math.max(1, Math.min(48, var9.get("rayon_chunks").getAsInt()));
               ZONES.add(new int[]{zoneX, zoneZ, zoneRayon});
               ZONES_NOMS.add("reelle");
            } else {
               zoneRayon = 0;
            }

            if (Recensement.demande(var1)) {
               Thread var11 = new Thread(() -> {
                  try {
                     Recensement.executer(var0, var1);
                  } catch (Throwable var4x) {
                     CarteIle.LOG.error("[atheria_ile] ECHEC du recensement", var4x);
                     ecrire(var1, "rapport-recensement.txt", "ECHEC du recensement :\n" + pile(var4x));
                  }

                  if (var7 && !annule) {
                     lancerRendu(var0, true);
                  } else {
                     renduFini = true;
                  }
               }, "atheria_ile-recensement");
               var11.setDaemon(true);
               var11.start();
            } else {
               if (var7) {
                  lancerRendu(var0, true);
               } else {
                  renduFini = true;
               }
            }
         }
      }
   }

   static void ecrireRapport(CarteIle var0, String var1, String var2) {
      ecrire(var0, var1, var2);
   }

   static void arreter() {
      ReliefBake.arret = true;
      annule = true;
      serveur = null;
      aGenerer = null;
   }

   private static boolean bool(JsonObject var0, String var1) {
      return var0.has(var1) && !var0.get(var1).isJsonNull() && var0.get(var1).getAsBoolean();
   }

   static boolean lancerRendu(MinecraftServer var0, boolean var1) {
      CarteIle var2 = CarteIle.active();
      if (var2 != null && !annule && var0.isRunning() && RENDU_EN_COURS.compareAndSet(false, true)) {
         Thread var3 = new Thread(() -> {
            try {
               rendu(var0, var2);
            } catch (Throwable var7) {
               CarteIle.LOG.error("[atheria_ile] ECHEC du rendu", var7);
               ecrire(var2, "rapport.txt", "ECHEC du rendu :\n" + pile(var7));
            } finally {
               RENDU_EN_COURS.set(false);
               if (var1) {
                  renduFini = true;
               }
            }
         }, "atheria_ile-rendu");
         var3.setDaemon(true);
         var3.start();
         return true;
      } else {
         return false;
      }
   }

   private static void rendu(MinecraftServer var0, CarteIle var1) throws Exception {
      long var2 = System.currentTimeMillis();
      ServerLevel var4 = var0.overworld();
      ChunkGenerator var5 = var4.getChunkSource().getGenerator();
      RandomState var6 = var4.getChunkSource().randomState();
      BiomeSource var7 = var5.getBiomeSource();
      Sampler var8 = var6.sampler();
      int var9 = var5.getSeaLevel();
      int var10 = var1.config.has("rendu_pas_blocs") ? Math.max(4, var1.config.get("rendu_pas_blocs").getAsInt()) : 32;
      int var11 = var1.w * var1.bpp;
      int var12 = var1.h * var1.bpp;
      int var13 = var11 / var10;
      int var14 = var12 / var10;
      int[] var15 = new int[var13 * var14];
      Holder[] var16 = new Holder[var13 * var14];
      int var17 = Math.max(1, Math.min(4, Runtime.getRuntime().availableProcessors() - 1));
      ExecutorService var18 = Executors.newFixedThreadPool(var17, var0x -> {
         Thread var1x = new Thread(var0x, "atheria_ile-rendu-calcul");
         var1x.setDaemon(true);
         return var1x;
      });
      ArrayList<Future> var19 = new ArrayList<>();

      for (int var20i = 0; var20i < var14; var20i++) {
         final int var20 = var20i;
         var19.add(var18.submit(() -> {
            if (!annule && var0.isRunning()) {
               for (int var13x = 0; var13x < var13; var13x++) {
                  if (annule) {
                     return;
                  }

                  int var14x = (int)var1.origineX + var13x * var10 + var10 / 2;
                  int var15x = (int)var1.origineZ + var20 * var10 + var10 / 2;
                  int var16x = var5.getBaseHeight(var14x, var15x, Types.OCEAN_FLOOR_WG, var4, var6);
                  var15[var20 * var13 + var13x] = var16x;
                  int var17x = Math.max(var16x, var9);
                  var16[var20 * var13 + var13x] = var7.getNoiseBiome(QuartPos.fromBlock(var14x), QuartPos.fromBlock(var17x), QuartPos.fromBlock(var15x), var8);
               }
            }
         }));
      }

      try {
         int var65 = 0;

         for (Future var22 : var19) {
            if (annule || !var0.isRunning()) {
               CarteIle.LOG.info("[atheria_ile] rendu annule : le serveur s'arrete");
               return;
            }

            var22.get();
            if (++var65 % 75 == 0) {
               CarteIle.LOG.info("[atheria_ile] rendu : {} / {} lignes", var65, var14);
            }
         }
      } finally {
         var18.shutdownNow();
      }

      if (!annule) {
         TableBiomes var66 = IleSources.derniere;
         BufferedImage var67 = new BufferedImage(var13, var14, 1);
         BufferedImage var68 = new BufferedImage(var13, var14, 1);
         BufferedImage var23 = new BufferedImage(var13, var14, 1);
         HashMap<String, Integer> var24 = new HashMap<>();
         TreeMap<String, TreeMap<String, Integer>> var25 = new TreeMap<>();
         int var26 = 0;
         int var27 = 0;
         int var28 = 0;
         int var29 = 0;
         int var30 = 0;
         int var31 = 0;
         int var32 = 0;
         int var33 = 0;
         int var34 = 0;
         int var35 = 0;
         int var36 = 0;
         int var37 = 0;
         int var38 = 0;
         int var39 = 0;
         int var40 = Integer.MAX_VALUE;
         int var41 = Integer.MIN_VALUE;
         TreeMap<String, TreeMap<String, Integer>> var42 = new TreeMap<>();
         TreeMap<String, Integer> var43 = new TreeMap<>();

         for (int var44 = 0; var44 < var14; var44++) {
            for (int var45 = 0; var45 < var13; var45++) {
               int var46 = var44 * var13 + var45;
               int var47 = (int)var1.origineX + var45 * var10 + var10 / 2;
               int var48 = (int)var1.origineZ + var44 * var10 + var10 / 2;
               int var49 = var15[var46];
               var40 = Math.min(var40, var49);
               var41 = Math.max(var41, var49);
               boolean var50 = var49 > var9;
               boolean var51 = var1.classeA((double)var47, (double)var48) >= 3;
               if (var51) {
                  var32++;
               }

               if (var50) {
                  var33++;
               }

               double var52 = var1.distanceBlocs((double)var47, (double)var48);
               boolean var54 = !var50 && var51 && var16[var46].is(BiomeTags.IS_RIVER);
               if (var54) {
                  var38++;
               } else if (var50 != var51) {
                  if (Math.abs(var52) > 96.0) {
                     var34++;
                     double var55 = ((double)var47 - var1.origineX) / (double)var1.bpp;
                     double var57 = ((double)var48 - var1.origineZ) / (double)var1.bpp;
                     int var59 = Math.max(0, Math.min(var1.h - 1, (int)var57)) * var1.w + Math.max(0, Math.min(var1.w - 1, (int)var55));
                     double var60 = (double)(Math.min(var1.dRiviere[var59], var1.dLac[var59]) * (float)var1.bpp);
                     if (var60 < var1.valleeRiviere) {
                        var26++;
                     } else if ("vase".equals(var1.regions.get(var1.region(var47, var48)).cote)) {
                        var27++;
                     } else if (var51) {
                        var28++;
                     } else {
                        var29++;
                     }
                  } else {
                     var35++;
                  }
               }

               double var75 = ((double)var47 - var1.origineX) / (double)var1.bpp;
               double var77 = ((double)var48 - var1.origineZ) / (double)var1.bpp;
               int var79 = Math.max(0, Math.min(var1.h - 1, (int)var77)) * var1.w + Math.max(0, Math.min(var1.w - 1, (int)var75));
               if (var1.dRiviere[var79] < 0.5F || var1.dLac[var79] < 0.5F) {
                  var31++;
                  if (!var50) {
                     var30++;
                  }
               }

               if (var50
                  && var16[var46].is(BiomeTags.IS_BEACH)
                  && var16[var46].is(Biomes.IS_SNOWY)
                  && var66 != null
                  && !var66.regions[var1.region(var47, var48)].froide) {
                  var39++;
               }

               String var76 = nom(var16[var46]);
               int var56 = var1.zoneBiome(var47, var48);
               if (var56 >= 0) {
                  var25.computeIfAbsent(var1.zoneNom[var56], var0x -> new TreeMap<>()).merge((var50 ? "terre " : "eau   ") + var76, 1, Integer::sum);
               }

               int var78 = var24.computeIfAbsent(var76, Tests::couleurBiome);
               double var58 = var50 ? 0.75 + 0.25 * Math.min(1.0, (double)(var49 - var9) / 120.0) : 0.55;
               var67.setRGB(var45, var44, assombrir(var78, var58));
               var68.setRGB(var45, var44, var50 ? gris(var49, var9) : eau(var49, var9));
               int var80 = 2105376;
               if (var54) {
                  var80 = 3170559;
               } else if (var50 != var51) {
                  var80 = Math.abs(var52) > 96.0 ? 16719904 : 16752704;
               }

               if (var50 && var66 != null) {
                  var36++;
                  int var61 = var1.region(var47, var48);
                  String var62 = var1.regions.get(var61).nom;
                  var42.computeIfAbsent(var62, var0x -> new TreeMap<>()).merge(var76, 1, Integer::sum);
                  if (!var66.garder(var16[var46]) && !var66.attendu(var61, var16[var46], var47, var48)) {
                     var37++;
                     var43.merge(var76, 1, Integer::sum);
                     var80 = 16776960;
                  } else if (var80 == 2105376) {
                     var80 = 3042106;
                  }
               }

               var23.setRGB(var45, var44, var80);
            }
         }

         Path var69 = var1.dossier.resolve("rendus");
         Files.createDirectories(var69);
         ImageIO.write(var67, "png", var69.resolve("rendu-biomes.png").toFile());
         ImageIO.write(var68, "png", var69.resolve("rendu-relief.png").toFile());
         ImageIO.write(var23, "png", var69.resolve("rendu-ecarts.png").toFile());
         StringBuilder var70 = new StringBuilder();
         long var71 = System.currentTimeMillis() - var2;
         int var72 = var13 * var14;
         var70.append("RENDU DE L'ILE (sans generer de chunk)\n");
         var70.append(String.format("echantillons : %d x %d (1 tous les %d blocs), duree %.1f s%n", var13, var14, var10, (double)var71 / 1000.0));
         var70.append(String.format("hauteur du fond : min %d, max %d, niveau de la mer %d%n", var40, var41, var9));
         var70.append(
            String.format(
               "terre sur l'image : %.1f %%, terre generee : %.1f %%%n", 100.0 * (double)var32 / (double)var72, 100.0 * (double)var33 / (double)var72
            )
         );
         var70.append(String.format("ecarts terre/mer pres des cotes (< 96 blocs) : %d (%.2f %%)%n", var35, 100.0 * (double)var35 / (double)var72));
         var70.append(String.format("rivieres dans les terres (normal, en bleu) : %d (%.2f %%)%n", var38, 100.0 * (double)var38 / (double)var72));
         var70.append(
            String.format("ecarts terre/mer FRANCS hors rivieres (> 96 blocs de la cote) : %d (%.2f %%)%n", var34, 100.0 * (double)var34 / (double)var72)
         );
         var70.append(
            String.format(
               "   dont pres d'une riviere/lac dessine (voulu) : %d, regions a cote de vase (voulu) : %d, eau dans les terres : %d, terre en mer : %d%n",
               var26,
               var27,
               var28,
               var29
            )
         );
         var70.append(String.format("   ecarts francs hors voulus : %d (%.2f %%)%n", var28 + var29, 100.0 * (double)(var28 + var29) / (double)var72));
         var70.append(
            String.format(
               "rivieres et lacs dessines : %d echantillons, %d en eau (%.0f %%)%n", var31, var30, var31 == 0 ? 0.0 : 100.0 * (double)var30 / (double)var31
            )
         );
         var70.append(String.format("plages enneigees dans une region non froide : %d (attendu 0)%n", var39));
         var70.append(
            String.format(
               "biomes de surface hors liste de leur region : %d sur %d echantillons de terre (%.2f %%)%n",
               var37,
               var36,
               var36 == 0 ? 0.0 : 100.0 * (double)var37 / (double)var36
            )
         );
         var43.forEach((var1x, var2x) -> var70.append("   hors liste : ").append(var1x).append(" x").append(var2x).append('\n'));
         if (var66 != null) {
            for (String var74 : var66.avertissements) {
               var70.append("AVERTISSEMENT : ").append(var74).append('\n');
            }
         } else {
            var70.append("AVERTISSEMENT : aucune table de biomes construite (la source de biomes n'a pas ete reconnue)\n");
         }

         if (!var25.isEmpty()) {
            var70.append("\nZONES DE BIOME FORCE (echantillons dans la zone, terre et eau)\n");
            var25.forEach((var1x, var2x) -> {
               var70.append(var1x).append('\n');
               var2x.forEach((var1xx, var2xx) -> var70.append("   ").append(var1xx).append(" x").append(var2xx).append('\n'));
            });
         }

         var70.append("\nBIOMES PAR REGION (echantillons de terre)\n");
         var42.forEach(
            (var1x, var2x) -> {
               int var3 = var2x.values().stream().mapToInt(Integer::intValue).sum();
               var70.append(var1x).append(" (").append(var3).append(")\n");
               var2x.entrySet()
                  .stream()
                  .sorted((var0xx, var1xx) -> (Integer)var1xx.getValue() - (Integer)var0xx.getValue())
                  .forEach(
                     var2xx -> var70.append(
                           String.format("   %5.1f %%  %s%n", 100.0 * (double)((Integer)var2xx.getValue()).intValue() / (double)var3, var2xx.getKey())
                        )
                  );
            }
         );
         var70.append("\nLEGENDE rendu-biomes.png\n");
         new TreeMap<>(var24).forEach((var1x, var2x) -> var70.append(String.format("   #%06x  %s%n", var2x, var1x)));
         ecrire(var1, "rapport.txt", var70.toString());
         CarteIle.LOG
            .info(
               "[atheria_ile] rendu termine en {} s : ecarts francs {} / {}, rivieres {}, biomes hors liste {}, plages enneigees tropicales {}",
               new Object[]{var71 / 1000L, var34, var72, var38, var37, var39}
            );
      }
   }

   private static String nom(Holder<Biome> var0) {
      return var0.unwrapKey().<ResourceLocation>map(ResourceKey::location).map(Object::toString).orElse("?");
   }

   private static int couleurBiome(String var0) {
      long var1 = (long)var0.hashCode() * -7046029254386353131L;
      float var3 = (float)(var1 >>> 40 & 65535L) / 65535.0F;
      float var4 = 0.45F + (float)(var1 >>> 20 & 255L) / 255.0F * 0.4F;
      float var5 = 0.65F + (float)(var1 >>> 8 & 255L) / 255.0F * 0.3F;
      if (var0.contains("ocean")) {
         return 1982346;
      } else if (var0.contains("river")) {
         return 4159204;
      } else {
         return var0.contains("beach") ? 15260832 : Color.HSBtoRGB(var3, var4, var5) & 16777215;
      }
   }

   private static int assombrir(int var0, double var1) {
      int var3 = (int)((double)(var0 >> 16 & 0xFF) * var1);
      int var4 = (int)((double)(var0 >> 8 & 0xFF) * var1);
      int var5 = (int)((double)(var0 & 0xFF) * var1);
      return var3 << 16 | var4 << 8 | var5;
   }

   private static int gris(int var0, int var1) {
      int var2 = (int)Math.max(40.0, Math.min(255.0, 70.0 + (double)(var0 - var1) * 1.2));
      return var2 << 16 | var2 << 8 | var2;
   }

   private static int eau(int var0, int var1) {
      int var2 = Math.max(0, var1 - var0);
      int var3 = Math.max(60, 230 - var2 * 4);
      return 1310720 | var3 / 2 << 8 | var3;
   }

   static void tick(MinecraftServer var0) {
      if (serveur == var0 && renduFini && !annule && var0.isRunning()) {
         CarteIle var1 = CarteIle.active();
         if (var1 != null) {
            if (aGenerer == null) {
               aGenerer = new ArrayDeque<>();
               enVol.clear();
               tenus.clear();
               zoneFaits = 0;
               routesAValider = false;
               if (zoneRayon > 0) {
                  for (int[] var3 : ZONES) {
                     int var4 = var3[0] >> 4;
                     int var5 = var3[1] >> 4;
                     int var6 = var3[2];

                     for (int var7 = -var6; var7 <= var6; var7++) {
                        for (int var8 = -var6; var8 <= var6; var8++) {
                           aGenerer.add(new ChunkPos(var4 + var8, var5 + var7));
                        }
                     }
                  }

                  zoneTotal = aGenerer.size();
                  zoneDebut = System.currentTimeMillis();
                  CarteIle.LOG.info("[atheria_ile] generation reelle de {} chunks autour de {} {}", new Object[]{zoneTotal, zoneX, zoneZ});
               }

               if (bool(var1.config, "valider_routes") && !var1.routes.isEmpty()) {
                  ValidationRoutes.init(var1);
                  LinkedHashSet<Long> var15 = new LinkedHashSet<>();

                  for (ChunkPos var25 : aGenerer) {
                     var15.add(Long.valueOf(var25.toLong()));
                  }

                  var15.addAll(ValidationRoutes.ordre());
                  aGenerer.clear();

                  for (long var26 : var15) {
                     aGenerer.add(new ChunkPos(var26));
                  }

                  routesAValider = true;
                  CarteIle.LOG.info("[atheria_ile] validation des routes : {} chunks a generer le long du trace", aGenerer.size());
               }

               volumesAValider = false;
               if (bool(var1.config, "valider_volumes") && !var1.volumes.vide()) {
                  LinkedHashSet<Long> var16 = new LinkedHashSet<>();

                  for (ChunkPos var27 : aGenerer) {
                     var16.add(Long.valueOf(var27.toLong()));
                  }

                  var16.addAll(ValidationVolumes.chunks(var1));
                  aGenerer.clear();

                  for (long var28 : var16) {
                     aGenerer.add(new ChunkPos(var28));
                  }

                  volumesAValider = true;
                  CarteIle.LOG.info("[atheria_ile] validation des volumes souterrains : {} chunks a generer en tout", aGenerer.size());
               }

               List var17 = Sondes.choisirVolumes(var1);
               if (!var17.isEmpty()) {
                  LinkedHashSet<Long> var23 = new LinkedHashSet<>();

                  for (ChunkPos var33 : aGenerer) {
                     var23.add(Long.valueOf(var33.toLong()));
                  }

                  var23.addAll(var17);
                  aGenerer.clear();

                  for (long var34 : var23) {
                     aGenerer.add(new ChunkPos(var34));
                  }

                  CarteIle.LOG.info("[atheria_ile] sonde des volumes : {} chunks, {} chunks a generer en tout", var17.size(), aGenerer.size());
               }

               zoneTotal = aGenerer.size();
               zoneDebut = System.currentTimeMillis();
            }

            ServerLevel var18 = var0.overworld();
            ServerChunkCache var24 = var18.getChunkSource();

            while (enVol.size() < 24 && !aGenerer.isEmpty()) {
               ChunkPos var31 = aGenerer.poll();
               var24.addRegionTicket(TICKET, var31, 0, var31);
               tenus.add(var31);
               enVol.add(var31);
            }

            int var32 = zoneFaits;
            enVol.removeIf(var3x -> {
               LevelChunk var4x = var24.getChunkNow(var3x.x, var3x.z);
               if (var4x == null) {
                  return false;
               } else {
                  zoneFaits++;
                  if (routesAValider && zoneRayon == 0) {
                     ValidationRoutes.noterChunk(var18, var4x);
                     if (!ValidationRoutes.utile(var3x.toLong()) && !garderPourVolumes(var1, var3x.x, var3x.z)) {
                        var24.removeRegionTicket(TICKET, var3x, 0, var3x);
                        tenus.remove(var3x);
                     }
                  }

                  return true;
               }
            });
            if (routesAValider && zoneRayon == 0 && ++compteurReleves % 20 == 0) {
               for (long var37 : ValidationRoutes.releverPrets(var18)) {
                  ChunkPos var38 = new ChunkPos(var37);
                  if (!enVol.contains(var38) && !garderPourVolumes(var1, var38.x, var38.z) && tenus.remove(var38)) {
                     var24.removeRegionTicket(TICKET, var38, 0, var38);
                  }
               }
            }

            if (zoneFaits / 50 != var32 / 50) {
               CarteIle.LOG
                  .info(
                     "[atheria_ile] zone reelle : {} / {} chunks ({} s)", new Object[]{zoneFaits, zoneTotal, (System.currentTimeMillis() - zoneDebut) / 1000L}
                  );
            }

            if (zoneTotal > 0 && zoneFaits < zoneTotal) {
               if (System.currentTimeMillis() - zoneDebut > (!routesAValider && !volumesAValider ? 1800000L : 5400000L)) {
                  CarteIle.LOG.error("[atheria_ile] zone reelle abandonnee : {} / {} chunks en {} min", new Object[]{zoneFaits, zoneTotal, 30L});
                  ecrire(var1, "rapport-zone.txt", "ECHEC : generation trop lente, " + zoneFaits + " / " + zoneTotal + " chunks\n");
                  libererTickets(var24);
                  fin(var0);
               }
            } else {
               if (zoneTotal > 0) {
                  if (zoneRayon > 0) {
                     try {
                        Finition.traiter(var18, 0L);

                        for (int var36 = 0; var36 < ZONES.size(); var36++) {
                           vueDuDessus(var18, var1, ZONES.get(var36)[0], ZONES.get(var36)[1], ZONES.get(var36)[2], ZONES_NOMS.get(var36));
                        }
                     } catch (Throwable var14) {
                        CarteIle.LOG.error("[atheria_ile] ECHEC de la vue du dessus", var14);
                        ecrire(var1, "rapport-zone.txt", "ECHEC :\n" + pile(var14));
                     }
                  }

                  if (routesAValider) {
                     try {
                        ValidationRoutes.ecrire(var18, var1);
                     } catch (Throwable var13) {
                        CarteIle.LOG.error("[atheria_ile] ECHEC de la validation des routes", var13);
                        ecrire(var1, "rapport-routes.txt", "ECHEC :\n" + pile(var13));
                     }
                  }

                  if (volumesAValider) {
                     try {
                        ValidationVolumes.mesurer(var18, var1);
                     } catch (Throwable var12) {
                        CarteIle.LOG.error("[atheria_ile] ECHEC de la validation des volumes", var12);
                        ecrire(var1, "rapport-volumes.txt", "ECHEC :\n" + pile(var12));
                     }
                  }

                  try {
                     Sondes.volumes(var18, var1);
                  } catch (Throwable var11) {
                     CarteIle.LOG.error("[atheria_ile] ECHEC de la sonde des volumes", var11);
                     ecrire(var1, "rapport-sonde-volumes.txt", "ECHEC :\n" + pile(var11));
                  }

                  try {
                     Sondes.villes(var18, var1);
                  } catch (Throwable var10) {
                     CarteIle.LOG.error("[atheria_ile] ECHEC de la sonde des villes", var10);
                     ecrire(var1, "rapport-sonde-villes.txt", "ECHEC :\n" + pile(var10));
                  }

                  try {
                     StructuresRoute.ecrire(var1);
                  } catch (Throwable var9) {
                     CarteIle.LOG.error("[atheria_ile] ECHEC du rapport des structures refusees", var9);
                  }

                  libererTickets(var24);
               }

               fin(var0);
            }
         }
      }
   }

   private static boolean garderPourVolumes(CarteIle var0, int var1, int var2) {
      return volumesAValider && var0.volumes.chunkTouche(var1, var2) || Sondes.garder(var1, var2);
   }

   private static void libererTickets(ServerChunkCache var0) {
      for (ChunkPos var2 : tenus) {
         var0.removeRegionTicket(TICKET, var2, 0, var2);
      }

      tenus.clear();
      enVol.clear();
   }

   private static void fin(MinecraftServer var0) {
      renduFini = false;
      if (arretDemande) {
         CarteIle.LOG.info("[atheria_ile] tests termines, arret du serveur demande par la config");
         var0.halt(false);
      }
   }

   private static void vueDuDessus(ServerLevel var0, CarteIle var1, int var2, int var3, int var4, String var5) {
      int var6 = var2 >> 4;
      int var7 = var3 >> 4;
      int var8 = 0;
      int var9 = 0;
      int var10 = 0;
      int var11 = 0;
      int var12 = 0;
      int var13 = Integer.MIN_VALUE;
      int var14 = 0;
      TreeMap<Integer, Integer> var15 = new TreeMap<>();
      TreeMap<Integer, Integer> var16 = new TreeMap<>();
      StringBuilder var17 = new StringBuilder();
      int var18 = var6 - var4 << 4;
      int var19 = var7 - var4 << 4;
      int var20 = 2 * var4 + 1 << 4;
      BufferedImage var21 = new BufferedImage(var20, var20, 1);
      MutableBlockPos var22 = new MutableBlockPos();
      int var23 = var0.getSeaLevel();
      int var24 = 0;
      int var25 = 0;
      int var26 = Integer.MIN_VALUE;
      TreeMap<String, Integer> var27 = new TreeMap<>();
      TreeMap<String, int[]> var28 = new TreeMap<>();
      TreeMap<String, Integer> var29 = new TreeMap<>();

      for (int var30 = 0; var30 < var20; var30++) {
         for (int var31 = 0; var31 < var20; var31++) {
            int var32 = var18 + var31;
            int var33 = var19 + var30;
            int var34 = var0.getHeight(Types.WORLD_SURFACE, var32, var33) - 1;
            var22.set(var32, var34, var33);
            BlockState var35 = var0.getBlockState(var22);
            MapColor var36 = var35.getMapColor(var0, var22);
            int var37 = var36 == MapColor.NONE ? 0 : var36.col;
            double var38 = 0.8 + Math.max(-0.25, Math.min(0.2, (double)(var34 - var23) / 160.0));
            var21.setRGB(var31, var30, assombrir(var37, var38));
            if (var35.getFluidState().isEmpty()) {
               var24++;
            } else {
               var25++;
            }

            double var40 = var1.distanceRiviere(var32, var33);
            if (var40 <= 30.0) {
               boolean var42 = !var35.getFluidState().isEmpty();
               if (!(var40 <= 6.0)) {
                  if (var40 <= 18.0) {
                     if (var42) {
                        var10++;
                     }
                  } else {
                     var12++;
                     if (var42) {
                        var11++;
                     }
                  }
               } else if (!var42) {
                  if (++var9 <= 12) {
                     var17.append(String.format(" %d,%d:Y%d=%s", var32, var33, var34, var35.getBlock().getDescriptionId().replace("block.minecraft.", "")));
                  }
               } else {
                  var8++;
                  var15.merge(var34, 1, Integer::sum);
                  int var43 = var34;
                  MutableBlockPos var44 = new MutableBlockPos(var32, var34, var33);

                  while (var43 > var0.getMinBuildHeight() && !var0.getBlockState(var44.set(var32, var43, var33)).getFluidState().isEmpty()) {
                     var43--;
                  }

                  var16.merge(var34 - var43, 1, Integer::sum);
                  if (!var0.getBlockState(var44.set(var32, var34, var33)).getFluidState().isSource()) {
                     var14++;
                  }
               }
            }

            if (var35.getFluidState().isEmpty() && var1.classeA((double)var32, (double)var33) >= 3) {
               int[] var48 = var28.computeIfAbsent(var1.regions.get(var1.region(var32, var33)).nom, var0x -> new int[2]);
               var48[0]++;
               if (var35.is(Blocks.SNOW) || var35.is(Blocks.SNOW_BLOCK) || var35.is(Blocks.POWDER_SNOW) || var35.is(Blocks.ICE)) {
                  var48[1]++;
               }
            }

            var26 = Math.max(var26, var34);
            if ((var31 & 7) == 0 && (var30 & 7) == 0) {
               var27.merge(nom(var0.getBiome(var22)), 1, Integer::sum);

               for (int var49 = -40; var49 <= 40; var49 += 40) {
                  if (var49 < var34 - 8) {
                     var22.set(var32, var49, var33);
                     var29.merge("y=" + var49 + " " + nom(var0.getBiome(var22)), 1, Integer::sum);
                  }
               }

               var22.set(var32, var34, var33);
            }
         }
      }

      try {
         Path var46 = var1.dossier.resolve("rendus");
         Files.createDirectories(var46);
         ImageIO.write(var21, "png", var46.resolve("zone-" + var5 + ".png").toFile());
      } catch (IOException var45) {
         throw new RuntimeException(var45);
      }

      StringBuilder var47 = new StringBuilder();
      var47.append(
         String.format(
            "ZONE REELLE : %d chunks autour de x=%d z=%d (%d x %d blocs), %.0f s%n",
            zoneTotal,
            var2,
            var3,
            var20,
            var20,
            (double)(System.currentTimeMillis() - zoneDebut) / 1000.0
         )
      );
      var47.append(String.format("colonnes terre : %d, eau : %d, point le plus haut : %d%n", var24, var25, var26));
      if (var8 + var9 > 0) {
         var47.append(
            String.format(
               "RIVIERE DESSINEE : lit (d <= 6) %d colonnes, %d en eau (%.1f %%), %d seches%s%n",
               var8 + var9,
               var8,
               100.0 * (double)var8 / (double)(var8 + var9),
               var9,
               var17
            )
         );
         var47.append(
            String.format(
               "   eau courante en surface du lit (cascades) : %d colonnes ; berges (6..18) en eau : %d ; au-dela (18..30) en eau : %d / %d%n",
               var14,
               var10,
               var11,
               var12
            )
         );
         var47.append("   niveau de l'eau (Y de surface : colonnes) :");
         var15.forEach((var1x, var2x) -> var47.append(' ').append(var1x).append(':').append(var2x));
         var47.append(System.lineSeparator()).append("   profondeur d'eau sur le lit (blocs : colonnes) :");
         var16.forEach((var1x, var2x) -> var47.append(' ').append(var1x).append(':').append(var2x));
         var47.append(System.lineSeparator());
      }

      var47.append("biomes rencontres (1 colonne sur 64) :\n");
      var27.forEach((var1x, var2x) -> var47.append("   ").append(var1x).append(" x").append(var2x).append('\n'));
      var47.append("neige ou glace en surface par region (colonnes de terre) :\n");
      var28.forEach(
         (var1x, var2x) -> var47.append(
               String.format("   %s : %d / %d (%.1f %%)%n", var1x, var2x[1], var2x[0], 100.0 * (double)var2x[1] / (double)Math.max(1, var2x[0]))
            )
      );
      var47.append("biomes souterrains (1 colonne sur 64, y=-40, 0, 40) :\n");
      var29.forEach((var1x, var2x) -> var47.append("   ").append(var1x).append(" x").append(var2x).append('\n'));
      ecrire(var1, "rapport-zone-" + var5 + ".txt", var47.toString());
      CarteIle.LOG.info("[atheria_ile] vue du dessus ecrite ({} x {} blocs)", var20, var20);
   }

   private static void ecrire(CarteIle var0, String var1, String var2) {
      try {
         Path var3 = var0.dossier.resolve("rendus");
         Files.createDirectories(var3);
         Files.writeString(var3.resolve(var1), var2, StandardCharsets.UTF_8);
      } catch (IOException var4) {
         CarteIle.LOG.error("[atheria_ile] ecriture impossible : {}", var1, var4);
      }
   }

   private static String pile(Throwable var0) {
      StringWriter var1 = new StringWriter();
      var0.printStackTrace(new PrintWriter(var1));
      return var1.toString();
   }
}
