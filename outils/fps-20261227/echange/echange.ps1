# 27/12 : petit essai d'affichage (45 s) : combien de temps l'echange d'image bloque le jeu, fenetre cachee ou visible, et si un fil a part l'evite. Ne prend jamais le focus, aucun son, ni clavier ni souris.
$O = $PSScriptRoot; $R = Split-Path (Split-Path (Split-Path $O -Parent) -Parent) -Parent
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; Add-Content "$O\journal-echange.txt" $l -Encoding UTF8; $l }
J 'DEBUT'
if (Get-Process javaw, java -ea SilentlyContinue | ? { $_.WorkingSet64 -gt 1GB }) { J 'ERREUR un gros java tourne deja'; exit 3 }
$java = $null
foreach ($f in "$R\instances\Atheria-test-beta\instance.cfg", "$env:APPDATA\PrismLauncher\prismlauncher.cfg") { if (-not $java -and (Test-Path $f)) { $m = Select-String -Path $f -Pattern '^JavaPath=(.+)$' | Select-Object -First 1; if ($m) { $p = $m.Matches[0].Groups[1].Value.Trim().Replace('/', '\'); if (Test-Path $p) { $java = $p } } } }
if (-not $java) { $java = Get-ChildItem "$env:APPDATA\PrismLauncher\java", "$env:APPDATA\ModrinthApp\meta\java_versions", 'C:\Program Files\Java', 'C:\Program Files\Eclipse Adoptium' -Recurse -Filter javaw.exe -ea SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName }
if (-not $java) { J 'ERREUR java introuvable'; exit 4 }
J ('java trouve : ' + ($java -replace [regex]::Escape($env:USERNAME), 'joueur'))
$cp = (@("$O\echange.jar") + @(Get-ChildItem "$O\lib" -Filter *.jar | % { $_.FullName })) -join ';'
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Fg{[StructLayout(LayoutKind.Sequential)]public struct LI{public uint n;public uint t;}[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern bool GetLastInputInfo(ref LI l);public static double Repos(){LI l=new LI();l.n=8;GetLastInputInfo(ref l);return unchecked((uint)Environment.TickCount-l.t)/1000.0;}}'
# un essai : les numeros demandes ; arrete des que le joueur touche a son PC si la fenetre est visible
function Essai($n, $fichier, [bool]$visible) {
  $fg = [Fg]::GetForegroundWindow(); $pris = 0
  $p = Start-Process $java -ArgumentList @('-Xmx256m', '-cp', "`"$cp`"", 'Echange', "`"$O\$fichier`"", '2.5', $n) -WorkingDirectory $O -PassThru -RedirectStandardError "$O\erreurs-$fichier"
  $t0 = Get-Date
  try {
    while (-not $p.HasExited -and ((Get-Date) - $t0).TotalSeconds -lt 90) {
      $x = [Fg]::GetForegroundWindow(); if ($x -ne $fg) { $p.Refresh(); if ($p.MainWindowHandle -eq $x) { $pris++ } }
      if ($visible -and [Fg]::Repos() -lt 0.7) { J 'le PC est utilise : essai visible arrete'; break }
      Start-Sleep -Milliseconds 150 }
  } finally { if (-not $p.HasExited) { Stop-Process -Id $p.Id -Force } }
  J "$fichier : focus pris $pris fois"
  Get-Content "$O\$fichier" -Encoding UTF8 -ea SilentlyContinue | % { J $_ }
}
Essai '1,2,14,12' 'resultat-cache.txt' $false
$fin = (Get-Date).AddMinutes(10); while ([Fg]::Repos() -lt 60 -and (Get-Date) -lt $fin) { Start-Sleep -Seconds 2 }
if ([Fg]::Repos() -ge 60) { Essai '1,2,3,4,5,6,7,8,9,10,11,13,15' 'resultat-visible.txt' $true } else { J 'PC utilise : essais visibles non faits' }
J 'FIN_ECHANGE'
