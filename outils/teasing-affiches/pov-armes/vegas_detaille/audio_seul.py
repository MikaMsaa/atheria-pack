import re
s=open('creer.cs',encoding='utf-8-sig').read(); s=re.sub(r'\n  V\("[^\n]*','',s).replace('POV longue V2 DETAILLE.veg','medias\\\\essai_audio.veg'); open('creer_audio.cs','w',encoding='utf-8-sig').write(s)
