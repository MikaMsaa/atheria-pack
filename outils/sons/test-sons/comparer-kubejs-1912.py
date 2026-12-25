import subprocess,tarfile,io,sys,os
R=sys.argv[1]; M=R+'/instances/Atheria-Test-Sons/minecraft/'
t=tarfile.open(fileobj=io.BytesIO(subprocess.run(['git','-C',R,'archive','72613d37','kubejs'],capture_output=True,check=True).stdout))
n=0;bad=[]
for m in t:
    if not m.isfile(): continue
    n+=1
    if not os.path.exists(M+m.name) or open(M+m.name,'rb').read()!=t.extractfile(m).read(): bad.append(m.name)
print('kubejs compares',n,'ecarts',bad[:20],len(bad)); sys.exit(bool(bad))
