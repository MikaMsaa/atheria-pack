package fr.atheria.ile;

import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.io.BufferedReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import net.minecraft.world.level.ChunkPos;

public final class Exclusions {
   static final String GENERATEUR = "atheria_ile 0.7.3";
   static final String REGION_VILLES = "Friches";
   static final String ZONE_PORT = "Port de Longoni";
   static final int ZONES_MAX = 64;
   static final double DEBORD_MAX = 0.05;
   static String bilanZones = "";

   private Exclusions() {
   }

   static long cle(int var0, int var1) {
      return (long)var0 << 32 | (long)var1 & 4294967295L;
   }

   static double distanceSegmentChunk(double var0, double var2, double var4, double var6, int var8, int var9) {
      double var10 = (double)(var8 * 16) + 0.5;
      double var12 = (double)(var8 * 16) + 15.5;
      double var14 = (double)(var9 * 16) + 0.5;
      double var16 = (double)(var9 * 16) + 15.5;
      double var18 = Math.min(pointCarre(var0, var2, var10, var14, var12, var16), pointCarre(var4, var6, var10, var14, var12, var16));
      if (var18 == 0.0) {
         return 0.0;
      } else {
         var18 = Math.min(var18, pointSegment(var10, var14, var0, var2, var4, var6));
         var18 = Math.min(var18, pointSegment(var12, var14, var0, var2, var4, var6));
         var18 = Math.min(var18, pointSegment(var10, var16, var0, var2, var4, var6));
         return Math.min(var18, pointSegment(var12, var16, var0, var2, var4, var6));
      }
   }

   private static double pointCarre(double var0, double var2, double var4, double var6, double var8, double var10) {
      double var12 = Math.max(Math.max(var4 - var0, 0.0), var0 - var8);
      double var14 = Math.max(Math.max(var6 - var2, 0.0), var2 - var10);
      return Math.hypot(var12, var14);
   }

   private static double pointSegment(double var0, double var2, double var4, double var6, double var8, double var10) {
      double var12 = var8 - var4;
      double var14 = var10 - var6;
      double var16 = var12 * var12 + var14 * var14;
      double var18 = var16 == 0.0 ? 0.0 : Math.max(0.0, Math.min(1.0, ((var0 - var4) * var12 + (var2 - var6) * var14) / var16));
      return Math.hypot(var4 + var18 * var12 - var0, var6 + var18 * var14 - var2);
   }

   static long[] calculer(List<Route> var0, List<Lot> var1, int var2) {
      HashSet<Long> var3 = new HashSet<>();

      for (Route var5 : var0) {
         int var6 = var5.ax.length;

         for (int var7 = 0; var7 + 1 < var6 || var6 == 1 && var7 == 0; var7++) {
            double var8 = (double)var5.ax[var7];
            double var10 = (double)var5.az[var7];
            double var12 = (double)var5.ax[Math.min(var6 - 1, var7 + 1)];
            double var14 = (double)var5.az[Math.min(var6 - 1, var7 + 1)];
            int var16 = (int)Math.floor((Math.min(var8, var12) - (double)var2) / 16.0);
            int var17 = (int)Math.floor((Math.max(var8, var12) + (double)var2) / 16.0);
            int var18 = (int)Math.floor((Math.min(var10, var14) - (double)var2) / 16.0);
            int var19 = (int)Math.floor((Math.max(var10, var14) + (double)var2) / 16.0);

            for (int var20 = var18; var20 <= var19; var20++) {
               for (int var21 = var16; var21 <= var17; var21++) {
                  if (distanceSegmentChunk(var8, var10, var12, var14, var21, var20) < (double)var2) {
                     var3.add(cle(var21, var20));
                  }
               }
            }

            if (var6 == 1) {
               break;
            }
         }
      }

      for (Lot var24 : var1) {
         for (int var26 = var24.cz0(); var26 <= var24.cz1(); var26++) {
            for (int var28 = var24.cx0(); var28 <= var24.cx1(); var28++) {
               var3.add(cle(var28, var26));
            }
         }
      }

      long[] var23 = new long[var3.size()];
      int var25 = 0;

      for (long var29 : var3) {
         var23[var25++] = var29;
      }

      Arrays.sort(var23);
      return var23;
   }

   static List<int[]> zonesVilles(CarteIle var0, List<String> var1) {
      ArrayList var2 = new ArrayList();
      int var3 = var0.regionNommee("Friches");
      if (var3 < 0) {
         bilanZones = "region 'Friches' absente de regions.json : pas de zones_villes";
         return var2;
      } else {
         int var4 = Integer.MAX_VALUE;
         int var5 = -1;
         int var6 = Integer.MAX_VALUE;
         int var7 = -1;
         int var8 = 0;

         for (int var9 = 0; var9 < var0.h; var9++) {
            for (int var10 = 0; var10 < var0.w; var10++) {
               if ((var0.classe[var9 * var0.w + var10] & 255) == 3 + var3) {
                  var4 = Math.min(var4, var10);
                  var5 = Math.max(var5, var10);
                  var6 = Math.min(var6, var9);
                  var7 = Math.max(var7, var9);
                  var8++;
               }
            }
         }

         String var50 = "";
         if (var8 > 0) {
            int var51 = (int)Math.floor(var0.origineX + (double)(var4 * var0.bpp));
            int var11 = (int)Math.ceil(var0.origineX + (double)((var5 + 1) * var0.bpp));
            int var12 = (int)Math.floor(var0.origineZ + (double)(var6 * var0.bpp));
            int var13 = (int)Math.ceil(var0.origineZ + (double)((var7 + 1) * var0.bpp));
            ArrayList<int[]> var14 = null;
            double var15 = 0.0;
            double var17 = 0.0;
            int var19 = 0;

            for (int var23 : new int[]{1, 2, 4, 8, 16}) {
               int var24 = 16 * var23;
               int var25 = Math.floorDiv(var51, var24);
               int var26 = Math.floorDiv(var11 - 1, var24);
               int var27 = Math.floorDiv(var12, var24);
               int var28 = Math.floorDiv(var13 - 1, var24);
               int var29 = var26 - var25 + 1;
               int var30 = var28 - var27 + 1;
               boolean[] var31 = new boolean[var29 * var30];

               for (int var32 = 0; var32 < var30; var32++) {
                  for (int var33 = 0; var33 < var29; var33++) {
                     int var34 = (var25 + var33) * var24;
                     int var35 = (var27 + var32) * var24;
                     int var36 = (int)Math.floor(((double)var34 - var0.origineX) / (double)var0.bpp);
                     int var37 = (int)Math.floor(((double)(var34 + var24 - 1) - var0.origineX) / (double)var0.bpp);
                     int var38 = (int)Math.floor(((double)var35 - var0.origineZ) / (double)var0.bpp);
                     int var39 = (int)Math.floor(((double)(var35 + var24 - 1) - var0.origineZ) / (double)var0.bpp);
                     boolean var40 = false;
                     boolean var41 = false;

                     for (int var42 = var38; var42 <= var39 && !var41; var42++) {
                        for (int var43 = var36; var43 <= var37; var43++) {
                           if (var43 >= 0 && var42 >= 0 && var43 < var0.w && var42 < var0.h) {
                              int var44 = var0.classe[var42 * var0.w + var43] & 255;
                              if (var44 == 3 + var3) {
                                 var40 = true;
                              } else if (var44 >= 3 && var44 < 126) {
                                 var41 = true;
                                 break;
                              }
                           }
                        }
                     }

                     var31[var32 * var29 + var33] = var40 && !var41;
                  }
               }

               ArrayList<int[]> var58 = new ArrayList<>();
               HashMap var59 = new HashMap();

               for (int var60 = 0; var60 <= var30; var60++) {
                  HashMap var62 = new HashMap();
                  if (var60 < var30) {
                     int var63 = 0;

                     while (var63 < var29) {
                        if (!var31[var60 * var29 + var63]) {
                           var63++;
                        } else {
                           int var65 = var63;

                           while (var63 < var29 && var31[var60 * var29 + var63]) {
                              var63++;
                           }

                           long var66 = (long)var65 << 32 | (long)(var63 - 1);
                           int[] var69 = (int[])var59.remove(var66);
                           if (var69 != null) {
                              var69[3] = var60;
                              var62.put(var66, var69);
                           } else {
                              var62.put(var66, new int[]{var65, var63 - 1, var60, var60});
                           }
                        }
                     }
                  }

                  var58.addAll(var59.values());
                  var59 = var62;
               }

               long var61 = 0L;
               long var64 = 0L;
               boolean[] var67 = new boolean[var0.w * var0.h];
               ArrayList<int[]> var68 = new ArrayList<>();

               for (int[] var72 : var58) {
                  int var75 = (var25 + var72[0]) * var24;
                  int var77 = (var25 + var72[1] + 1) * var24;
                  int var80 = (var27 + var72[2]) * var24;
                  int var45 = (var27 + var72[3] + 1) * var24;
                  var68.add(new int[]{var75, var80, var77, var45});

                  for (int var46 = var80; var46 < var45; var46 += 4) {
                     for (int var47 = var75; var47 < var77; var47 += 4) {
                        int var48 = (int)Math.floor(((double)(var47 + 2) - var0.origineX) / (double)var0.bpp);
                        int var49 = (int)Math.floor(((double)(var46 + 2) - var0.origineZ) / (double)var0.bpp);
                        if (var48 >= 0 && var49 >= 0 && var48 < var0.w && var49 < var0.h) {
                           if ((var0.classe[var49 * var0.w + var48] & 255) == 3 + var3) {
                              var61++;
                              var67[var49 * var0.w + var48] = true;
                           } else {
                              var64++;
                           }
                        } else {
                           var64++;
                        }
                     }
                  }
               }

               int var71 = 0;

               for (boolean var81 : var67) {
                  if (var81) {
                     var71++;
                  }
               }

               double var74 = var61 + var64 == 0L ? 0.0 : (double)var64 / (double)(var61 + var64);
               double var79 = (double)var71 / (double)var8;
               var50 = var50
                  + String.format(
                     " [cellule %d chunks : %d rectangles, debord %.1f %%, %.1f %% des Friches couvertes]", var23, var68.size(), 100.0 * var74, 100.0 * var79
                  );
               if (var68.size() <= 64 && var74 <= 0.05) {
                  var14 = var68;
                  var15 = var74;
                  var17 = var79;
                  var19 = var23;
                  break;
               }
            }

            if (var14 != null) {
               var14.sort((var0x, var1x) -> var0x[1] != var1x[1] ? Integer.compare(var0x[1], var1x[1]) : Integer.compare(var0x[0], var1x[0]));

               for (int var56 = 0; var56 < var14.size(); var56++) {
                  var2.add((int[])var14.get(var56));
                  var1.add("Friches " + (var56 + 1));
               }

               var50 = String.format(
                     "Friches : %d rectangles (cellule %d chunks), debord %.1f %%, %.1f %% des Friches couvertes ;",
                     var14.size(),
                     var19,
                     100.0 * var15,
                     100.0 * var17
                  )
                  + var50;
            } else {
               var50 = "Friches : AUCUNE taille de cellule ne tient en 64 rectangles a 5 % de debord ;" + var50;
            }
         }

         String var52 = "";

         for (int var53 = 0; var0.zoneNom != null && var53 < var0.zoneNom.length; var53++) {
            if (var0.zoneNom[var53] != null && (var0.zoneNom[var53].startsWith("Port de Longoni") || var0.zoneVille[var53])) {
               double var16;
               double var18;
               double var54;
               double var55;
               if (var0.zoneRect[var53]) {
                  var54 = var0.zoneX1[var53];
                  var55 = var0.zoneZ1[var53];
                  var16 = var0.zoneX2[var53];
                  var18 = var0.zoneZ2[var53];
               } else {
                  var54 = var0.zoneX[var53] - var0.zoneRayon[var53];
                  var16 = var0.zoneX[var53] + var0.zoneRayon[var53];
                  var55 = var0.zoneZ[var53] - var0.zoneRayon[var53];
                  var18 = var0.zoneZ[var53] + var0.zoneRayon[var53];
               }

               int[] var57 = new int[]{
                  Math.floorDiv((int)Math.floor(var54), 16) * 16,
                  Math.floorDiv((int)Math.floor(var55), 16) * 16,
                  (Math.floorDiv((int)Math.ceil(var16) - 1, 16) + 1) * 16,
                  (Math.floorDiv((int)Math.ceil(var18) - 1, 16) + 1) * 16
               };
               var2.add(var57);
               var1.add(var0.zoneNom[var53]);
               var52 = var52 + String.format(" zone '%s' %d,%d -> %d,%d", var0.zoneNom[var53], var57[0], var57[1], var57[2], var57[3]);
            }
         }

         if (var52.isEmpty()) {
            var52 = " aucune zone de biome ajoutee";
         }

         bilanZones = var50 + var52;
         return var2;
      }
   }

   static String sha256(Path var0, Path var1) throws Exception {
      MessageDigest var2 = MessageDigest.getInstance("SHA-256");
      var2.update(Files.readAllBytes(var0));
      if (Files.isRegularFile(var1)) {
         var2.update(Files.readAllBytes(var1));
      }

      StringBuilder var3 = new StringBuilder();

      for (byte var7 : var2.digest()) {
         var3.append(String.format("%02x", var7));
      }

      return var3.toString();
   }

   static String sha256(Path var0) throws Exception {
      byte[] var1 = MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(var0));
      StringBuilder var2 = new StringBuilder();

      for (byte var6 : var1) {
         var2.append(String.format("%02x", var6));
      }

      return var2.toString();
   }

   static void ecrire(CarteIle var0) {
      try {
         Path var1 = var0.dossier.resolve("regions.json");
         Path var2 = var0.dossier.resolve("exclusions.json");
         String var3 = sha256(var1, var0.dossier.resolve("carte.png"));
         if (Files.isRegularFile(var2)) {
            try {
               label218: {
                  try (BufferedReader var4 = Files.newBufferedReader(var2, StandardCharsets.UTF_8)) {
                     JsonObject var5 = JsonParser.parseReader(var4).getAsJsonObject();
                     if (!var5.has("source_sha256")
                        || !var3.equals(var5.get("source_sha256").getAsString())
                        || !var5.has("generateur")
                        || !"atheria_ile 0.7.3".equals(var5.get("generateur").getAsString())
                        || !var5.has("zones_villes")
                        || !var5.has("chunks_volumes")) {
                        break label218;
                     }

                     CarteIle.LOG
                        .info(
                           "[atheria_ile] exclusions.json a jour ({} chunks exclus, {} zones de villes, {} chunks de volumes)",
                           new Object[]{var0.chunksExclus.length, var5.getAsJsonArray("zones_villes").size(), var5.getAsJsonArray("chunks_volumes").size()}
                        );
                  }

                  return;
               }
            } catch (Exception var21) {
               CarteIle.LOG.warn("[atheria_ile] exclusions.json illisible, reecrit : {}", var21.toString());
            }
         }

         JsonObject var23 = new JsonObject();
         var23.addProperty("version", 2);
         var23.addProperty("convention", "x2,z2 exclus");
         var23.addProperty("source_sha256", var3);
         var23.addProperty("generateur", "atheria_ile 0.7.3");
         var23.addProperty("route_marge_blocs", var0.margeRoute);
         var23.addProperty(
            "regle_structures",
            "une structure dont la boite passe a moins de route_marge_blocs de l'axe (chaussee + bas-cotes) ou entre dans un lot et sa marge est refusee ; les chunks_exclus servent de pre-filtre et au mod des villes"
         );
         JsonArray var24 = new JsonArray();

         for (Lot var7 : var0.lots) {
            JsonObject var8 = new JsonObject();
            var8.addProperty("nom", var7.nom);
            var8.addProperty("x1", var7.x1);
            var8.addProperty("z1", var7.z1);
            var8.addProperty("x2", var7.x2);
            var8.addProperty("z2", var7.z2);
            var8.addProperty("marge_blocs", var7.marge);
            var24.add(var8);
         }

         var23.add("lots", var24);
         JsonObject var25 = new JsonObject();
         var25.addProperty("marge_blocs", var0.volumes.marge);
         var25.addProperty("marge_dessous_blocs", var0.volumes.marge + 4);
         var25.addProperty("convention", "boites : x2,z2 exclus ; couloirs : blocs a moins de largeur_blocs/2 de la polyligne ; y_min et y_max inclus");
         JsonArray var26 = new JsonArray();

         for (JsonObject var9 : var0.volumes.sources) {
            var26.add(var9.deepCopy());
         }

         var25.add("elements", var26);
         JsonArray var28 = new JsonArray();

         for (String var12 : var0.volumes.poseAutorisee()) {
            var28.add(var12);
         }

         var25.add("pose_autorisee", var28);
         var25.addProperty(
            "pose_autorisee_aide",
            "pendant la generation, seules les structures, features et modeles (.nbt) de ces identifiants (namespace:* = tout le namespace), la finition des vitrines atheria_monde et le code appele via IleApi.poserDansVolume posent dans les volumes ; apres la generation (commandes, WorldEdit, construction a la main) rien n'est bloque"
         );
         var23.add("volumes_souterrains", var25);
         ArrayList<int[]> var30 = new ArrayList<>();

         for (long var13 : var0.chunksExclus) {
            var30.add(new int[]{(int)(var13 >> 32), (int)var13});
         }

         var30.sort((var0x, var1x) -> var0x[0] != var1x[0] ? Integer.compare(var0x[0], var1x[0]) : Integer.compare(var0x[1], var1x[1]));
         String var32 = new GsonBuilder().setPrettyPrinting().disableHtmlEscaping().create().toJson(var23);
         StringBuilder var34 = new StringBuilder(var32.substring(0, var32.lastIndexOf(125)).stripTrailing());
         var34.append(",\n  \"routes\": [");

         for (int var36 = 0; var36 < var0.routes.size(); var36++) {
            Route var38 = var0.routes.get(var36);
            int var14 = var38.ax.length;
            ArrayList var15 = new ArrayList();

            for (byte var16 = 0; var16 < var14; var16 += 4) {
               var15.add(new int[]{Math.round(var38.ax[var16]), Math.round(var38.az[var16])});
            }

            if ((var14 - 1) % 4 != 0) {
               var15.add(new int[]{Math.round(var38.ax[var14 - 1]), Math.round(var38.az[var14 - 1])});
            }

            var34.append(var36 == 0 ? "\n    [" : ",\n    [");

            for (int var47 = 0; var47 < var15.size(); var47++) {
               var34.append(var47 == 0 ? "" : ",")
                  .append(var47 % 10 == 0 ? "\n      " : " ")
                  .append('[')
                  .append(((int[])var15.get(var47))[0])
                  .append(", ")
                  .append(((int[])var15.get(var47))[1])
                  .append(']');
            }

            var34.append("\n    ]");
         }

         var34.append("\n  ]");
         ArrayList var37 = new ArrayList();
         List var39 = zonesVilles(var0, var37);
         var34.append(
            ",\n  \"zones_villes_aide\": \"rectangles ou atheria-monde laisse Lost Cities poser des villes : region des Friches de carte.png (aucune autre region, debord <= 5 %) et boite du port de Longoni\""
         );
         var34.append(",\n  \"zones_villes\": [");

         for (int var40 = 0; var40 < var39.size(); var40++) {
            int[] var43 = (int[])var39.get(var40);
            var34.append(var40 == 0 ? "\n    " : ",\n    ")
               .append(
                  String.format(
                     "{\"nom\": \"%s\", \"x1\": %d, \"z1\": %d, \"x2\": %d, \"z2\": %d}",
                     ((String)var37.get(var40)).replace("\"", "'"),
                     var43[0],
                     var43[1],
                     var43[2],
                     var43[3]
                  )
               );
         }

         var34.append("\n  ]");
         CarteIle.LOG.info("[atheria_ile] zones_villes : {}", bilanZones);
         var34.append(",\n  \"chunks_exclus\": [");

         for (int var41 = 0; var41 < var30.size(); var41++) {
            var34.append(var41 == 0 ? "\n    " : ",\n    ")
               .append('[')
               .append(((int[])var30.get(var41))[0])
               .append(", ")
               .append(((int[])var30.get(var41))[1])
               .append(']');
         }

         var34.append("\n  ]");
         ArrayList<int[]> var42 = new ArrayList<>();

         for (long var48 : ValidationVolumes.chunks(var0)) {
            var42.add(new int[]{ChunkPos.getX(var48), ChunkPos.getZ(var48)});
         }

         var42.sort((var0x, var1x) -> var0x[0] != var1x[0] ? Integer.compare(var0x[0], var1x[0]) : Integer.compare(var0x[1], var1x[1]));
         var34.append(",\n  \"chunks_volumes\": [");

         for (int var45 = 0; var45 < var42.size(); var45++) {
            var34.append(var45 == 0 ? "\n    " : ",\n    ")
               .append('[')
               .append(((int[])var42.get(var45))[0])
               .append(", ")
               .append(((int[])var42.get(var45))[1])
               .append(']');
         }

         var34.append(var42.isEmpty() ? "]\n}\n" : "\n  ]\n}\n");
         Path var46 = var0.dossier.resolve("exclusions.json.tmp");
         Files.writeString(var46, var34.toString(), StandardCharsets.UTF_8);

         try {
            Files.move(var46, var2, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
         } catch (AtomicMoveNotSupportedException var18) {
            Files.move(var46, var2, StandardCopyOption.REPLACE_EXISTING);
         }

         CarteIle.LOG
            .info(
               "[atheria_ile] exclusions.json ecrit : {} chunks exclus, {} lots, {} routes", new Object[]{var30.size(), var0.lots.size(), var0.routes.size()}
            );
      } catch (Exception var22) {
         CarteIle.LOG.error("[atheria_ile] ECHEC de l'ecriture de exclusions.json", var22);
      }
   }
}
