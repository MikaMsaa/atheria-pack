import java.nio.file.*;
import java.time.*;
import java.util.*;
import java.util.regex.*;
import jdk.jfr.consumer.*;

/**
 * java Figees.java jeu.jfr journal.txt [ms, 300 par défaut] : pour chaque image figée du journal (« lentes fin:durée »), ce qui se passait :
 * arrêts de Java, demandes qui les ont causés, attentes et travail du fil des images, mémoire et processeur du PC.
 */
public class Figees {
    record Image(long de, long a) {}

    static String court(RecordedFrame x) {
        return x.getMethod().getType().getName().replaceAll("^.*\\.", "") + "." + x.getMethod().getName();
    }

    static String pile(RecordedEvent e, int n) {
        StringBuilder b = new StringBuilder();
        if (e.getStackTrace() != null) for (RecordedFrame x : e.getStackTrace().getFrames()) { if (n-- == 0) break; b.append(b.isEmpty() ? "" : " < ").append(court(x)); }
        return b.toString();
    }

    public static void main(String[] a) throws Exception {
        long mini = a.length > 2 ? Long.parseLong(a[2]) : 300;
        List<Image> images = new ArrayList<>();
        for (String l : Files.readAllLines(Path.of(a[1]), java.nio.charset.StandardCharsets.ISO_8859_1)) if (l.contains("lentes ")) {
            Matcher m = Pattern.compile("(\\d{13}):(\\d+)").matcher(l);
            while (m.find()) if (Long.parseLong(m.group(2)) >= mini) images.add(new Image(Long.parseLong(m.group(1)) - Long.parseLong(m.group(2)), Long.parseLong(m.group(1))));
        }
        List<TreeMap<String, Long>> faits = new ArrayList<>();
        List<String> machine = new ArrayList<>();
        for (Image i : images) { faits.add(new TreeMap<>()); machine.add(""); }
        try (RecordingFile f = new RecordingFile(Path.of(a[0]))) {
            while (f.hasMoreEvents()) {
                RecordedEvent e = f.readEvent();
                long de = e.getStartTime().toEpochMilli(), fin = e.getEndTime().toEpochMilli();
                String y = e.getEventType().getName().replace("jdk.", "");
                for (int k = 0; k < images.size(); k++) {
                    Image i = images.get(k);
                    if (y.equals("CPULoad") && Math.abs(de - i.a) < 1500) machine.set(k, machine.get(k) + String.format(" | PC occupé %.0f %%, dont le jeu %.0f", 100 * e.getFloat("machineTotal"), 100 * (e.getFloat("jvmUser") + e.getFloat("jvmSystem"))));
                    if (y.equals("PhysicalMemory") && Math.abs(de - i.a) < 6000) machine.set(k, machine.get(k) + String.format(" | mémoire du PC %d Mo sur %d", e.getLong("usedSize") >> 20, e.getLong("totalSize") >> 20));
                    if (y.equals("GCHeapSummary") && de >= i.de - 200 && de <= i.a + 200) machine.set(k, machine.get(k) + " | jeu, " + e.getString("when") + " : " + (e.getLong("heapUsed") >> 20) + " Mo");
                    if (fin < i.de || de > i.a) continue;
                    long ms = Math.min(fin, i.a) - Math.max(de, i.de);
                    String nom = e.hasField("sampledThread") ? (e.getThread("sampledThread") == null ? "" : String.valueOf(e.getThread("sampledThread").getJavaName())) : e.getThread() == null ? "" : String.valueOf(e.getThread().getJavaName());
                    String cle = switch (y) {
                        case "GarbageCollection" -> "NETTOYAGE " + e.getString("name") + ", raison : " + e.getString("cause") + ", arrêts en tout " + e.getDuration("sumOfPauses").toMillis() + " ms";
                        case "GCPhasePause" -> "arrêt de Java : " + e.getString("name");
                        case "ExecuteVMOperation" -> "opération de Java : " + e.getString("operation");
                        case "SafepointBegin" -> "Java attend que tous ses fils s'arrêtent";
                        case "SystemGC" -> "DEMANDE de nettoyage complet : " + pile(e, 6);
                        case "ExecutionSample" -> nom.equals("Render thread") ? "fil des images, Java : " + pile(e, 3) : null;
                        case "NativeMethodSample" -> nom.equals("Render thread") ? "fil des images, natif : " + pile(e, 3) : null;
                        case "JavaMonitorEnter", "JavaMonitorWait", "ThreadPark", "ThreadSleep", "FileRead", "FileWrite", "SocketRead" -> nom.equals("Render thread") ? "fil des images attend (" + y + ") : " + pile(e, 4) : null;
                        default -> null;
                    };
                    if (cle != null) faits.get(k).merge(cle, y.endsWith("Sample") ? 1L : Math.max(1, ms), Long::sum);
                }
            }
        }
        for (int k = 0; k < images.size(); k++) {
            Image i = images.get(k);
            System.out.println("== " + Instant.ofEpochMilli(i.de).atZone(ZoneId.of("Indian/Reunion")).toLocalTime() + ", figée " + (i.a - i.de) + " ms" + machine.get(k));
            faits.get(k).entrySet().stream().sorted((x, z) -> Long.compare(z.getValue() * (z.getKey().startsWith("fil des images,") ? 1 : 1000), x.getValue() * (x.getKey().startsWith("fil des images,") ? 1 : 1000))).limit(14)
                .forEach(x -> System.out.println("   " + x.getValue() + (x.getKey().startsWith("fil des images,") ? " relevés " : " ms ") + x.getKey()));
        }
    }
}
