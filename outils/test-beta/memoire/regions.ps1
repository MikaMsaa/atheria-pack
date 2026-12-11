# Carte memoire d'un processus (lecture seule) : memoire engagee par type et plus grosses reservations.
param([int]$ProcId)
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices; using System.Collections.Generic;
public class VQ {
  [StructLayout(LayoutKind.Sequential)] public struct MBI { public IntPtr BaseAddress; public IntPtr AllocationBase; public uint AllocationProtect; public ushort PartitionId; public IntPtr RegionSize; public uint State; public uint Protect; public uint Type; }
  [DllImport("kernel32.dll")] public static extern IntPtr OpenProcess(uint a, bool b, int pid);
  [DllImport("kernel32.dll")] public static extern IntPtr VirtualQueryEx(IntPtr h, IntPtr addr, out MBI m, IntPtr len);
  [DllImport("kernel32.dll")] public static extern bool CloseHandle(IntPtr h);
  [DllImport("psapi.dll", CharSet=CharSet.Unicode)] public static extern uint GetMappedFileName(IntPtr h, IntPtr addr, System.Text.StringBuilder sb, uint n);
  public static string Run(int pid) {
    IntPtr h = OpenProcess(0x0410, false, pid); if (h == IntPtr.Zero) return "ouverture impossible";
    long addr = 0; MBI m; var parBase = new Dictionary<long, long[]>(); long priv = 0, map = 0, img = 0, reserve = 0;
    var tailles = new SortedDictionary<long,long[]>();
    while (VirtualQueryEx(h, new IntPtr(addr), out m, new IntPtr(Marshal.SizeOf(typeof(MBI)))) != IntPtr.Zero) {
      long sz = m.RegionSize.ToInt64(); if (sz <= 0) break;
      if (m.State == 0x1000) {
        if (m.Type == 0x20000) { priv += sz; long b = m.AllocationBase.ToInt64(); if (!parBase.ContainsKey(b)) parBase[b] = new long[]{0,0}; parBase[b][0] += sz; }
        else if (m.Type == 0x40000) map += sz; else if (m.Type == 0x1000000) img += sz;
      } else if (m.State == 0x2000) { reserve += sz; if (m.Type == 0x20000) { long b = m.AllocationBase.ToInt64(); if (!parBase.ContainsKey(b)) parBase[b] = new long[]{0,0}; parBase[b][1] += sz; } }
      addr = m.BaseAddress.ToInt64() + sz; if (addr <= 0) break;
    }
    var sb = new System.Text.StringBuilder();
    sb.AppendFormat("engage prive {0} Mo ; mappe {1} Mo ; images {2} Mo ; reserve non engage {3} Mo ; {4} reservations privees\n", priv>>20, map>>20, img>>20, reserve>>20, parBase.Count);
    // classes de taille (memoire engagee par reservation)
    long[] bornes = {1<<20, 4<<20, 16<<20, 64<<20, 256<<20, 1L<<30, 1L<<40}; string[] noms = {"<1 Mo","1-4 Mo","4-16 Mo","16-64 Mo","64-256 Mo","256 Mo-1 Go",">1 Go"};
    long[] som = new long[7]; long[] nb = new long[7];
    var gros = new List<KeyValuePair<long,long[]>>();
    foreach (var kv in parBase) { long c = kv.Value[0]; for (int i = 0; i < 7; i++) if (c < bornes[i]) { som[i] += c; nb[i]++; break; } gros.Add(kv); }
    for (int i = 0; i < 7; i++) sb.AppendFormat("  reservations {0} : {1} pour {2} Mo engages\n", noms[i], nb[i], som[i]>>20);
    gros.Sort((a,b) => b.Value[0].CompareTo(a.Value[0]));
    for (int i = 0; i < Math.Min(14, gros.Count); i++) sb.AppendFormat("  base {0:X} : engage {1} Mo, reserve en plus {2} Mo\n", gros[i].Key, gros[i].Value[0]>>20, gros[i].Value[1]>>20);
    CloseHandle(h); return sb.ToString();
  }
}
'@
[VQ]::Run($ProcId)
