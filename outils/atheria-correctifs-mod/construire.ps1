# Atheria Correctifs 1.0.2 : reprend les classes de la 1.0.0 (dossier ancien\, sorties du jar publie) et ajoute ConteneurCalmeMixin.
# Quand les sources de la 1.0.0 seront la, les mettre dans src\ et retirer ancien\fr.
$ErrorActionPreference = 'Stop'
$Ici = Split-Path -Parent $MyInvocation.MyCommand.Path
$Root = Split-Path -Parent (Split-Path -Parent $Ici)
$Jdk = 'C:\Program Files\Java\jdk-21\bin'
$Lib = Join-Path $Root 'serveur\libraries'
$Prism = Join-Path $env:APPDATA 'PrismLauncher\libraries'
$Mods = Join-Path $Root 'instances\Atheria\minecraft\mods'
$Tmp = Join-Path $env:TEMP "atheria-correctifs-$([guid]::NewGuid())"
$cp = @()
$cp += Join-Path $Prism 'net\neoforged\neoforge\21.1.265\neoforge-21.1.265-client.jar'
$cp += Join-Path $Prism 'net\minecraft\client\1.21.1-20240808.144430\client-1.21.1-20240808.144430-srg.jar'
$cp += Join-Path $Lib 'net\neoforged\neoforge\21.1.265\neoforge-21.1.265-universal.jar'
$cp += (Get-ChildItem $Lib -Recurse -Filter *.jar | Where-Object { $_.FullName -notmatch '\\net\\minecraft\\|\\net\\neoforged\\neoforge\\' }).FullName
$cp += (Get-ChildItem $Mods -Filter 'create-1.21.1-*.jar').FullName
$cp += (Get-ChildItem $Mods -Filter 'createdeco-*.jar').FullName
$cp += (Get-ChildItem $Mods -Filter 'Immersive Vehicles-*.jar').FullName
$sources = (Get-ChildItem (Join-Path $Ici 'src') -Recurse -Filter *.java).FullName
New-Item -ItemType Directory -Force $Tmp | Out-Null
Copy-Item (Join-Path $Ici 'ancien\*') $Tmp -Recurse -Force
Remove-Item (Join-Path $Tmp 'META-INF\MANIFEST.MF') -Force
$ErrorActionPreference = 'Continue'
& "$Jdk\javac.exe" --release 21 -encoding UTF-8 -proc:none -nowarn -Xmaxerrs 30 -cp ($cp -join ';') -d $Tmp $sources 2>&1 | ForEach-Object { "$_" }
$code = $LASTEXITCODE
$ErrorActionPreference = 'Stop'
if ($code -ne 0) { throw "javac a echoue (code $code)" }
$u8 = New-Object Text.UTF8Encoding $false
$mj = Join-Path $Tmp 'atheria_correctifs.mixins.json'
[IO.File]::WriteAllText($mj, [IO.File]::ReadAllText($mj).Replace('"mixins": ["FirstAidReloadMixin"]', '"mixins": ["FirstAidReloadMixin", "ConteneurCalmeMixin", "TronconTiqueursAcces", "VehiculesEndormisMixin", "HordeConnexionMixin"],
  "client": ["HudVehiculeMixin", "RenduVehiculesMixin"]'), $u8)
$mt = Join-Path $Tmp 'META-INF\neoforge.mods.toml'
$tx = [IO.File]::ReadAllText($mt).Replace('version = "1.0.0"', 'version = "1.0.5"'); $tx = [regex]::Replace($tx, 'joueurs\)\.', 'joueurs ; Create Deco : les conteneurs maritimes, une fois en place, sortent de la liste des blocs actifs ; Immersive Vehicles : les vehicules gares loin de tout joueur dorment ; « Health » du tableau de conduite traduit ; vehicules hors de vue non dessines).')
[IO.File]::WriteAllText($mt, $tx, $u8)
$manifest = Join-Path $env:TEMP "atheria-correctifs-manifest-$([guid]::NewGuid()).txt"
[IO.File]::WriteAllText($manifest, "Implementation-Version: 1.0.5`nFMLModType: MOD`n")
$Out = Join-Path $Ici 'atheria_correctifs-1.0.5.jar'
& "$Jdk\jar.exe" --create --file $Out --manifest $manifest -C $Tmp .
if ($LASTEXITCODE -ne 0) { throw "jar a echoue (code $LASTEXITCODE)" }
Remove-Item $Tmp -Recurse -Force; Remove-Item $manifest -Force
Write-Host "Mod pret : $Out ($((Get-Item $Out).Length) octets)"
