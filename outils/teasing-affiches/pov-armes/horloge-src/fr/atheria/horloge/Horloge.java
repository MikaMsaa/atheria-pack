package fr.atheria.horloge;
import java.util.concurrent.atomic.AtomicLong;
import net.neoforged.fml.common.Mod;

/** Horloge de tournage 1.1 : comme la 1.0, plus millis() pour TacZ (copie de test patchée : System.nanoTime/currentTimeMillis -> ici). */
@Mod("atheria_horloge")
public final class Horloge {
    private static volatile boolean actif;
    private static final AtomicLong faux = new AtomicLong();
    private static volatile long decalage;
    private static long debutFaux;
    private static double debutGlfw;
    private static boolean glfw = true;
    private static final long NANO0 = System.nanoTime(), MILLI0 = System.currentTimeMillis();

    public Horloge() { net.minecraft.Util.timeSource = Horloge::nanos; }
    public static long nanos() { return actif ? faux.get() : System.nanoTime() - decalage; }
    public static long millis() { return MILLI0 + Math.floorDiv(nanos() - NANO0, 1_000_000L); }
    public static synchronized void activer() {
        if (actif) return;
        long n = System.nanoTime() - decalage;
        faux.set(n); debutFaux = n; debutGlfw = glfwTemps(); actif = true;
    }
    public static void avancer(long ns) {
        if (!actif) return;
        long n = faux.addAndGet(ns);
        if (glfw) try { org.lwjgl.glfw.GLFW.glfwSetTime(debutGlfw + (n - debutFaux) / 1e9); } catch (Throwable t) { glfw = false; }
    }
    public static synchronized void desactiver() { if (!actif) return; decalage = System.nanoTime() - faux.get(); actif = false; }
    public static boolean estActif() { return actif; }
    public static double secondesFaussesEcoulees() { return (faux.get() - debutFaux) / 1e9; }
    private static double glfwTemps() { try { return org.lwjgl.glfw.GLFW.glfwGetTime(); } catch (Throwable t) { glfw = false; return 0; } }
}
