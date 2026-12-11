# Atheria hud : compilation sur le PC sans Gradle (sources de la bibliotheque du projet + correctifs du test beta du 04/12).
$ErrorActionPreference = 'Stop'
$Ici = Split-Path -Parent $MyInvocation.MyCommand.Path
$Root = Split-Path -Parent (Split-Path -Parent $Ici)
$Jdk = 'C:\Program Files\Java\jdk-21\bin'
$Lib = Join-Path $Root 'serveur\libraries'
$Prism = Join-Path $env:APPDATA 'PrismLauncher\libraries'
$Mods = Join-Path $Root 'instances\Atheria\minecraft\mods'
$V = ([regex]::Match([IO.File]::ReadAllText("$Ici\ressources\META-INF\neoforge.mods.toml"), '(?m)^version\s*=\s*"([^"]+)"')).Groups[1].Value
$Tmp = Join-Path $env:TEMP "atheria-hud-$([guid]::NewGuid())"
$cp = @()
$cp += Join-Path $Prism 'net\neoforged\neoforge\21.1.265\neoforge-21.1.265-client.jar'
$cp += Join-Path $Prism 'net\minecraft\client\1.21.1-20240808.144430\client-1.21.1-20240808.144430-srg.jar'
$cp += Join-Path $Lib 'net\neoforged\neoforge\21.1.265\neoforge-21.1.265-universal.jar'
$cp += (Get-ChildItem $Lib -Recurse -Filter *.jar | Where-Object { $_.FullName -notmatch '\\net\\minecraft\\|\\net\\neoforged\\neoforge\\' }).FullName
$cp += (Get-ChildItem $Prism -Recurse -Filter *.jar | Where-Object { $_.FullName -match '\\org\\lwjgl\\|\\com\\mojang\\|\\org\\joml\\|\\it\\unimi\\|\\com\\google\\' -and $_.Name -notmatch 'natives' }).FullName
$cp += (Get-ChildItem $Mods | Where-Object { $_.Name -match '^Jade-1.21.1-NeoForge|^Immersive Vehicles-|^ftb-quests-neoforge|^ftb-library-neoforge|^ftb-teams-neoforge|^xaerominimap-|^xaeroworldmap-' }).FullName
$sources = (Get-ChildItem (Join-Path $Ici 'src') -Recurse -Filter *.java).FullName
New-Item -ItemType Directory -Force $Tmp | Out-Null
$ErrorActionPreference = 'Continue'
& "$Jdk\javac.exe" --release 21 -encoding UTF-8 -proc:none -nowarn -Xmaxerrs 30 -cp ($cp -join ';') -d $Tmp $sources 2>&1 | ForEach-Object { "$_" }
$code = $LASTEXITCODE
$ErrorActionPreference = 'Stop'
if ($code -ne 0) { throw "javac a echoue (code $code)" }
Copy-Item (Join-Path $Ici 'ressources\*') $Tmp -Recurse -Force
$manifest = Join-Path $env:TEMP "atheria-hud-manifest-$([guid]::NewGuid()).txt"
[IO.File]::WriteAllText($manifest, "Implementation-Version: $V`nFMLModType: MOD`n")
$Out = Join-Path $Ici "atheria_hud-$V.jar"
& "$Jdk\jar.exe" --create --file $Out --manifest $manifest -C $Tmp .
if ($LASTEXITCODE -ne 0) { throw "jar a echoue (code $LASTEXITCODE)" }
Write-Host "Mod pret : $Out ($((Get-Item $Out).Length) octets) ; classes dans $Tmp"
