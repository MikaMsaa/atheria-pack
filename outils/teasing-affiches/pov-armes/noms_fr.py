import re
T=[(r'reload empty up','arme relevée'),(r'reload empty mvt','mouvement de l\'arme'),(r'reload empty maghit','chargeur poussé'),(r'reload empty magout','chargeur sorti'),(r'reload empty magbump','chargeur tapé'),(r'reload empty magin','chargeur enfoncé'),(r'reload empty mag drop','chargeur vide qui tombe'),(r'reload empty chamber','culasse armée'),(r'reload empty shoulder','arme épaulée'),(r'reload start twist','arme retournée'),(r'reload loop shellin \d+','cartouche insérée'),(r'reload end turnover','arme remise droite'),(r'bolt in','pompe vers l\'avant'),(r'bolt out','pompe vers l\'arrière'),(r'12 gauge shotgun shell drop','cartouche vide qui tombe')]
def fr(s):
    for a,b in T: s=re.sub(r'(ak47|m870) : '+a,lambda m:('AK-47' if m[1]=='ak47' else 'M870')+' : '+b,s)
    return s.replace('tir ak47','tir AK-47').replace('tir glock_17','tir Glock 17').replace('tir m249','tir M249').replace('tir m870','tir M870')
