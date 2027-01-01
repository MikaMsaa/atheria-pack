import jdk.jfr.consumer.*;
import java.nio.file.*;
import java.time.*;
import java.util.*;

public class Jauge {
    public static void main(String[] a) throws Exception {
        for (int i = 0; i + 2 < a.length; i += 3) lire(a[i], LocalTime.parse(a[i + 1]), LocalTime.parse(a[i + 2]));
    }

    static void lire(String fichier, LocalTime de, LocalTime a) throws Exception {
        ZoneId zone = ZoneId.of("Indian/Reunion");
        int tour = 0, joueur = 0, reste = 0, n = 0;
        double pc = 0, jeu = 0;
        try (RecordingFile f = new RecordingFile(Path.of(fichier))) {
            while (f.hasMoreEvents()) {
                RecordedEvent e = f.readEvent();
                LocalTime h = e.getStartTime().atZone(zone).toLocalTime();
                if (h.isBefore(de) || h.isAfter(a)) continue;
                String q = e.getEventType().getName();
                if (q.equals("jdk.CPULoad")) {
                    n++;
                    pc += e.getFloat("machineTotal");
                    jeu += e.getFloat("jvmUser") + e.getFloat("jvmSystem");
                }
                if (!q.equals("jdk.ExecutionSample") || e.getStackTrace() == null) continue;
                RecordedThread fil = e.getThread("sampledThread");
                if (fil == null || !"main".equals(fil.getJavaName())) continue;
                boolean t = false, j = false;
                for (RecordedFrame c : e.getStackTrace().getFrames()) {
                    if (!c.getMethod().getName().equals("tick")) continue;
                    String k = c.getMethod().getType().getName();
                    t |= k.endsWith(".Minecraft");
                    j |= k.endsWith(".LocalPlayer");
                }
                if (t) tour++; else reste++;
                if (j) joueur++;
            }
        }
        double s = Duration.between(de, a).toSeconds();
        System.out.printf(Locale.US, "%s %s-%s : joueur %.2f ms par tour ; tour entier %.1f ms ; hors tours %.0f ms par seconde ; PC %.0f %%, jeu %.0f %%, reste %.0f %%%n",
                Path.of(fichier).getFileName(), de, a, joueur * 20 / (s * 20), tour * 20 / (s * 20), reste * 20 / s, 100 * pc / n, 100 * jeu / n, 100 * (pc - jeu) / n);
    }
}
