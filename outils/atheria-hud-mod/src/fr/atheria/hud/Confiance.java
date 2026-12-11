package fr.atheria.hud;

import net.neoforged.fml.loading.FMLPaths;

import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;

/**
 * Ce que le joueur a accepté (config/atheria-confiance.properties, écrit par l'écran d'accueil de l'installateur).
 * Ici : captures_bug pour les captures tournantes du retour de bug. Désactivé par défaut (CONFIANCE.md) : le joueur
 * doit écrire captures_bug=oui ; depuis la 1.1.9 tout joueur qui l'accepte en profite, plus seulement les opérateurs.
 * Le fichier est relu toutes les 5 secondes au plus : un changement compte sans relancer le jeu.
 */
final class Confiance {
    private Confiance() {
    }

    private static Properties valeurs = new Properties();
    private static long lu = 0, date = -1;

    static boolean capturesBug() {
        // essais du robot : -Datheria.hud.captures=oui (le choix du joueur dans le fichier n'est pas touche)
        if ("oui".equalsIgnoreCase(System.getProperty("atheria.hud.captures"))) return true;
        // CONFIANCE.md : desactive par defaut, le joueur doit l'accepter
        return "oui".equalsIgnoreCase(valeur("captures_bug", "non"));
    }

    private static synchronized String valeur(String cle, String defaut) {
        long now = System.currentTimeMillis();
        if (now - lu > 5000) {
            lu = now;
            Path f = FMLPaths.CONFIGDIR.get().resolve("atheria-confiance.properties");
            try {
                long d = Files.exists(f) ? Files.getLastModifiedTime(f).toMillis() : 0;
                if (d != date) {
                    date = d;
                    Properties p = new Properties();
                    if (d > 0) try (Reader r = Files.newBufferedReader(f, StandardCharsets.UTF_8)) {
                        p.load(r);
                    }
                    valeurs = p;
                }
            } catch (Exception e) {
                AtheriaHud.LOG.warn("[HUD] lecture de atheria-confiance.properties : {}", e.toString());
            }
        }
        return valeurs.getProperty(cle, defaut).trim();
    }
}
