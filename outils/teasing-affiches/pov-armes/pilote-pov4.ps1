# POV armes (18/12) : copie du pilote 8b. La session reste ouverte et joue les series deposees dans pov-armes\ordres\*.json, jusqu a ordres\FIN ou 75 min. Images brutes GARDEES.
$R='C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $D="$R\instances\Atheria-test-accueil"; $M="$D\minecraft"; $O="$R\outils\teasing-affiches"; $S="$O\pov-armes\sortie"; $P="$O\pov-armes"; $OR="$P\ordres"; $C="$R\outils\captures-chargement-dh"
New-Item -ItemType Directory -Force $S,$OR | Out-Null
function J($t){ $l="$(Get-Date -Format HH:mm:ss) $t"; Add-Content "$O\journal.txt" $l -Encoding UTF8; $l }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Wn{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int t,bool p);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();}'
[void][Wn]::SetProcessDPIAware()
function Jeu { $d=@($script:pp.Id); $all=Get-CimInstance Win32_Process; for($k=0;$k -lt 4;$k++){ $d+=@($all|?{$d -contains $_.ParentProcessId -and $d -notcontains $_.ProcessId}|%{$_.ProcessId}) }; $all | ? { $_.Name -match '^javaw?\.exe$' -and $d -contains $_.ProcessId -and $_.CreationDate -ge $script:t0 } | sort CreationDate -desc | select -First 1 }
function Taille($id){ $h=(Get-Process -Id $id -ea SilentlyContinue).MainWindowHandle; if(-not $h -or $h -eq 0){return}; $a=New-Object Wn+RECT;$b=New-Object Wn+RECT; [void][Wn]::GetClientRect($h,[ref]$a); if($a.R -ne 1920 -or $a.B -ne 1080){ [void][Wn]::GetWindowRect($h,[ref]$b); [void][Wn]::MoveWindow($h,-5000,-5000,1920+($b.R-$b.L)-$a.R,1080+($b.B-$b.T)-$a.B,$true); [void][Wn]::GetClientRect($h,[ref]$a); if($script:tl -ne "$($a.R)x$($a.B)"){ $script:tl="$($a.R)x$($a.B)"; J "fenetre ajustee : client $($script:tl)" } } }
$js="$M\kubejs\client_scripts\zz_captures_accueil.js"; $cmdd="$M\kubejs\capt"; $pose=@()
try{
 if(Get-Process javaw -ea SilentlyContinue | ? {$_.WorkingSet64 -gt 1GB}){ throw 'un javaw tourne deja' }
 if(Test-Path $js){ throw 'script de capture deja present dans l instance (passe precedente pas remise)' }
 Copy-Item "$P\zz_captures_pov4.js" $js; $pose+=$js
 # skin du héros (le même que le trailer) pour le PNJ
 $sk="$M\kubejs\assets\atheria\textures\entity\affiches"; if(-not (Test-Path $sk)){ New-Item -ItemType Directory -Force $sk | Out-Null; $pose+=$sk } else { $pose+="$sk\heros.png" }
 Copy-Item "$R\outils\transfert\skin-protagoniste-trailer\S_enrichi.png" "$sk\heros.png" -Force
 # profil de rendu promo : sauvegarde puis réglages (remis à l'identique en fin de passe)
 $sv="$O\sauvegarde-reglages-$(Get-Date -Format yyyyMMdd-HHmm)"; New-Item -ItemType Directory -Force $sv | Out-Null
 $fo="$M\options.txt"; $fd="$M\config\DistantHorizons.toml"; $fs="$M\shaderpacks\ComplementaryUnbound_r5.9.3.zip.txt"; $fi="$M\config\iris.properties"; $ft="$M\shaderpacks\ComplementaryUnbound_r5.9.3_teaser.zip.txt"
 $fb="$M\config\tacz_tactical_breaching-common.toml"; foreach($f in @($fo,$fd,$fs,$fi,$fb)){ Copy-Item $f $sv -Force }; $script:sauve=$sv; J "reglages sauvegardes dans $sv"
 $t=[IO.File]::ReadAllText($fo); foreach($kv in @('graphicsMode:1','renderDistance:20','simulationDistance:10','entityDistanceScaling:2.5','bobView:false','maxFps:260','enableVsync:false')){ $k=$kv.Split(':')[0]; $t=[regex]::Replace($t,"(?m)^$k`:.*$",$kv) }; [IO.File]::WriteAllText($fo,$t)
 $t=[IO.File]::ReadAllText($fd); $t=[regex]::Replace($t,'verticalQuality = "\w+"','verticalQuality = "EXTREME"'); $t=[regex]::Replace($t,'horizontalQuality = "\w+"','horizontalQuality = "EXTREME"'); $t=[regex]::Replace($t,'lodChunkRenderDistanceRadius = \d+','lodChunkRenderDistanceRadius = 256'); [IO.File]::WriteAllText($fd,$t)
 [IO.File]::WriteAllText($fs,"ATM_COLOR_MULTS=true`r`nCOLORGRADING=true`r`nSHADOW_QUALITY=3`r`nLIGHTSHAFT_QUALI_DEFINE=3`r`nBLOCK_REFLECT_QUALITY=3`r`nFXAA_DEFINE=1`r`nRAIN_PUDDLES=1`r`nCLOUD_UNBOUND_AMOUNT=1.20`r`nshadowDistance=256.0`r`n")
 [IO.File]::WriteAllText($ft,"ATM_COLOR_MULTS=true`r`nCOLORGRADING=true`r`nSHADOW_QUALITY=3`r`nLIGHTSHAFT_QUALI_DEFINE=3`r`nBLOCK_REFLECT_QUALITY=3`r`nFXAA_DEFINE=1`r`nRAIN_PUDDLES=1`r`nCLOUD_UNBOUND_AMOUNT=1.20`r`nshadowDistance=256.0`r`n"); $pose+=$ft
 $t=[IO.File]::ReadAllText($fb); foreach($kv in @('enableIndoorSmoke = false','muzzleSmokeAmount = 1','enableMuzzleSmoke = false','dynamicSmokeBuildup = false','impactSmokeAmount = 2','enableBarrelSmoke = false')){ $k=$kv.Split(' ')[0]; $t=[regex]::Replace($t,"(?m)^(\s*)$k = [^\r\n]*","`${1}$kv") }; [IO.File]::WriteAllText($fb,$t); J "fumee de tir reduite pour le tournage"
 $vr="$M\kubejs\client_scripts\atheria_shader_verrou.js"; if(Test-Path $vr){ Move-Item $vr "$O\atheria_shader_verrou.js.pendant-teaser" -Force; $script:verrou=$vr; J "verrou shader mis de cote pendant la passe" }
 $mh="$M\mods\atheria_horloge-1.2.0.jar"; if(Test-Path "$M\mods\atheria_horloge-1.0.0.jar"){ throw 'horloge 1.0.0 encore presente' }; Copy-Item "$P\atheria_horloge-1.2.0.jar" $mh; $pose+=$mh
 $tz="$M\mods\tacz-neoforge-1.21.1-1.1.8-hotfix-r7.jar"; $script:tzb="$P\tacz-original-pendant.jar"; Copy-Item $tz "$P\tacz-original-copie.jar" -Force; Move-Item $tz $script:tzb; $tn="$M\mods\tacz-neoforge-1.21.1-1.1.8-hotfix-r7-horloge.jar"; $pose+=$tn; Copy-Item "$P\tacz-neoforge-1.21.1-1.1.8-hotfix-r7-horloge.jar" $tn; J "horloge 1.2 et TacZ de tournage en place (original remis en fin de passe)"
 Copy-Item "$O\ComplementaryUnbound_r5.9.3_teaser.zip" "$M\shaderpacks\ComplementaryUnbound_r5.9.3_teaser.zip" -Force; $pose+="$M\shaderpacks\ComplementaryUnbound_r5.9.3_teaser.zip"
 $t=[IO.File]::ReadAllText($fi); $t=[regex]::Replace($t,"(?m)^shaderPack=.*$","shaderPack=ComplementaryUnbound_r5.9.3_teaser.zip"); [IO.File]::WriteAllText($fi,$t); J "pack shader teaser (temps = images rendues)"
 # v4 : carte protegee (regions de la rue copiees, remises apres la passe) et vehicules qui ne cassent pas les blocs
 $sv4="$P\sauvegarde-rue-$(Get-Date -Format yyyyMMdd-HHmm)"; $mw="$M\saves\captures-chargement-dh"; foreach($k in 'region','entities','poi'){ New-Item -ItemType Directory -Force "$sv4\$k" | Out-Null; foreach($rg in $(if($k -eq 'entities'){ Get-ChildItem "$mw\entities" -Filter 'r.?.-?.mca' | % { $_.BaseName } } else { 'r.5.-3','r.5.-4','r.5.-2' })){ if(Test-Path "$mw\$k\$rg.mca"){ Copy-Item "$mw\$k\$rg.mca" "$sv4\$k" } } }; Copy-Item "$mw\level.dat" $sv4; $script:rue=$sv4
 $fm="$M\config\mtsconfig.json"; Copy-Item $fm "$sv4\mtsconfig.json"; $t=[IO.File]::ReadAllText($fm); $t=[regex]::Replace($t,'("vehicleBlockBreaking"\s*:\s*\{\s*"value"\s*:\s*)true','${1}false'); [IO.File]::WriteAllText($fm,$t); J "rue copiee dans $sv4, vehicules sans casse : $($t -match '"vehicleBlockBreaking"\s*:\s*\{\s*"value"\s*:\s*false')"
 New-Item -ItemType Directory -Force $cmdd | Out-Null
 Set-Content "$cmdd\cmd.json" '{"n":0,"id":"depart"}' -Encoding UTF8; $pose+="$cmdd\cmd.json"
 $sc="$M\screenshots"; $avant=@(Get-ChildItem $sc -Filter 'vid_*.png' -ea SilentlyContinue).Count; if($avant){ $arc="$sc\avant-affiches-$(Get-Date -Format yyyyMMdd-HHmm)"; New-Item -ItemType Directory $arc | Out-Null; Move-Item "$sc\vid_*.png" $arc }
 $script:t0=Get-Date; J "debut repérage (job $env:FILE_PC_JOB)"
 $script:pp=Start-Process "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe" -ArgumentList '--launch','Atheria-test-accueil','--world','captures-chargement-dh','--profile','MikaMsaa' -PassThru
 $bg=Start-Process conhost.exe -ArgumentList '--headless','powershell.exe','-NoProfile','-ExecutionPolicy','Bypass','-File',"`"$C\arriere-plan2.ps1`"",$PID -PassThru
 $fin=(Get-Date).AddMinutes(30); $vu=0; $pret=$false
 while((Get-Date) -lt $fin -and -not $pret){ Start-Sleep 5; if($env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET)){ throw 'arret demande par la file' }; $j=Jeu; if($j){ if($j.ProcessId -ne $vu){$vu=$j.ProcessId; J "jeu PID $vu"}; Taille $vu } elseif($vu -and -not (Get-Process -Id $vu -ea SilentlyContinue) -and (Get-ChildItem "$M\crash-reports" -File | ? { $_.LastWriteTime -gt $script:t0 })){ throw "jeu plante au demarrage" }; try{$f=[IO.File]::Open("$M\logs\latest.log",'Open','Read','ReadWrite');$rd=New-Object IO.StreamReader($f);$lg=$rd.ReadToEnd();$rd.Close()}catch{$lg=''}; if($lg -match '\[CAPT\] pret' -and (Get-Item "$M\logs\latest.log").LastWriteTime -gt $script:t0){ $pret=$true } }
 if(-not $pret){ throw 'client pas pret en 30 min' }
 J 'serie lancee'; Start-Sleep 20
 $stop=(Get-Date).AddMinutes(75); $num=0
 while((Get-Date) -lt $stop -and -not (Test-Path "$OR\FIN")){
  if($env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET)){ throw 'arret demande par la file' }
  if(-not (Get-Process -Id $vu -ea SilentlyContinue)){ throw 'jeu mort' }
  $o=Get-ChildItem $OR -Filter '*.json' | sort Name | select -First 1
  if(-not $o){ Start-Sleep 3; continue }
  if(((Get-PSDrive C).Free/1GB) -lt 15){ throw 'moins de 15 Go libres' }
  foreach($pr in (Get-Content $o.FullName -Raw -Encoding UTF8 | ConvertFrom-Json)){
   $num++; $pr | Add-Member -NotePropertyName n -NotePropertyValue $num -Force
   [IO.File]::WriteAllText("$cmdd\cmd.json",($pr|ConvertTo-Json -Compress -Depth 12),(New-Object Text.UTF8Encoding $false)); $t1=Get-Date; $ok=$false
   while(((Get-Date)-$t1).TotalSeconds -lt 1500){ if(-not (Get-Process -Id $vu -ea SilentlyContinue)){ throw 'jeu mort' }; $f=[IO.File]::Open("$M\logs\latest.log",'Open','Read','ReadWrite');$rd=New-Object IO.StreamReader($f);$lg=$rd.ReadToEnd();$rd.Close(); if($lg.Contains("[CAPT] fini $num ")){ $ok=$true; break }; Start-Sleep 2 }
   J "$(if($ok){'ok'}else{'delai'}) $($pr.id) $([int]((Get-Date)-$t1).TotalSeconds) s"; Taille $vu; Start-Sleep 2
   Get-ChildItem "$M\screenshots" -File | ? { $_.Name -match '^(vid|capt)_' -and $_.LastWriteTime -gt $script:t0 } | Move-Item -Destination $S -Force
  }
  Move-Item $o.FullName "$P\ordres-faits-$(Get-Date -Format HHmmss)-$($o.Name)"
 }
 Start-Sleep 30
}catch{ J "ERREUR $_" } finally {
 $j=Jeu; if($j){ $p=Get-Process -Id $j.ProcessId; [void]$p.CloseMainWindow(); if(-not $p.WaitForExit(120000)){ Stop-Process -Id $p.Id -Force; J 'java arrete' } else { J 'jeu quitte proprement' } }
 if($pp -and -not $pp.HasExited){ Stop-Process -Id $pp.Id }
 Move-Item "$M\screenshots\vid_*.png" $S -Force -ea SilentlyContinue; Copy-Item "$M\logs\latest.log" "$S\latest.log" -Force -ea SilentlyContinue
 if($script:tzb -and (Test-Path $script:tzb)){ $tn="$M\mods\tacz-neoforge-1.21.1-1.1.8-hotfix-r7-horloge.jar"; Move-Item $script:tzb "$M\mods\tacz-neoforge-1.21.1-1.1.8-hotfix-r7.jar" -Force; J "TacZ original remis" }
 if($script:rue){ foreach($k in 'region','entities','poi'){ Copy-Item "$($script:rue)\$k\*.mca" "$M\saves\captures-chargement-dh\$k" -Force -ea SilentlyContinue }; Copy-Item "$($script:rue)\mtsconfig.json" "$M\config\mtsconfig.json" -Force; J "rue et config vehicules remises" }
 if($script:verrou -and (Test-Path "$O\atheria_shader_verrou.js.pendant-teaser")){ Move-Item "$O\atheria_shader_verrou.js.pendant-teaser" $script:verrou -Force; J "verrou shader remis" }
 if($script:sauve){ foreach($f in @("$M\options.txt","$M\config\DistantHorizons.toml","$M\shaderpacks\ComplementaryUnbound_r5.9.3.zip.txt","$M\config\iris.properties","$M\config\tacz_tactical_breaching-common.toml")){ $b=Join-Path $script:sauve (Split-Path $f -Leaf); if(Test-Path $b){ Copy-Item $b $f -Force } }; J "reglages remis" }
 Move-Item "$M\screenshots\vid_*.png" $S -Force -ea SilentlyContinue
 $arch="$O\retires-$(Get-Date -Format yyyyMMdd-HHmm)"; New-Item -ItemType Directory -Force $arch | Out-Null
 foreach($x in $pose){ if(Test-Path $x){ Move-Item $x $arch -Force } }
 J "FIN : $(@(Get-ChildItem $S -Filter 'vid_*.png').Count) images"
}
