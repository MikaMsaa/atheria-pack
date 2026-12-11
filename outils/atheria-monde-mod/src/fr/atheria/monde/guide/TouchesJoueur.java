package fr.atheria.monde.guide;

import java.util.regex.Matcher;
import java.util.regex.Pattern;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;

/**
 * Retour bêta du 6/12 (Mika) : une touche écrite en dur dans un texte (« Ctrl », « V », « J »...) devient fausse dès que
 * le joueur change sa touche. Les textes écrivent donc [[nom.de.la.touche]] (ex. [[key.use]], [[keybinds.show_wounds]])
 * et on y met, au moment de l'affichage, la touche réglée chez CE joueur. Même règle dans le HUD (atheria_hud).
 */
public final class TouchesJoueur {
    private TouchesJoueur() {}
    private static final Pattern JETON = Pattern.compile("\\[\\[([A-Za-z0-9_.\\-]+)\\]\\]");

    /** Nom affiché de la touche réglée, ou null si le nom ne correspond à aucune touche. */
    public static String nom(String touche) {
        Minecraft mc = Minecraft.getInstance();
        if (mc == null || mc.options == null) return null;
        for (KeyMapping k : mc.options.keyMappings) {
            if (k.getName().equals(touche)) return k.isUnbound() ? "(touche non attribuée)" : k.getTranslatedKeyMessage().getString();
        }
        return null;
    }

    private static String souris(String s, String mots, String touche, String parDefaut) {
        if (s.toLowerCase(java.util.Locale.ROOT).indexOf(mots) < 0) return s;
        Minecraft mc = Minecraft.getInstance();
        if (mc == null || mc.options == null) return s;
        for (KeyMapping k : mc.options.keyMappings) {
            if (!k.getName().equals(touche)) continue;
            if (k.saveString().equals(parDefaut)) return s;
            String j = "[[" + touche + "]]";
            return s.replace(mots, j).replace(Character.toUpperCase(mots.charAt(0)) + mots.substring(1), j);
        }
        return s;
    }

    /** Remplace chaque [[touche]] du texte par la touche du joueur. En tête de phrase : majuscule, sinon « clic droit ». */
    public static String texte(String s) {
        if (s == null) return s;
        // « clic droit » / « clic gauche » écrits en toutes lettres : remplacés seulement si le joueur a changé la touche
        s = souris(s, "clic droit", "key.use", "key.mouse.right");
        s = souris(s, "clic gauche", "key.attack", "key.mouse.left");
        if (s.indexOf("[[") < 0) return s;
        Matcher m = JETON.matcher(s);
        StringBuilder b = new StringBuilder();
        while (m.find()) {
            String n = nom(m.group(1));
            if (n == null) n = m.group(1);
            boolean debut = true;
            for (int i = b.length() - 1; i >= 0; i--) {
                char c = b.charAt(i);
                if (c == ' ' || c == '«' || c == ' ') continue;
                debut = c == '.' || c == ':' || c == '!' || c == '?' || c == '\n' || c == '(';
                break;
            }
            // noms de souris (« Clic droit », « Bouton 4 ») : minuscule en milieu de phrase ; touches du clavier telles quelles
            if (n.indexOf(' ') > 0 && !n.equals(n.toUpperCase())) {
                n = debut ? Character.toUpperCase(n.charAt(0)) + n.substring(1) : Character.toLowerCase(n.charAt(0)) + n.substring(1);
            }
            m.appendReplacement(b, Matcher.quoteReplacement(n));
        }
        m.appendTail(b);
        return b.toString();
    }
}
