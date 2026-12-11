package fr.atheria.hud;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.components.toasts.RecipeToast;
import net.minecraft.client.gui.components.toasts.Toast;
import net.minecraft.client.gui.components.toasts.ToastComponent;
import net.minecraft.client.gui.screens.Screen;
import net.neoforged.neoforge.client.event.ToastAddEvent;

import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

/**
 * Les bandeaux du jeu (recettes débloquées, progrès, notifications) arrivent en haut à droite, par-dessus tout. Sur un
 * écran d'Atheria en plein écran (boutique, tableau d'échange, carte, carnet, dialogue, mort) ils recouvraient les
 * onglets, et à cinq empilés ils descendaient sur la silhouette et la fiche de quête : règle du HUD, rien ne se
 * chevauche. Ils sont donc mis de côté tant qu'un de ces écrans est ouvert, puis montrés UN PAR UN (un seul bandeau à
 * l'écran à la fois). Les « recettes débloquées » en attente se résument à un seul bandeau.
 */
final class Toasts {
    private Toasts() {
    }

    private static final List<Toast> ATTENTE = new ArrayList<>();
    private static final Field VISIBLES = champ("visible"), FILE = champ("queued");
    private static boolean rejoue, ouvert;

    private static Field champ(String n) {
        try {
            Field f = ToastComponent.class.getDeclaredField(n);
            f.setAccessible(true);
            return f;
        } catch (ReflectiveOperationException | RuntimeException e) {
            return null;
        }
    }

    private static boolean pleinEcran(Screen s) {
        return s instanceof Menus || s instanceof Livre || s instanceof Carte || s instanceof Mort || Dialogue.estDialogue(s);
    }

    private static final int MAX = 8;

    static void ajout(ToastAddEvent ev) {
        if (rejoue) return;
        // découverte progressive : la première heure, pas de « recette débloquée » (des dizaines au début, rien à en faire)
        if (Rythme.progressif() && ev.getToast() instanceof RecipeToast) {
            ev.setCanceled(true);
            return;
        }
        Minecraft mc = Minecraft.getInstance();
        if (!pleinEcran(mc.screen) && !occupe(mc.getToasts()) && ATTENTE.isEmpty() && Rythme.libre()) return; // la place est libre
        ev.setCanceled(true);
        attendre(ev.getToast());
    }

    private static void attendre(Toast t) {
        if (t instanceof RecipeToast) for (Toast a : ATTENTE) if (a instanceof RecipeToast) return;
        if (ATTENTE.size() >= MAX) ATTENTE.remove(0);
        ATTENTE.add(t);
    }

    /** Un bandeau du jeu est à l'image (découverte progressive : une information à la fois). */
    static boolean visibles() {
        return occupe(Minecraft.getInstance().getToasts());
    }

    /** Un bandeau est déjà à l'image ou sur le point d'y arriver. */
    private static boolean occupe(ToastComponent c) {
        if (VISIBLES == null || FILE == null) return false;
        try {
            return !((Collection<?>) VISIBLES.get(c)).isEmpty() || !((Collection<?>) FILE.get(c)).isEmpty();
        } catch (ReflectiveOperationException | RuntimeException e) {
            return false;
        }
    }

    static void tick() {
        Minecraft mc = Minecraft.getInstance();
        boolean plein = pleinEcran(mc.screen);
        if (plein && !ouvert) ranger(mc.getToasts());
        ouvert = plein;
        if (plein || ATTENTE.isEmpty() || occupe(mc.getToasts()) || !Rythme.libre()) return;
        if (Rythme.progressif()) ATTENTE.removeIf(a -> a instanceof RecipeToast);
        if (ATTENTE.isEmpty()) return;
        rejoue = true;
        try {
            mc.getToasts().addToast(ATTENTE.remove(0));
        } finally {
            rejoue = false;
        }
    }

    /** À l'ouverture d'un écran : les bandeaux déjà à l'image et ceux de la file passent en attente. */
    private static void ranger(ToastComponent c) {
        if (VISIBLES == null || FILE == null) return;
        try {
            Collection<?> vus = (Collection<?>) VISIBLES.get(c), file = (Collection<?>) FILE.get(c);
            if (vus.isEmpty() && file.isEmpty()) return;
            for (Object o : vus) {
                var m = o.getClass().getDeclaredMethod("getToast");
                m.setAccessible(true);
                Object t = m.invoke(o);
                if (t instanceof Toast toast) attendre(toast);
            }
            for (Object o : file) if (o instanceof Toast toast) attendre(toast);
            c.clear();
        } catch (ReflectiveOperationException | RuntimeException e) {
            AtheriaHud.LOG.debug("[HUD] bandeaux : {}", e.toString());
        }
    }
}
