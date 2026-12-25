# Incruste dans un film d'essai les i/s relevees chaque seconde par le jeu ([FPSL] du latest.log), calees sur l'heure de depart
# du film (ligne « FILM ... a HH:MM:SS.fff » du journal du passage). Le film d'origine n'est pas modifie.
# python -I incruster.py <latest.log> <journal.txt> <film.mp4> <sortie.mp4> <titre>
import re, sys, os, subprocess

log, jrn, film, sortie, titre = sys.argv[1:6]
FF = r'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\ffmpeg\bin\ffmpeg.exe'

def sec(h, m, s, f):
    return int(h) * 3600 + int(m) * 60 + int(s) + int(f) / 10 ** len(f)

t0 = None
for l in open(jrn, encoding='utf-8-sig', errors='replace'):
    m = re.search(r'FILM .* a (\d\d):(\d\d):(\d\d)\.(\d+)', l)
    if m:
        t0 = sec(*m.groups())
if t0 is None:
    sys.exit('heure de depart du film introuvable')
phase = 'attente'
noms = {'A': 'A : temps clair', 'B': 'B : orage', 'C': 'C : orage + 40 zombies'}
lignes = []
for l in open(log, encoding='utf-8', errors='replace'):
    m = re.search(r'(\d\d):(\d\d):(\d\d)\.(\d+)\]', l)
    if not m:
        continue
    t = sec(*m.groups()) - t0
    p = re.search(r'\[FPS\] (phase ([ABC])|fin|repere loin|repere pres|termine)', l)
    if p:
        phase = noms.get(p.group(2), p.group(1)) if p.group(2) else {'fin': 'fin des mesures', 'repere loin': 'losange vu de loin (130 m)', 'repere pres': 'losange vu de près (50 m)', 'termine': 'fin'}[p.group(1)]
    f = re.search(r'\[FPSL\] fps=(\d+) part=(\d+)', l)
    if f and t >= 0:
        lignes.append((t, f'{titre} | phase {phase} | {f.group(1)} i/s | {f.group(2)} particules'))

def ts(x):
    x = max(0, x); h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int((s - int(s)) * 1000):03d}'

srt = os.path.splitext(sortie)[0] + '.srt'
with open(srt, 'w', encoding='utf-8') as o:
    for i, (t, tx) in enumerate(lignes):
        fin = lignes[i + 1][0] if i + 1 < len(lignes) else t + 1
        o.write(f'{i + 1}\n{ts(t)} --> {ts(fin)}\n{tx}\n\n')
style = "FontName=Arial,FontSize=13,PrimaryColour=&H00FFFFFF,BackColour=&H90000000,BorderStyle=4,Outline=0,Shadow=0,Alignment=7,MarginL=12,MarginV=12"
d = os.path.dirname(os.path.abspath(srt))
r = subprocess.run([FF, '-y', '-hide_banner', '-loglevel', 'error', '-i', os.path.abspath(film), '-vf',
                    f"subtitles={os.path.basename(srt)}:force_style='{style}'", '-c:v', 'h264_nvenc', '-preset', 'p5', '-cq', '24',
                    '-pix_fmt', 'yuv420p', os.path.abspath(sortie)], cwd=d)
print(f'{len(lignes)} lignes incrustees, code ffmpeg {r.returncode} -> {sortie}')
