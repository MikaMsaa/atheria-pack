Add-Type @"
using System; using System.Runtime.InteropServices;
public static class Disc {
  [StructLayout(LayoutKind.Sequential)] struct LII { public uint cbSize; public uint dwTime; }
  [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LII p);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr h, int c);
  public static int Inactif() { LII l = new LII(); l.cbSize = 8; if (!GetLastInputInfo(ref l)) return 0; return (int)(unchecked((uint)Environment.TickCount - l.dwTime) / 1000); }
}
"@
function Get-Inactivite { [Disc]::Inactif() }
