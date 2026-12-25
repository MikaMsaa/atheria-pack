import java.io.*; import java.util.zip.*; import org.objectweb.asm.*;
/** Copie d'un jar où chaque appel System.nanoTime/currentTimeMillis de com.tacz passe par l'horloge de tournage. */
public class Patch {
    static int n, c;
    public static void main(String[] a) throws Exception {
        try (ZipFile in = new ZipFile(a[0]); ZipOutputStream out = new ZipOutputStream(new FileOutputStream(a[1]))) {
            for (var e : java.util.Collections.list(in.entries())) {
                byte[] b = in.getInputStream(e).readAllBytes();
                if (e.getName().startsWith("com/tacz/") && e.getName().endsWith(".class")) {
                    int avant = n; ClassReader r = new ClassReader(b); ClassWriter w = new ClassWriter(0);
                    r.accept(new ClassVisitor(Opcodes.ASM9, w) {
                        public MethodVisitor visitMethod(int ac, String nm, String d, String s, String[] x) {
                            return new MethodVisitor(Opcodes.ASM9, super.visitMethod(ac, nm, d, s, x)) {
                                public void visitMethodInsn(int op, String o, String m, String ds, boolean i) {
                                    if (o.equals("java/lang/System") && (m.equals("nanoTime") || m.equals("currentTimeMillis"))) { n++; o = "fr/atheria/horloge/Horloge"; m = m.equals("nanoTime") ? "nanos" : "millis"; }
                                    super.visitMethodInsn(op, o, m, ds, i);
                                } }; } }, 0);
                    if (n > avant) { b = w.toByteArray(); c++; }
                }
                ZipEntry z = new ZipEntry(e.getName()); z.setTime(e.getTime());
                if (e.getMethod() == ZipEntry.STORED) { z.setMethod(ZipEntry.STORED); z.setSize(b.length); z.setCompressedSize(b.length); CRC32 k = new CRC32(); k.update(b); z.setCrc(k.getValue()); }
                out.putNextEntry(z); out.write(b); out.closeEntry();
            } }
        System.out.println(n + " appels dans " + c + " classes");
    }
}
