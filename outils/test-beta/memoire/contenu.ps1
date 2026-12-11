# Nature du contenu des plus grosses reservations privees d'un processus (lecture seule) : pour chacune, des echantillons de 4 Ko
# repartis dans la partie engagee, classes en zeros / pixels RGBA / flottants / pointeurs / texte, avec quelques chaines lisibles.
param([int]$ProcId, [int]$Nb = 14, [int]$Ech = 48, [long]$MinMo = 48)
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices; using System.Collections.Generic; using System.Text;
public class VC {
  [StructLayout(LayoutKind.Sequential)] public struct MBI { public IntPtr BaseAddress; public IntPtr AllocationBase; public uint AllocationProtect; public ushort PartitionId; public IntPtr RegionSize; public uint State; public uint Protect; public uint Type; }
  [DllImport("kernel32.dll")] public static extern IntPtr OpenProcess(uint a, bool b, int pid);
  [DllImport("kernel32.dll")] public static extern IntPtr VirtualQueryEx(IntPtr h, IntPtr addr, out MBI m, IntPtr len);
  [DllImport("kernel32.dll")] public static extern bool ReadProcessMemory(IntPtr h, IntPtr addr, byte[] buf, IntPtr n, out IntPtr lu);
  [DllImport("kernel32.dll")] public static extern bool CloseHandle(IntPtr h);
  public static string Run(int pid, int nb, int ech, long minMo) {
    IntPtr h = OpenProcess(0x0410, false, pid); if (h == IntPtr.Zero) return "ouverture impossible";
    long addr = 0; MBI m; var parBase = new Dictionary<long, List<long[]>>(); var tot = new Dictionary<long, long>();
    while (VirtualQueryEx(h, new IntPtr(addr), out m, new IntPtr(Marshal.SizeOf(typeof(MBI)))) != IntPtr.Zero) {
      long sz = m.RegionSize.ToInt64(); if (sz <= 0) break;
      if (m.State == 0x1000 && m.Type == 0x20000 && (m.Protect & 0x101) == 0) { long b = m.AllocationBase.ToInt64(); if (!parBase.ContainsKey(b)) { parBase[b] = new List<long[]>(); tot[b] = 0; } parBase[b].Add(new long[]{ m.BaseAddress.ToInt64(), sz }); tot[b] += sz; }
      addr = m.BaseAddress.ToInt64() + sz; if (addr <= 0) break;
    }
    var gros = new List<KeyValuePair<long,long>>(tot); gros.Sort((a,b) => b.Value.CompareTo(a.Value));
    var sb = new StringBuilder(); var buf = new byte[4096]; var rnd = new Random(7);
    // total par classe de taille, pondere par la nature dominante de chaque reservation
    var cumul = new Dictionary<string,long>();
    int vus = 0;
    foreach (var kv in gros) {
      if (kv.Value < (minMo << 20)) break;
      if (kv.Value > (4L << 30)) { sb.AppendFormat("base {0:X} : {1} Mo (tas Java, ignore)\n", kv.Key, kv.Value >> 20); continue; }
      long zeros = 0, px = 0, fl = 0, ptr = 0, txt = 0, lus = 0; var chaines = new List<string>(); int pagesVides = 0, pages = 0;
      var morceaux = parBase[kv.Key];
      for (int e = 0; e < ech; e++) {
        long cible = (long)(rnd.NextDouble() * kv.Value); long a = 0;
        foreach (var mo in morceaux) { if (cible < mo[1]) { a = mo[0] + (cible & ~4095L); break; } cible -= mo[1]; }
        if (a == 0) continue; IntPtr n;
        if (!ReadProcessMemory(h, new IntPtr(a), buf, new IntPtr(4096), out n) || n.ToInt64() < 4096) continue;
        pages++; lus += 4096; long z = 0;
        for (int i = 0; i < 4096; i++) if (buf[i] == 0) z++;
        zeros += z; if (z == 4096) { pagesVides++; continue; }
        for (int i = 0; i + 4 <= 4096; i += 4) {
          if (buf[i+3] == 0xFF && (buf[i] | buf[i+1] | buf[i+2]) != 0) px += 4;
          uint u = BitConverter.ToUInt32(buf, i); uint ex = (u >> 23) & 0xFF; if (u != 0 && ex >= 100 && ex <= 150 && buf[i+3] != 0xFF) fl += 4;
        }
        for (int i = 0; i + 8 <= 4096; i += 8) { ulong q = BitConverter.ToUInt64(buf, i); if (q > 0x10000000000UL && q < 0x7FFFFFFFFFFFUL) ptr += 8; }
        int deb = -1;
        for (int i = 0; i <= 4096; i++) {
          bool ok = i < 4096 && buf[i] >= 32 && buf[i] < 127;
          if (ok) { if (deb < 0) deb = i; txt++; } else { if (deb >= 0 && i - deb >= 10 && chaines.Count < 6) chaines.Add(Encoding.ASCII.GetString(buf, deb, Math.Min(i - deb, 70))); deb = -1; }
        }
      }
      if (lus == 0) { sb.AppendFormat("base {0:X} : {1} Mo, illisible\n", kv.Key, kv.Value >> 20); continue; }
      string nature = pagesVides * 2 > pages ? "vide" : (px * 3 > lus ? "pixels" : (fl * 3 > lus ? "flottants" : (ptr * 4 > lus ? "pointeurs" : (txt * 2 > lus ? "texte" : "mixte"))));
      if (!cumul.ContainsKey(nature)) cumul[nature] = 0; cumul[nature] += kv.Value;
      sb.AppendFormat("base {0:X} : {1} Mo en {2} morceaux ; {3} ; pages vides {4}/{5} ; zeros {6}% pixels {7}% flottants {8}% pointeurs {9}% texte {10}%\n", kv.Key, kv.Value >> 20, morceaux.Count, nature, pagesVides, pages, zeros * 100 / lus, px * 100 / lus, fl * 100 / lus, ptr * 100 / lus, txt * 100 / lus);
      if (vus < nb) foreach (var c in chaines) sb.AppendFormat("      \"{0}\"\n", c);
      vus++;
    }
    sb.Append("CUMUL par nature (reservations >= " + minMo + " Mo) :");
    foreach (var kv in cumul) sb.AppendFormat(" {0}={1} Mo", kv.Key, kv.Value >> 20);
    sb.Append("\n");
    CloseHandle(h); return sb.ToString();
  }
}
'@
[VC]::Run($ProcId, $Nb, $Ech, $MinMo)
