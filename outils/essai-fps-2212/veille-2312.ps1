# Veille de la file PC pendant la chaine du 23/12 (lecture seule, sauf la mise en pause).
# Sort des que :
#   0 = un travail vient de finir (nouveau resultat dans fini\) ou un travail des fils -Annoncer vient de partir ;
#   3 = un Minecraft que la file n'a pas lance est ouvert (celui de Mika) : la file est mise en pause AVANT de sortir
#       (travaux en attente ranges dans attente-en-pause-<date>\, rien n'est supprime) ; si la RAM libre est sous -RamMin,
#       le travail en cours recoit une demande d'arret (fichier .annuler, fermeture propre par son propre script) ;
#   2 = delai -MaxMin passe ; 4 = file vide (plus rien en attente ni en cours).
# Ne ferme jamais un programme lui-meme.
param([int]$MaxMin = 45, [string[]]$Annoncer = @('sortie', 'carte'), [int]$RamMin = 2500, [int]$Pas = 10)
$ErrorActionPreference = 'Continue'
$Fp = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\file-pc'
$Jrn = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\essai-fps-2212\passes\veille-2312.txt'
function J($t) { $l = "$(Get-Date -Format 'HH:mm:ss') $t"; try { Add-Content -Path $Jrn -Value $l -Encoding UTF8 } catch {}; Write-Output $l }
function Libre { [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1KB) }
$debut = Get-Date
$vusFini = @{}; foreach ($f in @(Get-ChildItem "$Fp\fini" -Filter '*.resultat.json')) { $vusFini[$f.Name] = 1 }
$vusCours = @{}; foreach ($f in @(Get-ChildItem "$Fp\en-cours" -Filter '*.json')) { $vusCours[$f.Name] = 1 }
$suspect = 0; $videDepuis = $null
J "veille demarree (max $MaxMin min) ; en cours : $(($vusCours.Keys) -join ', ')"
while ($true) {
  Start-Sleep -Seconds $Pas
  # 1) Minecraft etranger a la file
  $lp = 0; try { $lp = [int]([regex]::Match((Get-Content "$Fp\lanceur.pid" -Raw), '\d+').Value) } catch {}
  $tous = @(Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, Name, CommandLine, WorkingSetSize)
  $ids = @($lp); for ($k = 0; $k -lt 8; $k++) { $ids += @($tous | Where-Object { $ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId } | ForEach-Object { $_.ProcessId }) }
  $jeux = @($tous | Where-Object { $_.Name -match '^javaw?\.exe$' -and $_.CommandLine -match 'minecraft|neoforge|ModrinthApp|fml' })
  $etr = @($jeux | Where-Object { $ids -notcontains $_.ProcessId })
  if ($etr.Count) { $suspect++ } else { $suspect = 0 }
  if ($suspect -ge 2) {
    $lib = Libre
    J "MINECRAFT HORS FILE : $(($etr | ForEach-Object { "PID $($_.ProcessId) $([int]($_.WorkingSetSize/1MB)) Mo $(if ($_.CommandLine -match 'ModrinthApp') { '(Modrinth)' } elseif ($_.CommandLine -match 'instances\\([^\\]+)') { "(instance $($Matches[1]))" })" }) -join ' ; ') ; RAM libre $lib Mo"
    $att = @(Get-ChildItem "$Fp\attente" -Filter '*.json')
    if ($att.Count) { $pz = "$Fp\attente-en-pause-$(Get-Date -Format 'yyyyMMdd-HHmm')"; New-Item -ItemType Directory -Force $pz | Out-Null; foreach ($a in $att) { Move-Item $a.FullName $pz }; J "PAUSE : $($att.Count) travaux ranges dans $pz" } else { J 'PAUSE : rien en attente' }
    $cours = @(Get-ChildItem "$Fp\en-cours" -Filter '*.json')
    foreach ($c in $cours) { if ($lib -lt $RamMin) { Set-Content "$Fp\en-cours\$($c.BaseName).annuler" 'jeu de Mika ouvert : memoire' -Encoding ASCII; J "ARRET DEMANDE (RAM $lib < $RamMin) : $($c.BaseName)" } else { J "EN COURS LAISSE : $($c.BaseName) (RAM libre $lib Mo)" } }
    exit 3
  }
  # 2) travaux finis / partis
  $sortir = $false
  foreach ($f in @(Get-ChildItem "$Fp\fini" -Filter '*.resultat.json')) { if (-not $vusFini[$f.Name]) { $vusFini[$f.Name] = 1; try { $r = Get-Content $f.FullName -Raw | ConvertFrom-Json; J "FINI $($r.id) statut=$($r.statut) code=$($r.code) duree=$($r.duree_min) min $($r.raison)" } catch { J "FINI $($f.Name)" }; $sortir = $true } }
  $cours = @(Get-ChildItem "$Fp\en-cours" -Filter '*.json')
  foreach ($c in $cours) { if (-not $vusCours[$c.Name]) { $vusCours[$c.Name] = 1; J "DEPART $($c.BaseName)"; foreach ($a in $Annoncer) { if ($c.BaseName -match "^\d-\d{8}-\d{6}-$a-") { $sortir = $true } } } }
  if ($sortir) { J "en attente : $((Get-ChildItem "$Fp\attente" -Filter '*.json' | ForEach-Object BaseName) -join ', ')"; exit 0 }
  if (-not $cours.Count -and -not @(Get-ChildItem "$Fp\attente" -Filter '*.json').Count) { if (-not $videDepuis) { $videDepuis = Get-Date } elseif (((Get-Date) - $videDepuis).TotalSeconds -gt 60) { J 'file vide'; exit 4 } } else { $videDepuis = $null }
  if (((Get-Date) - $debut).TotalMinutes -gt $MaxMin) { J "delai de veille passe ; en cours : $(($cours | ForEach-Object BaseName) -join ', ') ; RAM libre $(Libre) Mo"; exit 2 }
}
