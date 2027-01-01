import jdk.jfr.consumer.*; import java.nio.file.*; import java.util.*;
/** Extrait <jeu.jfr> <sortie.jfr> : ne garde que les relevés du fil principal (Java et natifs) et les arrêts de Java, rien d'autre (ni programmes ouverts, ni réglages du PC). */
public class Extrait {
    static final Set<String> FIL = Set.of("jdk.NativeMethodSample", "jdk.ExecutionSample"), JAVA = Set.of("jdk.GCPhasePause", "jdk.GarbageCollection", "jdk.CPULoad");
    public static void main(String[] a) throws Exception {
        int[] n = new int[2];
        try (RecordingFile f = new RecordingFile(Path.of(a[0]))) { f.write(Path.of(a[1]), e -> { n[0]++; String t = e.getEventType().getName(); boolean g = JAVA.contains(t);
            if (FIL.contains(t)) { RecordedThread th = e.getThread("sampledThread"); g = th != null && ("main".equals(th.getJavaName()) || "Render thread".equals(th.getJavaName())); }
            if (g) n[1]++; return g; }); }
        System.out.println(n[1] + " relevés gardés sur " + n[0] + ", " + Files.size(Path.of(a[1])) / 1048576 + " Mo");
    }
}
