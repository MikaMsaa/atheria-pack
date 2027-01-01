import jdk.jfr.consumer.*; import java.nio.file.*; import java.time.*; import java.util.*;
/** Deopt.java <jfr> : retours en arrière du compilateur (jdk.Deoptimization) par seconde, puis par raison, méthode et ligne */
public class Deopt {
    public static void main(String[] a) throws Exception {
        TreeMap<String, Integer> s = new TreeMap<>(); Map<String, Integer> m = new HashMap<>(); int n = 0;
        try (RecordingFile f = new RecordingFile(Path.of(a[0]))) {
            while (f.hasMoreEvents()) {
                RecordedEvent e = f.readEvent(); if (!e.getEventType().getName().equals("jdk.Deoptimization")) continue; n++;
                s.merge(e.getStartTime().atOffset(ZoneOffset.ofHours(4)).toLocalTime().toString().substring(0, 8), 1, Integer::sum);
                RecordedMethod q = e.getValue("method"); RecordedThread t = e.getThread();
                m.merge((t == null ? "?" : ("" + t.getJavaName()).replaceAll("[0-9]+", "#")) + " | " + e.getString("reason") + "/" + e.getString("action") + "/" + e.getString("instruction") + " | " + (q == null ? "?" : q.getType().getName().replaceAll(".*\\.", "") + "." + q.getName()) + ":" + e.getInt("lineNumber"), 1, Integer::sum);
            }
        }
        System.out.println(n + " retours ; par seconde : " + String.join(" ", s.entrySet().stream().map(e -> e.getKey().substring(3) + "=" + e.getValue()).toList()));
        m.entrySet().stream().sorted((x, y) -> y.getValue() - x.getValue()).limit(14).forEach(e -> System.out.printf("%7d  %s%n", e.getValue(), e.getKey()));
    }
}
