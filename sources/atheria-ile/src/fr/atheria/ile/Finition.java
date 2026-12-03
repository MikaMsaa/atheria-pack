package fr.atheria.ile;

import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.atomic.AtomicInteger;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.Level;

final class Finition {
   static final int CAPACITE = 8192;
   static final long BUDGET_NS = 3000000L;
   private static final ConcurrentLinkedQueue<Long> FILE = new ConcurrentLinkedQueue<>();
   private static final AtomicInteger TAILLE = new AtomicInteger();
   static final AtomicInteger FINIS = new AtomicInteger();
   static final AtomicInteger PERDUS = new AtomicInteger();
   static final AtomicInteger DEBORDES = new AtomicInteger();

   private Finition() {
   }

   static void nouveau(Level var0, ChunkPos var1) {
      if (var0 instanceof ServerLevel && var0.dimension() == Level.OVERWORLD) {
         CarteIle var2 = CarteIle.active();
         if (var2 != null && !var2.routes.isEmpty()) {
            int var3 = var1.getMinBlockX();
            int var4 = var1.getMinBlockZ();
            boolean var5 = false;

            for (Route var7 : var2.routes) {
               if (var7.pres(var3 + 8, var4 + 8)
                  || var7.pres(var3, var4)
                  || var7.pres(var3 + 15, var4 + 15)
                  || var7.pres(var3, var4 + 15)
                  || var7.pres(var3 + 15, var4)) {
                  var5 = true;
                  break;
               }
            }

            if (var5) {
               if (TAILLE.incrementAndGet() > 8192) {
                  TAILLE.decrementAndGet();
                  DEBORDES.incrementAndGet();
               } else {
                  FILE.add(var1.toLong());
               }
            }
         }
      }
   }

   static void traiter(ServerLevel var0, long var1) {
      CarteIle var3 = CarteIle.active();
      if (var3 != null && !FILE.isEmpty()) {
         long var4 = System.nanoTime() + var1;

         Long var6;
         while ((var6 = FILE.poll()) != null) {
            TAILLE.decrementAndGet();
            int var7 = ChunkPos.getX(var6);
            int var8 = ChunkPos.getZ(var6);
            if (var0.getChunkSource().getChunkNow(var7, var8) == null) {
               PERDUS.incrementAndGet();
            } else {
               try {
                  RouteFeature.finir(var0, var3, var7, var8);
                  FINIS.incrementAndGet();
               } catch (Throwable var10) {
                  CarteIle.LOG.warn("[atheria_ile] finition du chunk {},{} : {}", new Object[]{var7, var8, var10.toString()});
               }

               if (var1 > 0L && System.nanoTime() > var4) {
                  break;
               }
            }
         }
      }
   }

   static String bilan() {
      return String.format(
         "finition des routes : %d chunks finis, %d decharges avant leur tour, %d hors capacite, %d en attente",
         FINIS.get(),
         PERDUS.get(),
         DEBORDES.get(),
         TAILLE.get()
      );
   }
}
