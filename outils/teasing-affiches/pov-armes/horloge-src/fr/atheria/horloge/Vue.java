package fr.atheria.horloge;
/** Camera libre (vue epaule, plans exterieurs) et skin du heros, pour les prises seulement. */
public final class Vue {
    public static volatile boolean active, skin = true;
    public static volatile double x, y, z;
    public static volatile float lacet, tangage, roulis;
    private Vue() {}
    public static void poser(double px, double py, double pz, double l, double t, double r) { x = px; y = py; z = pz; lacet = (float) l; tangage = (float) t; roulis = (float) r; active = true; }
    public static void liberer() { active = false; }
    public static void skin(boolean b) { skin = b; }
}
