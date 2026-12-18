# envoie des actions au robot : python ordre.py '[["cmd","..."],["attendre",20]]' [vider]
import json,sys,os
f=r'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\instances\Atheria-test-beta\minecraft\kubejs\config\zz_ordres.json'
a=json.loads(sys.argv[1] if sys.argv[1]!='-' else sys.stdin.buffer.read().decode('utf-8'))
n=json.load(open(f,encoding='utf-8'))['n']+1
json.dump({'n':n,'vider':len(sys.argv)>2,'a':a},open(f+'.tmp','w',encoding='utf-8'),ensure_ascii=False); os.replace(f+'.tmp',f); print('ordre',n)
