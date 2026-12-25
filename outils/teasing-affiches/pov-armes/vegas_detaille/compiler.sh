# compile a blanc : montre les erreurs sans ouvrir Vegas ; code 1 si erreur
r=$(/c/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe -nologo -t:library "-r:C:\\Program Files\\VEGAS\\VEGAS Pro 15.0\\ScriptPortal.Vegas.dll" -out:essai.dll "$1" | grep 'error' | head); rm -f essai.dll; echo "$r"; [ -z "$r" ]
