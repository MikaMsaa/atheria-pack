h=open('page/index.html',encoding='utf-8').read(); open('page-index-avant-suite.html','w',encoding='utf-8').write(h); assert 'suite-parkour' not in h
s='''<main><h1>La suite en POV : deux tests</h1>
<p>Deux scènes filmées dans le jeu pour la version longue. À regarder avec le son.</p>
<h2>Test parkour, 12,7 secondes</h2><p>Saut du muret, glissade sous la dalle, salto, course sur le mur au-dessus des zombies, escalade du conteneur, saut par-dessus la horde, puis chute et roulade.</p>
<video controls playsinline preload="metadata" poster="affiche-suite-parkour.jpg" src="suite-parkour.mp4"></video>
<h2>Test voiture, 13,6 secondes</h2><p>Le joueur est déjà au volant. Les zombies se collent aux vitres jusqu'à boucher la vue, puis le moteur démarre et la voiture traverse la horde.</p>
<video controls playsinline preload="metadata" poster="affiche-suite-voiture.jpg" src="suite-voiture.mp4"></video>
<h2>La version longue, environ 50 secondes</h2><ol>
<li><span class="t">12 s</span><div><b>L'hôpital</b><p>Les plans déjà validés.</p></div></li>
<li><span class="t">12 s</span><div><b>Le parkour</b><p>Il s'échappe par la rue et les conteneurs.</p></div></li>
<li><span class="t">8 s</span><div><b>La M249</b><p>Il se retourne et tire dans la rue.</p></div></li>
<li><span class="t">15 s</span><div><b>La voiture</b><p>Il est encerclé, la vue se bouche, il démarre et écrase la horde.</p></div></li>
<li><span class="t">3 s</span><div><b>La fin</b></div></li></ol>
<h2>La vidéo de 30 secondes</h2>'''
a='<main><h1>Armes en POV : 30 secondes</h1>'; assert h.count(a)==1
open('page/index.html','w',encoding='utf-8').write(h.replace(a,s))
