package fr.atheria.accueil.client;

import com.mojang.blaze3d.platform.InputConstants;
import fr.atheria.accueil.AtheriaAccueil;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.neoforged.fml.loading.FMLPaths;
import net.neoforged.neoforge.client.settings.KeyModifier;

/**
 * 1.0.9 (bêta du 5/12) : les touches du pack n'arrivaient pas chez ceux qui avaient déjà joué, parce que options.txt
 * n'est jamais écrasé par la mise à jour (sinon le joueur perdrait ses réglages à chaque version). Le pack livre donc
 * ses touches à part (config/atheria_accueil/touches.txt, avec un numéro de version) et on les applique UNE fois par
 * numéro : le joueur garde ensuite la main, ses changements ne sont plus touchés tant que le numéro ne monte pas.
 */
public final class Touches {
    private Touches() {}
    private static boolean vu;

    static void appliquer(Minecraft mc) {
        if (vu || mc.options == null) return;
        vu = true;
        try {
            Path dossier = FMLPaths.CONFIGDIR.get().resolve("atheria_accueil");
            Path source = dossier.resolve("touches.txt");
            if (!Files.isRegularFile(source)) return;
            String version = "0";
            Map<String, String> voulu = new HashMap<>();
            for (String l : Files.readAllLines(source, StandardCharsets.UTF_8)) {
                l = l.strip();
                if (l.startsWith("version=")) version = l.substring(8).strip();
                else if (l.startsWith("key_")) { int i = l.indexOf(':'); if (i > 4) voulu.put(l.substring(4, i), l.substring(i + 1)); }
            }
            Path fait = dossier.resolve("touches.fait");
            if (Files.isRegularFile(fait) && Files.readString(fait, StandardCharsets.UTF_8).strip().equals(version)) return;
            int change = 0;
            for (KeyMapping km : mc.options.keyMappings) {
                String v = voulu.get(km.getName());
                if (v == null) continue;
                String[] p = v.split(":");
                InputConstants.Key touche = InputConstants.getKey(p[0]);
                KeyModifier mod = p.length > 1 ? KeyModifier.valueFromString(p[1]) : KeyModifier.NONE;
                if (km.getKey().equals(touche) && km.getKeyModifier() == mod) continue;
                km.setKeyModifierAndCode(mod, touche);
                change++;
            }
            if (change > 0) { KeyMapping.resetMapping(); mc.options.save(); }
            Files.writeString(fait, version, StandardCharsets.UTF_8);
            AtheriaAccueil.LOG.info("[Atheria accueil] touches du pack (version {}) appliquées : {} changées", version, change);
        } catch (Throwable t) {
            AtheriaAccueil.LOG.warn("[Atheria accueil] touches du pack non appliquées : {}", t.toString());
        }
    }
}
