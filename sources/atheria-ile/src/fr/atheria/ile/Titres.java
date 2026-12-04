package fr.atheria.ile;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.text.Normalizer.Form;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.Map.Entry;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.network.protocol.game.ClientboundSetSubtitleTextPacket;
import net.minecraft.network.protocol.game.ClientboundSetTitleTextPacket;
import net.minecraft.network.protocol.game.ClientboundSetTitlesAnimationPacket;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.Level;
import net.neoforged.neoforge.network.PacketDistributor;

final class Titres {
   private static final Map<String, String> VILLES_DEFAUT = Map.of("Mamoudzou", "Mamoudzou", "Majicavo", "Majicavo", "Port de Longoni", "Longoni");
   private static final Map<String, String> ACCENTS = new HashMap<>();
   private static final Set<String> EXCLUS_DEFAUT;
   private static final Map<String, String[]> RENOMMAGES;
   private static final Map<String, Integer> STYLES;
   private static final Set<String> ORNEMENTS;
   private static final String[] INTERDITS;
   private static final Map<UUID, Titres.Etat> ETATS;
   private static CarteIle carteConf;
   private static boolean actifs;
   private static int intervalle;
   private static long stabilite;
   private static long oubli;
   private static long delaiMin;
   private static long combat;
   private static double vitesseMax;
   private static Titres.Entree[] entrees;
   private static int nRegions;
   private static int debutVilles;
   private static int debutLieux;
   private static ReseauIle.TitreLieu[] paquets;
   private static Component[] vTitres;
   private static Component[] vSous;

   private Titres() {
   }

   /**
    * 0.7.6 : répare un texte UTF-8 relu une fois en Windows-1252 (« Savane sÃ¨che » -> « Savane sèche »).
    * regions.json garde 13 noms abîmés ainsi depuis le 15/11 ; on ne touche pas au fichier (son empreinte et les noms
    * servent à la génération), on répare seulement ce qui est affiché. Un texte déjà propre ressort tel quel.
    */
   static String reparer(String s) {
      if (s == null || s.indexOf('\u00C3') < 0 && s.indexOf('\u00C2') < 0 && s.indexOf('\u00C5') < 0) {
         return s;
      }

      StringBuilder b = new StringBuilder(s.length());
      int i = 0;

      while (i < s.length()) {
         char c = s.charAt(i);
         if (c >= '\u00C2' && c <= '\u00C5' && i + 1 < s.length()) {
            int o = octet1252(s.charAt(i + 1));
            if (o >= 0x80 && o <= 0xBF) {
               b.append(new String(new byte[]{(byte)c, (byte)o}, StandardCharsets.UTF_8));
               i += 2;
               continue;
            }
         }

         b.append(c);
         i++;
      }

      return b.toString();
   }

   private static int octet1252(char c) {
      if (c < 0x100) {
         return c;
      } else {
         byte[] o = String.valueOf(c).getBytes(Charset.forName("windows-1252"));
         return o.length == 1 && o[0] != '?' ? o[0] & 0xFF : -1;
      }
   }

   static String accents(String var0) {
      StringBuilder var1 = new StringBuilder(var0.length() + 4);
      int var2 = 0;

      while (var2 < var0.length()) {
         int var3 = var2;

         while (var3 < var0.length() && Character.isLetter(var0.charAt(var3))) {
            var3++;
         }

         if (var3 > var2) {
            String var4 = var0.substring(var2, var3);
            var1.append(ACCENTS.getOrDefault(var4, var4));
            var2 = var3;
         } else {
            var1.append(var0.charAt(var2));
            var2++;
         }
      }

      return var1.toString();
   }

   private static boolean interdit(String var0) {
      String var1 = Normalizer.normalize(var0, Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);

      for (String var5 : var1.split("[^a-z]+")) {
         for (String var9 : INTERDITS) {
            if (var5.equals(var9)) {
               return true;
            }
         }
      }

      return false;
   }

   static String[] decouper(String var0) {
      String var1 = var0.trim();
      String var2 = "";
      int var3 = var1.indexOf(40);
      int var4 = var1.indexOf(44);
      if (var3 > 0 && (var4 < 0 || var3 < var4)) {
         int var5 = var1.indexOf(41, var3);
         var2 = var1.substring(var3 + 1, var5 > var3 ? var5 : var1.length()).trim();
         var1 = var1.substring(0, var3).trim();
      } else if (var4 > 0) {
         var2 = var1.substring(var4 + 1).trim();
         var1 = var1.substring(0, var4).trim();
      }

      if (!var2.isEmpty()) {
         var2 = Character.toUpperCase(var2.charAt(0)) + var2.substring(1);
      }

      return new String[]{accents(var1), accents(var2)};
   }

   private static void lireConfig(CarteIle var0) {
      carteConf = var0;
      JsonObject var1 = var0.config.has("titres_regions") && var0.config.get("titres_regions").isJsonObject()
         ? var0.config.getAsJsonObject("titres_regions")
         : new JsonObject();
      actifs = !var1.has("actif") || var1.get("actif").getAsBoolean();
      intervalle = 5;
      stabilite = 20L * (long)Math.max(1, entier(var1, "stabilite_secondes", 5));
      oubli = 20L * (long)Math.max(0, entier(var1, "oubli_secondes", 300));
      delaiMin = 20L * (long)Math.max(0, entier(var1, "delai_min_secondes", 8));
      combat = 20L * (long)Math.max(0, entier(var1, "combat_secondes", 5));
      vitesseMax = var1.has("vitesse_max_blocs_s") ? var1.get("vitesse_max_blocs_s").getAsDouble() : 14.0;
      int var2 = Math.max(0, entier(var1, "marge_lieux_blocs", 24));
      HashSet var3 = new HashSet<>(EXCLUS_DEFAUT);
      if (var1.has("exclus") && var1.get("exclus").isJsonArray()) {
         for (JsonElement var5 : var1.getAsJsonArray("exclus")) {
            var3.add(var5.getAsString());
         }
      }

      LinkedHashMap var14 = new LinkedHashMap<>(VILLES_DEFAUT);
      if (var1.has("villes") && var1.get("villes").isJsonObject()) {
         for (Entry var6 : var1.getAsJsonObject("villes").entrySet()) {
            var14.put((String)var6.getKey(), ((JsonElement)var6.getValue()).getAsString());
         }
      }

      ArrayList<Titres.Entree> var16 = new ArrayList<>();
      nRegions = var0.regions.size();

      for (int var17 = 0; var17 < nRegions; var17++) {
         CarteIle.Region var7 = var0.regions.get(var17);
         var16.add(new Titres.Entree(0, accents(var7.titre), var7.sousTitre == null ? "" : var7.sousTitre));
      }

      debutVilles = var16.size();
      HashMap var18 = new HashMap();
      int var19 = var0.zoneNom == null ? 0 : var0.zoneNom.length;

      for (int var8 = 0; var8 < var19; var8++) {
         String var9 = (String)var14.get(var0.zoneNom[var8]);
         if (var9 != null) {
            Titres.Entree var10 = (Titres.Entree)var18.get(var9);
            if (var10 == null) {
               var10 = new Titres.Entree(1, accents(var9), "");
               var18.put(var9, var10);
               var16.add(var10);
            }

            ajouterZone(var0, var8, var10, 0);
         }
      }

      debutLieux = var16.size();

      for (Lot var23 : var0.lots) {
         String[] var27 = decouper(var23.nom);
         if (var27[0].length() >= 3 && !interdit(var27[0] + " " + var27[1]) && !var3.contains(var27[0]) && !var3.contains(var23.nom)) {
            Titres.Entree var11 = (Titres.Entree)var18.get(var27[0]);
            if (var11 == null || var11.genre != 1) {
               Titres.Entree var12 = (Titres.Entree)var18.get(var27[0]);
               if (var12 == null) {
                  var12 = new Titres.Entree(2, var27[0], var27[1]);
                  var18.put(var27[0], var12);
                  var16.add(var12);
               }

               var12.rects.add(new int[]{var23.x1 - var2, var23.z1 - var2, var23.x2 + var2, var23.z2 + var2});
            }
         }
      }

      for (int var21 = 0; var21 < var19; var21++) {
         if (!var14.containsKey(var0.zoneNom[var21]) && !interdit(var0.zoneNom[var21])) {
            String[] var24 = decouper(var0.zoneNom[var21]);
            if (!var3.contains(var24[0]) && !var3.contains(var0.zoneNom[var21])) {
               Titres.Entree var28 = (Titres.Entree)var18.get(var24[0]);
               if (var28 == null) {
                  var28 = new Titres.Entree(2, var24[0], var24[1]);
                  var18.put(var24[0], var28);
                  var16.add(var28);
               }

               ajouterZone(var0, var21, var28, 0);
            }
         }
      }

      JsonObject var22 = var1.has("personnalises") && var1.get("personnalises").isJsonObject() ? var1.getAsJsonObject("personnalises") : new JsonObject();

      for (Titres.Entree var29 : var16) {
         String var31 = var29.titre;
         String[] var32 = var29.genre == 2 ? RENOMMAGES.get(var31) : null;
         if (var32 != null) {
            var29.titre = var32[0];
            var29.sousTitre = var32[1];
         }

         JsonObject var13 = null;
         if (var22.has(var31) && var22.get(var31).isJsonObject()) {
            var13 = var22.getAsJsonObject(var31);
         } else if (var22.has(var29.titre) && var22.get(var29.titre).isJsonObject()) {
            var13 = var22.getAsJsonObject(var29.titre);
         } else if (var22.has(reparer(var31)) && var22.get(reparer(var31)).isJsonObject()) {
            // 0.7.6 : une cle ecrite proprement (« Savane sèche ») trouve aussi un nom de region abime (« Savane sÃ¨che »)
            var13 = var22.getAsJsonObject(reparer(var31));
         }

         if (var13 != null) {
            personnaliser(var29, var13);
         }
      }

      entrees = var16.toArray(new Titres.Entree[0]);
      paquets = new ReseauIle.TitreLieu[entrees.length];
      vTitres = new Component[entrees.length];
      vSous = new Component[entrees.length];

      int abimes = 0;
      for (Titres.Entree var33 : entrees) {
         String t = reparer(var33.titre);
         String st = reparer(var33.sousTitre);
         if (!t.equals(var33.titre) || !st.equals(var33.sousTitre)) {
            abimes++;
            var33.titre = t;
            var33.sousTitre = st;
         }
      }
      if (abimes > 0) {
         CarteIle.LOG.warn("[atheria_ile] titres d'entree : {} titre(s) avec des accents mal encodes dans regions.json (ex. « sÃ¨che »), repares a l'affichage", abimes);
      }

      for (int var26 = 0; var26 < entrees.length; var26++) {
         Titres.Entree var30 = entrees[var26];
         paquets[var26] = new ReseauIle.TitreLieu(
            var30.titre, var30.sousTitre, var30.genre, var30.style, var30.couleurTitre, var30.couleurTraits, var30.ornement
         );
         vTitres[var26] = Component.literal(entrees[var26].titre).withStyle(ChatFormatting.GOLD);
         vSous[var26] = entrees[var26].sousTitre.isEmpty() ? Component.empty() : Component.literal(entrees[var26].sousTitre).withStyle(ChatFormatting.GRAY);
      }

      ETATS.clear();
      CarteIle.LOG
         .info("[atheria_ile] titres d'entree : {} regions, {} villes, {} lieux", new Object[]{nRegions, debutLieux - debutVilles, entrees.length - debutLieux});
   }

   private static void personnaliser(Titres.Entree var0, JsonObject var1) {
      if (var1.has("titre") && !var1.get("titre").isJsonNull()) {
         String var2 = var1.get("titre").getAsString().trim();
         if (!var2.isEmpty() && !interdit(var2)) {
            var0.titre = var2;
         } else {
            CarteIle.LOG.warn("[atheria_ile] titre '{}' : titre personnalise vide ou interdit, ignore", var0.titre);
         }
      }

      if (var1.has("sous_titre") && !var1.get("sous_titre").isJsonNull()) {
         String var3 = var1.get("sous_titre").getAsString().trim();
         if (interdit(var3)) {
            CarteIle.LOG.warn("[atheria_ile] titre '{}' : sous-titre interdit, ignore", var0.titre);
         } else {
            var0.sousTitre = var3;
         }
      }

      if (var1.has("style") && !var1.get("style").isJsonNull()) {
         Integer var4 = STYLES.get(var1.get("style").getAsString().trim());
         if (var4 == null) {
            CarteIle.LOG
               .warn("[atheria_ile] titre '{}' : style '{}' inconnu (centre_traits, bas_gauche, centre_souligne)", var0.titre, var1.get("style").getAsString());
         } else {
            var0.style = var4;
         }
      }

      var0.couleurTitre = couleur(var1, "couleur_titre", var0.couleurTitre, var0.titre);
      var0.couleurTraits = couleur(var1, "couleur_traits", var0.couleurTraits, var0.titre);
      if (var1.has("ornement") && !var1.get("ornement").isJsonNull()) {
         String var5 = var1.get("ornement").getAsString().trim();
         if (var5.isEmpty() || var5.equals("aucun")) {
            var0.ornement = "";
         } else if (ORNEMENTS.contains(var5)) {
            var0.ornement = var5;
         } else {
            CarteIle.LOG.warn("[atheria_ile] titre '{}' : ornement '{}' inconnu (✦ ◆ ⚓ ✕ ou aucun)", var0.titre, var5);
         }
      }

      if (var1.has("masque") && !var1.get("masque").isJsonNull()) {
         var0.masque = var1.get("masque").getAsBoolean();
      }
   }

   private static int couleur(JsonObject var0, String var1, int var2, String var3) {
      if (var0.has(var1) && !var0.get(var1).isJsonNull()) {
         String var4 = var0.get(var1).getAsString().trim();
         if (var4.startsWith("#")) {
            var4 = var4.substring(1);
         }

         if (var4.length() == 6) {
            try {
               return Integer.parseInt(var4, 16);
            } catch (NumberFormatException var6) {
            }
         }

         CarteIle.LOG.warn("[atheria_ile] titre '{}' : {} '{}' invalide (format #RRGGBB)", new Object[]{var3, var1, var0.get(var1).getAsString()});
         return var2;
      } else {
         return var2;
      }
   }

   private static void ajouterZone(CarteIle var0, int var1, Titres.Entree var2, int var3) {
      if (var0.zoneRect[var1]) {
         var2.rects.add(new int[]{(int)var0.zoneX1[var1] - var3, (int)var0.zoneZ1[var1] - var3, (int)var0.zoneX2[var1] + var3, (int)var0.zoneZ2[var1] + var3});
      } else {
         var2.disques.add(new double[]{var0.zoneX[var1], var0.zoneZ[var1], var0.zoneRayon[var1] + (double)var3});
      }
   }

   private static int entier(JsonObject var0, String var1, int var2) {
      return var0.has(var1) && !var0.get(var1).isJsonNull() ? var0.get(var1).getAsInt() : var2;
   }

   private static int cle(CarteIle var0, int var1, int var2) {
      for (int var3 = debutLieux; var3 < entrees.length; var3++) {
         if (entrees[var3].contient(var1, var2) && !entrees[var3].masque) {
            return var3;
         }
      }

      if (var0.distanceBlocs((double)var1, (double)var2) < 0.0) {
         return -1;
      } else {
         for (int var4 = debutVilles; var4 < debutLieux; var4++) {
            if (entrees[var4].contient(var1, var2) && !entrees[var4].masque) {
               return var4;
            }
         }

         int var5 = var0.region(var1, var2);
         return var5 >= 0 && var5 < nRegions ? var5 : -1;
      }
   }

   static void tick(ServerPlayer var0) {
      CarteIle var1 = CarteIle.active();
      if (var1 != null) {
         if (var1 != carteConf) {
            lireConfig(var1);
         }

         if (actifs && var0.tickCount % intervalle == 0 && var0.level().dimension() == Level.OVERWORLD) {
            Titres.Etat var2 = ETATS.get(var0.getUUID());
            if (var2 == null || var2.vu.length != entrees.length) {
               var2 = new Titres.Etat();
               var2.vu = new long[entrees.length];
               Arrays.fill(var2.vu, -4611686018427387904L);
               ETATS.put(var0.getUUID(), var2);
            }

            long var3 = var0.getServer() == null ? (long)var0.tickCount : (long)var0.getServer().getTickCount();
            if (var0.hurtTime > 0) {
               var2.coup = var3;
            }

            double var5 = Double.isNaN(var2.px) ? 0.0 : Math.hypot(var0.getX() - var2.px, var0.getZ() - var2.pz) * 20.0 / (double)intervalle;
            var2.px = var0.getX();
            var2.pz = var0.getZ();
            int var7 = cle(var1, var0.getBlockX(), var0.getBlockZ());
            if (var7 < 0) {
               var2.candidat = -1;
            } else if (var7 == var2.affiche) {
               var2.candidat = -1;
               var2.vu[var7] = var3;
            } else if (var7 != var2.candidat) {
               var2.candidat = var7;
               var2.depuis = var3;
            } else if (var3 - var2.depuis >= stabilite) {
               if (var3 - var2.coup >= combat && !var0.isFallFlying() && !(var5 > vitesseMax)) {
                  if (var3 - var2.dernier >= delaiMin) {
                     boolean var8 = var3 - var2.vu[var7] < oubli;
                     var2.affiche = var7;
                     var2.vu[var7] = var3;
                     var2.candidat = -1;
                     if (!var8 && !entrees[var7].masque) {
                        var2.dernier = var3;
                        if (var0.connection.hasChannel(ReseauIle.TitreLieu.TYPE)) {
                           PacketDistributor.sendToPlayer(var0, paquets[var7], new CustomPacketPayload[0]);
                        } else {
                           var0.connection.send(new ClientboundSetTitlesAnimationPacket(10, 70, 20));
                           var0.connection.send(new ClientboundSetSubtitleTextPacket(vSous[var7]));
                           var0.connection.send(new ClientboundSetTitleTextPacket(vTitres[var7]));
                        }
                     }
                  }
               }
            }
         }
      }
   }

   /** Lit la config des titres au démarrage du serveur au lieu du premier tick du premier joueur. */
   static void prechauffer(int var0, int var1) {
      CarteIle var2 = CarteIle.active();
      if (var2 != null) {
         if (var2 != carteConf) {
            lireConfig(var2);
         }

         if (entrees != null) {
            cle(var2, var0, var1);
         }
      }
   }

   static void quitter(UUID var0) {
      ETATS.remove(var0);
   }

   static void vider() {
      ETATS.clear();
      carteConf = null;
   }

   static int montrer(ServerPlayer var0) {
      CarteIle var1 = CarteIle.active();
      if (var1 == null) {
         return 0;
      } else {
         if (var1 != carteConf) {
            lireConfig(var1);
         }

         int var2 = cle(var1, var0.getBlockX(), var0.getBlockZ());
         if (var2 >= 0 && !entrees[var2].masque) {
            if (var0.connection.hasChannel(ReseauIle.TitreLieu.TYPE)) {
               PacketDistributor.sendToPlayer(var0, paquets[var2], new CustomPacketPayload[0]);
            }

            return 1;
         } else {
            return 0;
         }
      }
   }

   static {
      String[][] var0 = new String[][]{
         {"Benara", "Bénara"},
         {"marche", "marché"},
         {"cite", "cité"},
         {"cache", "caché"},
         {"Ilot", "Îlot"},
         {"emetteur", "émetteur"},
         {"fantome", "fantôme"},
         {"miniere", "minière"},
         {"pecheurs", "pêcheurs"},
         {"a", "à"},
         {"facade", "façade"},
         {"Barrage", "Barrage"},
         {"Pecheurs", "Pêcheurs"},
         {"Village", "Village"},
         {"Fundi", "Fundi"},
         {"Emetteur", "Émetteur"},
         {"Cite", "Cité"},
         {"Vahibe", "Vahibé"},
         {"Kaweni", "Kawéni"},
         {"Dembeni", "Dembéni"}
      };

      for (String[] var4 : var0) {
         ACCENTS.put(var4[0], var4[1]);
      }

      EXCLUS_DEFAUT = Set.of(
         "Enceinte de Longoni",
         "Point haut SO de l'enceinte",
         "Mamoudzou immeuble voisin du toit",
         "Camp caché des Goblini",
         "Champ de mines",
         "Labo 7",
         "Crique des contrebandiers",
         "Bunker PAF",
         "Bouche des veilleurs",
         "Relais ch3",
         "Tombe de Rayade",
         "Station radio du Bénara",
         "Phare",
         "Barge",
         "Îlot de la ICE"
      );
      RENOMMAGES = Map.of("Îlot de la ICE", new String[]{"Base de la ICE", ""}, "Parc de Zamani", new String[]{"Parc de Zamani", ""});
      STYLES = Map.of("centre_traits", 1, "bas_gauche", 2, "centre_souligne", 3);
      ORNEMENTS = Set.of("✦", "◆", "⚓", "✕");
      INTERDITS = new String[]{"eglise", "mosquee", "chapelle", "temple", "cathedrale", "mausolee", "saint", "sainte", "dieu", "allah"};
      ETATS = new HashMap<>();
   }

   private static final class Entree {
      final int genre;
      String titre;
      String sousTitre;
      int style = 0;
      int couleurTitre = -1;
      int couleurTraits = -1;
      String ornement = "";
      boolean masque;
      final List<int[]> rects = new ArrayList<>();
      final List<double[]> disques = new ArrayList<>();

      Entree(int var1, String var2, String var3) {
         this.genre = var1;
         this.titre = var2;
         this.sousTitre = var3;
      }

      boolean contient(int var1, int var2) {
         for (int var3 = 0; var3 < this.rects.size(); var3++) {
            int[] var4 = this.rects.get(var3);
            if (var1 >= var4[0] && var1 < var4[2] && var2 >= var4[1] && var2 < var4[3]) {
               return true;
            }
         }

         for (int var9 = 0; var9 < this.disques.size(); var9++) {
            double[] var10 = this.disques.get(var9);
            double var5 = (double)var1 - var10[0];
            double var7 = (double)var2 - var10[1];
            if (var5 * var5 + var7 * var7 <= var10[2] * var10[2]) {
               return true;
            }
         }

         return false;
      }
   }

   private static final class Etat {
      int candidat = -1;
      int affiche = -1;
      long depuis;
      long dernier = -4611686018427387904L;
      long coup = -4611686018427387904L;
      double px = Double.NaN;
      double pz;
      long[] vu;
   }
}
