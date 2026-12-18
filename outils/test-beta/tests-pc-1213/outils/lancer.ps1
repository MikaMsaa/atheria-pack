$D = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\test-beta'
& powershell -NoProfile -ExecutionPolicy Bypass -File "$D\tests-pc-1213\outils\pilote-1213.ps1" -Mode partie -Instance Atheria-test-beta -MaxMin 170 -XmxMo 4096 -JvmArgs 'Datheria.intro.solo=true -Datheria.relance=true' -Serveur '127.0.0.1:25590' *> "$D\tests-pc-1213\outils\pilote-sortie.txt"
