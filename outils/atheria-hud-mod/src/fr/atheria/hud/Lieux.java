package fr.atheria.hud;

import net.minecraft.resources.ResourceLocation;

import java.text.Normalizer;
import java.util.HashMap;
import java.util.Map;

/**
 * Design propre à chaque lieu des titres d'entrée (Mika 24/11 : « standardisé mais unique pour chacun »). La mise en page
 * est la même partout (bande, emblème, filets, nom, sous-titre) ; chaque lieu a son emblème, ses couleurs, sa bande et
 * ses particules. La clé est le titre envoyé par le serveur, sans accents ni majuscules.
 */
final class Lieux {
    private Lieux() {
    }

    enum Bande {
        PINCEAU("pinceau"), DECHIREE("bande_dechiree"), PLAQUE("bande_plaque"), BRUME("bande_brume");
        final ResourceLocation texture;

        Bande(String n) {
            texture = AtheriaHud.rl("textures/gui/" + n + ".png");
        }
    }

    enum Particules {AUCUNE, CENDRES, NEIGE, SPORES, FEUILLES, BRAISES, EMBRUNS, POUSSIERE, LUCIOLES}

    record Design(ResourceLocation embleme, int titre, int accent, Bande bande, int teinte, Particules particules) {
    }

    private static final Map<String, Design> DESIGNS = new HashMap<>();

    private static void d(String nom, String embleme, int titre, int accent, Bande bande, int teinte, Particules p) {
        DESIGNS.put(cle(nom), new Design(AtheriaHud.rl("textures/gui/lieu_" + embleme + ".png"), titre, accent, bande, teinte, p));
    }

    static String cle(String s) {
        if (s == null) return "";
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase().replaceAll("[^a-z0-9]+", " ").trim();
    }

    static Design design(String titre) {
        return DESIGNS.get(cle(titre));
    }

    static {
        // 14 régions
        d("Côte calcaire et falaises du Nord", "cote_calcaire", 0xF4F1EA, 0x8FC6D8, Bande.PINCEAU, 0x0E1A22, Particules.EMBRUNS);
        d("Savane sèche", "savane", 0xF2E6C8, 0xD9A441, Bande.DECHIREE, 0x2A1E10, Particules.POUSSIERE);
        d("Friches urbaines", "friches", 0xE6E2DA, 0xA8A8A8, Bande.PLAQUE, 0x1A1A1A, Particules.CENDRES);
        d("Plaines agricoles de Coconi", "plaines_coconi", 0xF5EBC9, 0xD4BC5A, Bande.PINCEAU, 0x1E1C0E, Particules.FEUILLES);
        d("Jungle de l'Ouest", "jungle", 0xE8F2E0, 0x6FBF5E, Bande.PINCEAU, 0x0C1A0E, Particules.FEUILLES);
        d("Hauts plateaux et pins", "plateaux", 0xE9EFE8, 0x7FA88A, Bande.BRUME, 0x101812, Particules.AUCUNE);
        d("Sommet gelé du Bénara", "benara_gele", 0xF4FAFF, 0xA8D8F0, Bande.BRUME, 0x182430, Particules.NEIGE);
        d("Marais aux spores", "marais_spores", 0xE4F0D6, 0x9CCB5A, Bande.BRUME, 0x111A0C, Particules.SPORES);
        d("Canyons de latérite rouge", "canyons", 0xF6E2D6, 0xD0623A, Bande.DECHIREE, 0x2A1008, Particules.POUSSIERE);
        d("Plaine de cendres", "cendres", 0xDCDCDC, 0x8C8C8C, Bande.BRUME, 0x141414, Particules.CENDRES);
        d("Mangroves du Sud", "mangroves", 0xE2EEE6, 0x5FA088, Bande.PINCEAU, 0x0C1A16, Particules.LUCIOLES);
        d("Petite-Terre", "petite_terre", 0xF2EEDC, 0xC4B278, Bande.DECHIREE, 0x1C1A12, Particules.EMBRUNS);
        d("Île du volcan", "volcan", 0xFFE8DC, 0xE8562A, Bande.PINCEAU, 0x1E0A06, Particules.BRAISES);
        d("Îlot de la ICE", "ilot_ice", 0xF0F0F0, 0xE8D23A, Bande.PLAQUE, 0x16160C, Particules.AUCUNE);
        // 3 villes
        d("Longoni", "longoni", 0xF4EFE4, Dessin.AMBRE, Bande.PLAQUE, 0x101418, Particules.EMBRUNS);
        d("Mamoudzou", "mamoudzou", 0xF4EFE4, 0xC8C8E0, Bande.PLAQUE, 0x121218, Particules.POUSSIERE);
        d("Majicavo", "majicavo", 0xF4E6D0, Dessin.ROUGE, Bande.PLAQUE, 0x1E120C, Particules.POUSSIERE);
        // 15 lieux
        d("Station Total", "station_total", 0xF6EEE6, 0xE8452E, Bande.PLAQUE, 0x1A0E0C, Particules.AUCUNE);
        d("Coconi", "coconi", 0xF5EFD8, 0x8EC66A, Bande.DECHIREE, 0x16200E, Particules.LUCIOLES);
        d("Mont Bénara", "benara", 0xEEF4FA, 0x9CC8E8, Bande.BRUME, 0x0E1620, Particules.NEIGE);
        d("Choungui", "choungui", 0xF4F8FA, 0xB8D8E8, Bande.DECHIREE, 0x141C24, Particules.NEIGE);
        d("Vahibé", "vahibe", 0xF0E6D8, 0xB8865A, Bande.PLAQUE, 0x1A140E, Particules.POUSSIERE);
        d("Handrema", "handrema", 0xF8E4D8, 0xF07A3A, Bande.BRUME, 0x1A0C08, Particules.BRAISES);
        d("Mtsamboro", "mtsamboro", 0xE8ECEE, 0x7FB0C8, Bande.DECHIREE, 0x0E161C, Particules.EMBRUNS);
        d("Kawéni", "kaweni", 0xE8E4DC, 0xA0A0A0, Bande.PLAQUE, 0x141414, Particules.CENDRES);
        d("Sada", "sada", 0xF6E8DC, 0xE89A5A, Bande.DECHIREE, 0x1E120C, Particules.POUSSIERE);
        d("Dembéni", "dembeni", 0xECF0E0, 0xA8C86A, Bande.DECHIREE, 0x141A0C, Particules.FEUILLES);
        d("Chirongui", "chirongui", 0xEEE8DA, 0xC8A86A, Bande.DECHIREE, 0x1A160E, Particules.POUSSIERE);
        d("Village des pêcheurs du Sud", "pecheurs", 0xF0F4F4, 0x6AB8C8, Bande.PINCEAU, 0x0A1618, Particules.EMBRUNS);
        d("Parc de Zamani", "zamani", 0xECF4E4, 0x8CC870, Bande.PINCEAU, 0x101A0C, Particules.FEUILLES);
        d("Campus Somaco", "somaco", 0xECFFE0, 0x7CE85A, Bande.BRUME, 0x0C180A, Particules.SPORES);
        d("Ville gothique des hospices", "gothique", 0xEDE6F2, 0xA88AC8, Bande.BRUME, 0x140E1A, Particules.SPORES);
    }

    /** Les 32 lieux, dans l'ordre de la carte (démonstration) : titre, sous-titre, genre (0 région, 1 ville, 2 lieu). */
    static final String[][] TOUS = {
            {"Côte calcaire et falaises du Nord", "Falaises blanches, vent du large", "0"},
            {"Savane sèche", "Baobabs et terre craquelée", "0"},
            {"Friches urbaines", "Ce qui reste des villes", "0"},
            {"Plaines agricoles de Coconi", "Les champs qui nourrissaient l'île", "0"},
            {"Jungle de l'Ouest", "Verte, dense, affamée", "0"},
            {"Hauts plateaux et pins", "L'air froid des hauteurs", "0"},
            {"Sommet gelé du Bénara", "L'hiver volcanique", "0"},
            {"Marais aux spores", "Ne respire pas trop fort", "0"},
            {"Canyons de latérite rouge", "La terre à vif", "0"},
            {"Plaine de cendres", "Rien ne repousse ici", "0"},
            {"Mangroves du Sud", "Racines et eaux mortes", "0"},
            {"Petite-Terre", "Le cratère et le campus", "0"},
            {"Île du volcan", "La montagne qui gronde", "0"},
            {"Îlot de la ICE", "Zone interdite", "0"},
            {"Longoni", "Le port et ses murs", "1"},
            {"Mamoudzou", "La capitale tombée", "1"},
            {"Majicavo", "Terres sèches, terres des Coupeurs", "1"},
            {"Station Total", "Station-service de la RN1", "2"},
            {"Coconi", "Refuge, champs, granges, marché", "2"},
            {"Mont Bénara", "Émetteur et antennes", "2"},
            {"Choungui", "Station de ski fantôme", "2"},
            {"Vahibé", "Ville minière", "2"},
            {"Handrema", "Cité des cendres", "2"},
            {"Mtsamboro", "Ville morte face au large", "2"},
            {"Kawéni", "Ville morte des entrepôts", "2"},
            {"Sada", "Ville morte de l'Ouest", "2"},
            {"Dembéni", "Ville morte de l'Est", "2"},
            {"Chirongui", "Ville morte du Sud", "2"},
            {"Village des pêcheurs du Sud", "Barques et filets", "2"},
            {"Parc de Zamani", "Le parc oublié", "2"},
            {"Campus Somaco", "Le lac vert", "2"},
            {"Ville gothique des hospices", "Au cœur du marais", "2"},
    };
}
