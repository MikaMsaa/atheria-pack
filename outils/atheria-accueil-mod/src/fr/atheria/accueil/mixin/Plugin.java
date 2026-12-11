package fr.atheria.accueil.mixin;

import java.util.List;
import java.util.Set;
import org.objectweb.asm.tree.ClassNode;
import org.spongepowered.asm.mixin.extensibility.IMixinConfigPlugin;
import org.spongepowered.asm.mixin.extensibility.IMixinInfo;

/**
 * 1.0.9 (bêta du 5/12) : un joueur qui clique pendant un chargement voyait la fenêtre blanchir, « (Ne répond pas) »,
 * et fermait le jeu en croyant à un plantage. Le jeu chargeait simplement sans lire la souris. Windows ne « fantôme »
 * plus la fenêtre de ce processus : elle garde sa dernière image et son titre. Appelé ici, au tout début du lancement
 * (avant la construction des mods), et rappelé au démarrage du client.
 */
public final class Plugin implements IMixinConfigPlugin {
    private static boolean fait;

    public static void sansFantome() {
        if (fait) return;
        fait = true;
        try {
            if (!System.getProperty("os.name", "").toLowerCase(java.util.Locale.ROOT).contains("win")) return;
            Class<?> f = Class.forName("com.sun.jna.Function");
            Object fn = f.getMethod("getFunction", String.class, String.class).invoke(null, "user32", "DisableProcessWindowsGhosting");
            f.getMethod("invokeVoid", Object[].class).invoke(fn, (Object) new Object[0]);
        } catch (Throwable t) {
            fait = false; // JNA pas encore chargeable ici : le client réessaiera
        }
    }

    @Override public void onLoad(String mixinPackage) { sansFantome(); }
    @Override public String getRefMapperConfig() { return null; }
    @Override public boolean shouldApplyMixin(String targetClassName, String mixinClassName) { return true; }
    @Override public void acceptTargets(Set<String> myTargets, Set<String> otherTargets) { }
    @Override public List<String> getMixins() { return null; }
    @Override public void preApply(String targetClassName, ClassNode targetClass, String mixinClassName, IMixinInfo mixinInfo) { }
    @Override public void postApply(String targetClassName, ClassNode targetClass, String mixinClassName, IMixinInfo mixinInfo) { }
}
