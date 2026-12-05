package fr.atheria.ile;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.border.WorldBorder;

final class Jeu {
   private Jeu() {
   }

   static void bordure(MinecraftServer var0) {
      CarteIle var1 = CarteIle.active();
      if (var1 != null) {
         double var2 = var1.config.has("bordure_monde_blocs") && !var1.config.get("bordure_monde_blocs").isJsonNull()
            ? var1.config.get("bordure_monde_blocs").getAsDouble()
            : 0.0;
         if (!(var2 <= 0.0)) {
            WorldBorder var4 = var0.overworld().getWorldBorder();
            if (var4.getSize() < 5.9E7) {
               CarteIle.LOG.info("[atheria_ile] bord du monde deja regle ({} blocs) : garde tel quel", (long)var4.getSize());
            } else {
               var4.setCenter(0.0, 0.0);
               var4.setSize(var2);
               CarteIle.LOG.info("[atheria_ile] bord du monde pose : {} blocs centre sur 0,0 (la carte fait {} blocs)", (long)var2, var1.w * var1.bpp);
            }
         }
      }
   }

   static int reperes(ServerPlayer var0) {
      CarteIle var1 = CarteIle.active();
      if (var1 == null) {
         var0.sendSystemMessage(Component.literal("Pas d'ile dans ce monde.").withStyle(ChatFormatting.RED));
         return 0;
      } else {
         int[][] var2 = var1.centresRegions();
         int var3 = 0;
         var0.sendSystemMessage(Component.literal("Reperes de l'ile (Xaero's Minimap : cliquez pour ajouter)").withStyle(ChatFormatting.GOLD));

         for (int var4 = 0; var4 < var2.length; var4++) {
            if (var2[var4] != null) {
               CarteIle.Region var5 = var1.regions.get(var4);
               var0.sendSystemMessage(Component.literal(ligne(var5.titre, var2[var4][0], var2[var4][1], couleurXaero(var5.couleur))));
               var3++;
            }
         }

         if (var1.config.has("reperes") && var1.config.get("reperes").isJsonArray()) {
            for (JsonElement var8 : (JsonArray)var1.config.get("reperes")) {
               JsonObject var6 = var8.getAsJsonObject();
               if (var6.has("nom") && var6.has("x") && var6.has("z")) {
                  var0.sendSystemMessage(
                     Component.literal(
                        ligne(
                           var6.get("nom").getAsString(),
                           var6.get("x").getAsInt(),
                           var6.get("z").getAsInt(),
                           var6.has("couleur") ? var6.get("couleur").getAsInt() : 14
                        )
                     )
                  );
                  var3++;
               }
            }
         }

         return var3;
      }
   }

   private static String ligne(String var0, int var1, int var2, int var3) {
      String var4 = var0.replace(':', ' ').trim();
      StringBuilder var5 = new StringBuilder();

      for (String var9 : var4.split("[ '\\-]+")) {
         if (!var9.isEmpty() && Character.isLetter(var9.charAt(0)) && var5.length() < 2 && var9.length() > 2) {
            var5.append(Character.toUpperCase(var9.charAt(0)));
         }
      }

      if (var5.length() == 0) {
         var5.append('?');
      }

      return "xaero-waypoint:" + var4 + ":" + var5 + ":" + var1 + ":~:" + var2 + ":" + var3 + ":false:0:Internal-overworld-waypoints";
   }

   private static int couleurXaero(int var0) {
      int[] var1 = new int[]{
         0, 170, 43520, 43690, 11141120, 11141290, 16755200, 11184810, 5592405, 5592575, 5635925, 5636095, 16733525, 16733695, 16777045, 16777215
      };
      int var2 = 14;
      int var3 = Integer.MAX_VALUE;

      for (int var4 = 1; var4 < var1.length; var4++) {
         int var5 = (var0 >> 16 & 0xFF) - (var1[var4] >> 16 & 0xFF);
         int var6 = (var0 >> 8 & 0xFF) - (var1[var4] >> 8 & 0xFF);
         int var7 = (var0 & 0xFF) - (var1[var4] & 0xFF);
         int var8 = var5 * var5 + var6 * var6 + var7 * var7;
         if (var8 < var3) {
            var3 = var8;
            var2 = var4;
         }
      }

      return var2;
   }

   static void avertirSiCarteManquante(MinecraftServer var0) {
      if (CarteIle.tentee() && CarteIle.active() == null) {
         CarteIle.LOG.error("[atheria_ile] ==================================================================");
         CarteIle.LOG.error("[atheria_ile] ATTENTION : le datapack de l'ile est dans ce monde mais la carte n'a pas pu etre chargee.");
         CarteIle.LOG.error("[atheria_ile] Les nouveaux chunks sont generes SANS l'ile (terrain normal). Voir le message plus haut.");
         CarteIle.LOG.error("[atheria_ile] ==================================================================");
      }
   }

   static void avertirOperateur(ServerPlayer var0) {
      if (CarteIle.tentee() && CarteIle.active() == null && var0.hasPermissions(2)) {
         var0.sendSystemMessage(
            Component.literal("[Atheria ile] Carte de l'ile introuvable ou illisible : les nouveaux chunks sont generes sans l'ile. Voir les logs du serveur.")
               .withStyle(ChatFormatting.RED)
         );
      }
   }
}
