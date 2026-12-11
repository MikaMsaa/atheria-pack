package fr.atheria.hud;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import java.util.ArrayList;
import java.util.List;

/** /carnet : ce que le survivant a découvert (familles d'infectés, Zamani, matériel), écrit à la main dans le carnet animé. */
final class Carnet {
    private Carnet() {
    }

    static void ouvrir(String json) {
        JsonObject o = JsonParser.parseString(json).getAsJsonObject();
        List<Livre.Bloc> b = new ArrayList<>();
        b.add(new Livre.Bloc(Livre.Bloc.TITRE, "Carnet du survivant"));
        JsonArray fam = o.getAsJsonArray("familles");
        int vues = 0;
        for (JsonElement e : fam) if (!e.getAsJsonArray().get(1).isJsonNull()) vues++;
        b.add(new Livre.Bloc(Livre.Bloc.SECTION, "Infectés  " + vues + "/" + fam.size()));
        for (JsonElement e : fam) {
            JsonArray f = e.getAsJsonArray();
            if (f.get(1).isJsonNull()) b.add(new Livre.Bloc(Livre.Bloc.INCONNU, "? ? ?  pas encore croisés"));
            else {
                illustration(b, f, "e:");
                b.add(new Livre.Bloc(Livre.Bloc.ENTREE, f.get(0).getAsString()));
                b.add(new Livre.Bloc(Livre.Bloc.TEXTE, f.get(1).getAsString()));
            }
        }
        // bestiaire de Zamani (atheria_zamani.js) : les espèces croisées, puis les paliers de récompenses
        if (o.has("zamani")) {
            JsonArray za = o.getAsJsonArray("zamani");
            int notees = 0;
            for (JsonElement e : za) if (!e.getAsJsonArray().get(1).isJsonNull()) notees++;
            b.add(new Livre.Bloc(Livre.Bloc.SECTION, "Zamani  " + notees + "/" + za.size()));
            int inconnues = 0;
            for (JsonElement e : za) {
                JsonArray f = e.getAsJsonArray();
                if (f.get(1).isJsonNull()) { inconnues++; continue; }
                illustration(b, f, "e:");
                b.add(new Livre.Bloc(Livre.Bloc.ENTREE, f.get(0).getAsString()));
                b.add(new Livre.Bloc(Livre.Bloc.TEXTE, f.get(1).getAsString()));
            }
            if (inconnues > 0) b.add(new Livre.Bloc(Livre.Bloc.INCONNU, "? ? ?  encore " + inconnues + (inconnues > 1 ? " espèces à croiser" : " espèce à croiser")));
            if (o.has("paliers")) {
                b.add(new Livre.Bloc(Livre.Bloc.ENTREE, "Ce que les Enfants donnent"));
                for (JsonElement e : o.getAsJsonArray("paliers")) {
                    JsonArray f = e.getAsJsonArray();
                    b.add(new Livre.Bloc(Livre.Bloc.TEXTE, f.get(0).getAsInt() + " espèces : " + f.get(1).getAsString() + (f.get(2).getAsBoolean() ? " (reçu)" : "")));
                }
            }
        }
        JsonArray obj = o.getAsJsonArray("objets");
        b.add(new Livre.Bloc(Livre.Bloc.SECTION, "Matériel  " + obj.size() + "/" + o.get("totalObjets").getAsInt()));
        if (obj.isEmpty()) b.add(new Livre.Bloc(Livre.Bloc.INCONNU, "Rien encore. Fouille, ramasse, essaie."));
        for (JsonElement e : obj) {
            JsonArray f = e.getAsJsonArray();
            illustration(b, f, "i:");
            b.add(new Livre.Bloc(Livre.Bloc.ENTREE, f.get(0).getAsString()));
            b.add(new Livre.Bloc(Livre.Bloc.TEXTE, f.get(1).getAsString()));
        }
        Livre.ouvrirBlocs(b);
    }

    /** Troisième colonne envoyée par le serveur : la créature ou l'objet à dessiner au-dessus de l'entrée. */
    private static void illustration(List<Livre.Bloc> b, JsonArray f, String sorte) {
        if (f.size() > 2 && !f.get(2).isJsonNull() && !f.get(2).getAsString().isEmpty()) {
            String illu = sorte + f.get(2).getAsString();
            if (!f.get(1).isJsonNull()) Illustration.indice(illu, f.get(1).getAsString());
            b.add(new Livre.Bloc(Livre.Bloc.ILLUSTRATION, illu));
        }
    }
}
