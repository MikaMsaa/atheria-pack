# fils-java.ps1 : lecture seule. Nom, priorite et temps de processeur des fils natifs du jeu en cours (celui de l'essai), pour savoir comment reconnaitre le compilateur de Java
param([string]$Sortie = "$PSScriptRoot\fils-java.txt")
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class Fils {
  [DllImport("kernel32.dll")] static extern IntPtr OpenThread(uint a, bool b, uint id);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll")] static extern int GetThreadPriority(IntPtr h);
  [DllImport("kernel32.dll")] static extern int GetThreadDescription(IntPtr h, out IntPtr p);
  [DllImport("kernel32.dll")] static extern IntPtr LocalFree(IntPtr p);
  public static string Lire(uint id) {
    string s = "";
    foreach (uint droit in new uint[] { 0x0800, 0x0820, 0x0040 }) {
      IntPtr h = OpenThread(droit, false, id);
      if (h == IntPtr.Zero) { s += droit.ToString("x") + ":refus(" + Marshal.GetLastWin32Error() + ") "; continue; }
      IntPtr p; int hr = GetThreadDescription(h, out p); string n = p == IntPtr.Zero ? "nul" : Marshal.PtrToStringUni(p); if (p != IntPtr.Zero) LocalFree(p);
      s += droit.ToString("x") + ":prio=" + GetThreadPriority(h) + ",hr=" + hr.ToString("x") + ",nom=[" + n + "] "; CloseHandle(h);
    }
    return s;
  }
}
'@
$j = Get-Process javaw -ErrorAction SilentlyContinue | Sort-Object WorkingSet64 -Descending | Select-Object -First 1
if (-not $j) { "aucun jeu en cours" | Out-File $Sortie -Encoding utf8; exit 0 }
$l = foreach ($t in $j.Threads) { $c = 0; try { $c = [int]$t.TotalProcessorTime.TotalMilliseconds } catch {}; [pscustomobject]@{ id = $t.Id; base = $t.BasePriority; ms = $c; quoi = [Fils]::Lire([uint32]$t.Id) } }
"PID $($j.Id), $($j.Threads.Count) fils, $(Get-Date -Format HH:mm:ss)" | Out-File $Sortie -Encoding utf8
$l | Sort-Object ms -Descending | Select-Object -First 45 | ForEach-Object { "$($_.id);base=$($_.base);ms=$($_.ms);$($_.quoi)" } | Out-File $Sortie -Encoding utf8 -Append
