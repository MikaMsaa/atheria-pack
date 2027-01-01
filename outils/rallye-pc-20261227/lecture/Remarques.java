import jdk.jfr.consumer.*; import java.nio.file.*; import java.time.*; import java.util.*;
/** java -Dstdout.encoding=UTF-8 Remarques.java <jeu.jfr> [ms] : pour chaque arrêt « Pause Remark » ou « Pause Cleanup » de plus de [ms] (100), ses étapes de 5 ms et plus, le code compilé, la mémoire du PC */
public class Remarques {
    record P(long de, long a, String nom, int niveau) {}
    static double ms(long ns) { return ns / 1e6; }
    static long ns(Instant i) { return i.getEpochSecond() * 1_000_000_000L + i.getNano(); }
    public static void main(String[] a) throws Exception {
        double seuil = a.length > 1 ? Double.parseDouble(a[1]) : 100;
        List<P> l = new ArrayList<>(); TreeMap<Long, String> memoire = new TreeMap<>(), code = new TreeMap<>(), classes = new TreeMap<>(); Map<Integer, String> raison = new HashMap<>(); Map<String, Integer> causes = new TreeMap<>(); int remarques = 0; double total = 0;
        try (RecordingFile f = new RecordingFile(Path.of(a[0]))) {
            while (f.hasMoreEvents()) {
                RecordedEvent e = f.readEvent(); String t = e.getEventType().getName(); long d = ns(e.getStartTime()), z = ns(e.getEndTime());
                switch (t) {
                    case "jdk.GCPhasePause" -> l.add(new P(d, z, e.getString("name"), 0));
                    case "jdk.GCPhasePauseLevel1" -> l.add(new P(d, z, e.getString("name"), 1));
                    case "jdk.GCPhasePauseLevel2" -> l.add(new P(d, z, e.getString("name"), 2));
                    case "jdk.GCPhasePauseLevel3" -> l.add(new P(d, z, e.getString("name"), 3));
                    case "jdk.GarbageCollection" -> { if (e.getString("name").contains("Old")) causes.merge(e.getString("cause"), 1, Integer::sum); }
                    case "jdk.PhysicalMemory" -> memoire.put(d, String.format("PC %d/%d Mo", e.getLong("usedSize") >> 20, e.getLong("totalSize") >> 20));
                    case "jdk.CodeCacheStatistics" -> code.merge(d / 1_000_000_000L * 1_000_000_000L, e.getString("codeBlobType").replaceAll("CodeHeap |'", "") + " libre " + (e.getLong("unallocatedCapacity") >> 20) + " Mo, " + e.getInt("methodCount") + " méthodes", (x, y) -> x + " ; " + y);
                    case "jdk.ClassLoadingStatistics" -> classes.put(d, e.getLong("loadedClassCount") + " classes chargées, " + e.getLong("unloadedClassCount") + " déchargées");
                    default -> { }
                }
            }
        }
        l.sort(Comparator.comparingLong(P::de));
        for (P p : l) {
            if (p.niveau != 0 || !(p.nom.contains("Remark") || p.nom.contains("Cleanup"))) continue;
            if (p.nom.contains("Remark")) { remarques++; total += ms(p.a - p.de); }
            if (ms(p.a - p.de) < seuil) continue;
            StringBuilder s = new StringBuilder();
            for (P q : l) if (q.niveau > 0 && q.de >= p.de && q.a <= p.a + 1000 && ms(q.a - q.de) >= 5) s.append("  ").append(">".repeat(q.niveau)).append(' ').append(q.nom.trim()).append(' ').append(Math.round(ms(q.a - q.de)));
            var m = memoire.floorEntry(p.de); var c = code.floorEntry(p.de); var k = classes.floorEntry(p.de);
            System.out.printf("%s %s %.0f ms |%s | %s | %s | %s%n", LocalTime.ofInstant(Instant.ofEpochSecond(0, p.de), ZoneId.systemDefault()), p.nom, ms(p.a - p.de), s, m == null ? "" : m.getValue(), c == null ? "" : c.getValue(), k == null ? "" : k.getValue());
        }
        System.out.printf("%d arrêts Remark, %.0f ms en moyenne ; nettoyages de fond par raison : %s%n", remarques, total / Math.max(1, remarques), causes);
    }
}
