package fr.atheria.ile;

import net.minecraft.core.BlockPos;
import net.minecraft.core.QuartPos;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;

/**
 * 0.7.5 : tout ce que l'ile calculait au premier joueur apres un redemarrage
 * (titres d'entree, plateaux de raccord, relief 3001x3001, table des biomes,
 * puis le relief Lost Cities des chunks du spawn, que les mods Atheria demandent a l'arrivee)
 * est fait ici, au demarrage du serveur, avant que quiconque puisse se connecter.
 * Avant : environ 0,5 s bloquee dans le tick du premier joueur (gel de 2 s au total au 3/12).
 */
final class Prechauffe {
   private Prechauffe() {
   }

   static void lancer(MinecraftServer serveur) {
      if (CarteIle.active() == null) {
         return;
      }

      long t0 = System.nanoTime();
      long t1 = t0;
      long t2 = t0;
      long t3 = t0;
      long t4 = t0;

      try {
         ServerLevel monde = serveur.overworld();
         BlockPos spawn = monde.getSharedSpawnPos();
         Titres.prechauffer(spawn.getX(), spawn.getZ());
         t1 = System.nanoTime();
         IleChamp.prechauffer();
         t2 = System.nanoTime();
         monde.getChunkSource()
            .getGenerator()
            .getBiomeSource()
            .getNoiseBiome(
               QuartPos.fromBlock(spawn.getX()), QuartPos.fromBlock(spawn.getY()), QuartPos.fromBlock(spawn.getZ()), monde.getChunkSource().randomState().sampler()
            );
         t3 = System.nanoTime();
         // Lost Cities : infos des chunks autour du spawn (calcule leur relief, donc le bruit de l'ile, a froid)
         LienLostCities lien = LienLostCities.pour(monde);
         if (lien != null) {
            int cx = spawn.getX() >> 4;
            int cz = spawn.getZ() >> 4;
            for (int dx = -1; dx <= 1; dx++) {
               for (int dz = -1; dz <= 1; dz++) {
                  lien.rue(cx + dx, cz + dz);
               }
            }
         }
         t4 = System.nanoTime();
      } catch (Throwable e) {
         CarteIle.LOG.warn("[atheria_ile] prechauffage incomplet (sera fait au premier joueur) : {}", e.toString());
      }

      CarteIle.LOG
         .info(
            "[atheria_ile] prechauffage au demarrage : titres {} ms, plateaux + relief {} ms, biomes {} ms, Lost Cities du spawn {} ms",
            new Object[]{(t1 - t0) / 1000000L, (t2 - t1) / 1000000L, (t3 - t2) / 1000000L, (t4 - t3) / 1000000L}
         );
   }
}
