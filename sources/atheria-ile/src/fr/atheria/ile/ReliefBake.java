package fr.atheria.ile;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import java.io.BufferedOutputStream;
import java.io.DataOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.levelgen.NoiseRouter;
import net.minecraft.world.level.levelgen.RandomState;
import net.minecraft.world.level.levelgen.DensityFunction.SinglePointContext;
import net.minecraft.world.level.levelgen.Heightmap.Types;

final class ReliefBake {
   static volatile boolean arret;
   private static boolean villesSondees = false;

   private ReliefBake() {
   }

   static void demarrage(MinecraftServer var0, CarteIle var1) {
      if (var1.config.has("relief_bake") && var1.config.get("relief_bake").isJsonObject()) {
         JsonObject var2 = var1.config.getAsJsonObject("relief_bake");
         int var3 = var2.has("pas") ? Math.max(2, var2.get("pas").getAsInt()) : 8;
         int var4 = var2.has("threads") ? Math.max(1, Math.min(8, var2.get("threads").getAsInt())) : 2;
         double var5 = var2.has("mer_blocs") ? var2.get("mer_blocs").getAsDouble() : 160.0;
         Path var7 = var1.dossier.resolve(var2.has("sortie") ? var2.get("sortie").getAsString() : "relief_base.bin");
         ServerLevel var8 = var0.overworld();
         if (var1.config.has("sonde_villes")) {
            try {
               Sondes.villes(var8, var1);
            } catch (Throwable var23) {
               CarteIle.LOG.error("[RELIEF_BAKE] sonde des villes en echec", var23);
            }
         }

         ChunkGenerator var9 = var8.getChunkSource().getGenerator();
         RandomState var10 = var8.getChunkSource().randomState();
         int var11 = (int)Math.floor(var1.origineX);
         int var12 = (int)Math.floor(var1.origineZ);
         int var13 = (int)Math.ceil((double)(var1.w * var1.bpp) / (double)var3) + 1;
         int var14 = (int)Math.ceil((double)(var1.h * var1.bpp) / (double)var3) + 1;
         short[] var15 = new short[var13 * var14];
         ArrayList<int[]> var16 = new ArrayList<>();
         if (var2.has("zones")) {
            for (JsonElement var18 : var2.getAsJsonArray("zones")) {
               JsonArray var19 = var18.getAsJsonArray();
               var16.add(new int[]{var19.get(0).getAsInt(), var19.get(1).getAsInt(), var19.get(2).getAsInt(), var19.get(3).getAsInt()});
            }
         }

         AtomicInteger var24 = new AtomicInteger();
         AtomicInteger var25 = new AtomicInteger();
         arret = false;
         long var26 = System.nanoTime();
         CarteIle.LOG.info("[RELIEF_BAKE] debut : {}x{} points, pas {}, {} threads -> {}", new Object[]{var13, var14, var3, var4, var7});
         Thread[] var21 = new Thread[var4];

         for (int var22 = 0; var22 < var4; var22++) {
            var21[var22] = new Thread(() -> {
               int var18x;
               while (!arret && var0.isRunning() && (var18x = var24.getAndIncrement()) < var14) {
                  int var19x = var12 + var18x * var3;

                  for (int var20 = 0; var20 < var13; var20++) {
                     int var21x = var11 + var20 * var3;
                     if (!var16.isEmpty()) {
                        boolean var22x = false;

                        for (int[] var24x : var16) {
                           if (var21x >= var24x[0] && var21x <= var24x[2] && var19x >= var24x[1] && var19x <= var24x[3]) {
                              var22x = true;
                              break;
                           }
                        }

                        if (!var22x) {
                           var15[var18x * var13 + var20] = -32767;
                           continue;
                        }
                     }

                     if (var1.distanceBlocs((double)var21x, (double)var19x) < -var5) {
                        var15[var18x * var13 + var20] = -32768;
                     } else {
                        var15[var18x * var13 + var20] = (short)var9.getBaseHeight(var21x, var19x, Types.OCEAN_FLOOR_WG, var8, var10);
                     }
                  }

                  int var25x = var25.incrementAndGet();
                  if (var25x % Math.max(1, var14 / 20) == 0) {
                     CarteIle.LOG.info("[RELIEF_BAKE] {} % ({} s)", 100 * var25x / var14, (System.nanoTime() - var26) / 1000000000L);
                  }
               }
            }, "atheria-relief-bake-" + var22);
            var21[var22].setPriority(1);
            var21[var22].setDaemon(true);
         }

         Thread var27 = new Thread(
            () -> {
               try {
                  for (Thread var14x : var21) {
                     var14x.start();
                  }

                  for (Thread var26x : var21) {
                     var26x.join();
                  }

                  if (var25.get() < var14) {
                     CarteIle.LOG.warn("[RELIEF_BAKE] interrompu ({} lignes sur {})", var25.get(), var14);
                     return;
                  }

                  Path var21x = var7.resolveSibling(var7.getFileName() + ".tmp");

                  try (DataOutputStream var23x = new DataOutputStream(new BufferedOutputStream(Files.newOutputStream(var21x), 65536))) {
                     var23x.writeInt(1096045122);
                     var23x.writeInt(var11);
                     var23x.writeInt(var12);
                     var23x.writeInt(var3);
                     var23x.writeInt(var13);
                     var23x.writeInt(var14);

                     for (short var16x : var15) {
                        var23x.writeShort(var16x);
                     }
                  }

                  Files.move(var21x, var7, StandardCopyOption.REPLACE_EXISTING);
                  CarteIle.LOG
                     .info(
                        "[RELIEF_BAKE] fin : {} points en {} s -> {}", new Object[]{(long)var13 * (long)var14, (System.nanoTime() - var26) / 1000000000L, var7}
                     );
               } catch (Exception var19x) {
                  CarteIle.LOG.error("[RELIEF_BAKE] echec : {}", var19x.toString());
               }
            },
            "atheria-relief-bake"
         );
         var27.setDaemon(true);
         var27.start();
      }
   }

   static String sonde(MinecraftServer var0, int var1, int var2) {
      CarteIle var3 = CarteIle.active();
      if (var3 == null) {
         return "pas d'ile";
      } else {
         ServerLevel var4 = var0.overworld();
         RandomState var5 = var4.getChunkSource().randomState();
         NoiseRouter var6 = var5.router();
         if (!villesSondees && var3.config.has("sonde_villes")) {
            villesSondees = true;

            try {
               Sondes.villes(var4, var3);
            } catch (Throwable var13) {
               CarteIle.LOG.error("[SONDE_RELIEF] sonde des villes en echec", var13);
            }
         }

         StringBuilder var7 = new StringBuilder("[SONDE_RELIEF] " + var1 + "," + var2);
         var7.append(" delta=").append(String.format("%.2f", var3.deltaRelief(var1, var2))).append(" aDelta=").append(var3.aDelta());
         var7.append(" fN=")
            .append(String.format("%.3f", var3.forceNaturel((double)var1, (double)var2)))
            .append(" fD=")
            .append(String.format("%.3f", var3.forceDelta((double)var1, (double)var2)));

         for (int var11 : new int[]{64, 96, 128}) {
            SinglePointContext var12 = new SinglePointContext(var1, var11, var2);
            var7.append(String.format(" depth(y%d)=%.4f final(y%d)=%.4f", var11, var6.depth().compute(var12), var11, var6.finalDensity().compute(var12)));
         }

         var7.append(" decalage=").append(IleChamp.decalage(var3, var1, var2));
         var7.append(" hauteur=").append(var4.getChunkSource().getGenerator().getBaseHeight(var1, var2, Types.OCEAN_FLOOR_WG, var4, var5));
         CarteIle.LOG.info(var7.toString());
         return var7.toString();
      }
   }
}
