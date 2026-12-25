# Construit atheria_correctifs-1.0.13.jar et atheria_hud-1.1.31.jar dans construits\ : jar de la copie en 1.1.44 + fichiers de patch2.zip
# par-dessus (memes chemins). Extrait aussi patch2.zip\fichiers\ dans construits\fichiers. Les jars de la copie ne sont pas touches.
$ErrorActionPreference = 'Stop'
$Dir = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\essai-fps-2212'; $Mods = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\instances\Atheria-fps-2312\minecraft\mods'
$Cs = "$Dir\construits"; New-Item -ItemType Directory -Force $Cs | Out-Null
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
if ((Get-FileHash "$Dir\patch2.zip" -Algorithm MD5).Hash -ne 'B7EB9EF6C0126359D4F26298D7AB0750') { throw 'md5 de patch2.zip faux' }
$zp = [IO.Compression.ZipFile]::OpenRead("$Dir\patch2.zip")
function Lire($e) { $s = $e.Open(); $m = New-Object IO.MemoryStream; $s.CopyTo($m); $s.Close(); , $m.ToArray() }
foreach ($e in $zp.Entries) { if ($e.FullName -like 'fichiers/*' -and $e.Name) { $d = Join-Path $Cs ($e.FullName -replace '/', '\'); New-Item -ItemType Directory -Force (Split-Path $d) | Out-Null; [IO.File]::WriteAllBytes($d, (Lire $e)) } }
foreach ($c in @(@('correctifs', 'atheria_correctifs-*.jar', 'atheria_correctifs-1.0.13.jar'), @('hud', 'atheria_hud-*.jar', 'atheria_hud-1.1.31.jar'))) {
  $base = @(Get-ChildItem "$Mods\$($c[1])"); if ($base.Count -ne 1) { throw "$($c[1]) : $($base.Count) jars dans la copie" }
  $sortie = "$Cs\$($c[2])"; Copy-Item $base[0].FullName $sortie -Force
  $z = [IO.Compression.ZipFile]::Open($sortie, 'Update'); $n = 0
  foreach ($e in $zp.Entries) {
    if (-not $e.FullName.StartsWith("$($c[0])/") -or -not $e.Name) { continue }
    $chemin = $e.FullName.Substring($c[0].Length + 1); $vieux = $z.GetEntry($chemin); if ($vieux) { $vieux.Delete() }
    $ne = $z.CreateEntry($chemin); $w = $ne.Open(); $b = Lire $e; $w.Write($b, 0, $b.Length); $w.Close(); $n++
  }
  $z.Dispose()
  # controle : version, et chaque mixin declare existe dans le jar
  $z = [IO.Compression.ZipFile]::OpenRead($sortie); $noms = @($z.Entries | ForEach-Object FullName)
  $toml = (New-Object IO.StreamReader($z.GetEntry('META-INF/neoforge.mods.toml').Open())).ReadToEnd()
  $manque = @()
  foreach ($mj in @($noms | Where-Object { $_ -match '\.mixins\.json$' })) {
    $js = (New-Object IO.StreamReader($z.GetEntry($mj).Open())).ReadToEnd() | ConvertFrom-Json
    foreach ($cl in @($js.mixins) + @($js.client) + @($js.server)) { if ($cl -and $noms -notcontains (($js.package -replace '\.', '/') + "/$cl.class")) { $manque += $cl } }
  }
  $z.Dispose()
  "$($c[2]) : base $($base[0].Name), $n fichiers du patch, version $([regex]::Match($toml, 'version\s*=\s*"([^"]+)"').Groups[1].Value), mixins manquants : $(if ($manque) { $manque -join ', ' } else { 'aucun' })"
}
$zp.Dispose()
