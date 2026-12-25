# Projet Vegas de la POV longue V2 (19/12). medias : clips tout-intra ; script : creer.cs + CREER_LE_PROJET.cs. A lancer depuis pov-armes.
import json,subprocess,os,shutil,sys
from concurrent.futures import ThreadPoolExecutor
FF='../../ffmpeg/bin/ffmpeg.exe'; L='../../../trailer/A REGARDER/POV armes V2/'; O=L+'Vegas/'; P=O+'medias/plans/'; S=O+'medias/son/'; HERE=os.path.abspath('vegas_longue')+'\\'
C=json.load(open('montage_v2.json',encoding='utf8'))['50']['cut']
N=[('01_hopital_entree','Hôpital 1 - il entre'),('02_hopital_rafale_ak','Hôpital 2 - rafale AK'),('03_hopital_recharge_ak','Hôpital 3 - recharge AK'),('04_hopital_glock','Hôpital 4 - Glock'),('05_hopital_chute','Hôpital 5 - chute'),('06_parkour','Parkour'),('07_rue_m249_a','M249 1'),('08_rue_m249_b','M249 2'),('09_voiture_conducteur','Voiture 1 - conducteur'),('10_voiture_exterieur','Voiture 2 - vue de la rue'),('11_noir','Noir'),('12_logo_date','Logo et date')]
G="curves=master='0/0 0.05/0.075 0.15/0.24 0.35/0.52 0.7/0.84 1/1',eq=saturation=1.1,"; T='format=yuv420p,setsar=1,fps=60,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709'
E=[]; J=[]; t=0
for k,c in enumerate(C):
    n=c[2]-c[1]-(10 if c[0]=='r30b_chute' else 0)-(3 if c[0]=='SUITE_voiture' else 0); off=0; vf=''; f=P+N[k][0]+'.mp4'
    if c[0]=='VIDE': i=['-f','lavfi','-i',f'color=black:s=1920x1080:r=60,trim=end_frame={n}']
    elif c[0]=='TITRE': i=['-framerate','60','-i','sortie/carton_large/f_%04d.png']; vf=f'trim=end_frame={n},'
    elif c[0]=='EXT': off=60; i=['-i','masters/x94_sortie.mp4']; vf=f'trim=start_frame={c[1]-off}:end_frame={c[2]+60},setpts=PTS-STARTPTS,'+G   # 1 s de marge de chaque cote
    else: i=['-i','suite_voiture.mp4' if c[0]=='SUITE_voiture' else f'sortie/seg50_{k:02d}.mp4']
    J.append((f,i,vf)); E.append([N[k][0],N[k][1],off,n,t]); t+=n
assert t==3041
json.dump(E,open('vegas_longue/evenements.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
os.makedirs(P,exist_ok=True); os.makedirs(S,exist_ok=True)
def enc(j):
    f,i,vf=j
    subprocess.run([FF,'-nostdin','-y','-v','error']+i+['-an','-vf',vf+T,'-r','60','-c:v','libx264','-profile:v','high','-preset','medium','-crf','11','-g','1','-threads','4','-movflags','+faststart',f],check=True,stdin=subprocess.DEVNULL); print(os.path.basename(f),os.path.getsize(f)>>20,'Mo',flush=True)
if 'medias' in sys.argv:
    for a in ('bruitages','option coeur et sirene'): shutil.copy2(L+f'POV longue V2 - {a}.wav',S+a.replace(' ','_')+'.wav')
    with ThreadPoolExecutor(3) as x: list(x.map(enc,J))
D=os.path.abspath(O)+'\\'
ev='\n'.join('  V("%s","%s",%d,%d,%d);'%tuple(e) for e in E)
base='''// Recree le projet POV longue V2 dans Vegas Pro 15 (Outils > Script > Executer le script)
using System; using System.IO; using ScriptPortal.Vegas;
public class EntryPoint {
 static string D=@"%s";
 Project P; VideoTrack tv;
 Timecode F(long n) { return Timecode.FromFrames(n); }
 void V(string f,string nom,int ini,int n,int pos) { VideoEvent e=tv.AddVideoEvent(F(pos),F(n)); Take k=e.AddTake(new Media(D+"medias\\\\plans\\\\"+f+".mp4").GetVideoStreamByIndex(0)); k.Offset=F(ini); e.Loop=false; e.ResampleMode=VideoResampleMode.Disable; e.MaintainAspectRatio=true; e.FadeIn.Length=F(0); e.FadeOut.Length=F(0); e.Name=nom; P.Markers.Add(new Marker(F(pos),nom)); }
 AudioTrack AT(string n) { AudioTrack t=new AudioTrack(P,P.Tracks.Count,n); P.Tracks.Add(t); t.Volume=1.41421356f; return t; }
 void A(AudioTrack t,string f) { AudioEvent e=t.AddAudioEvent(F(0),F(3041)); e.AddTake(new Media(D+"medias\\\\son\\\\"+f).GetAudioStreamByIndex(0)); e.Loop=false; e.FadeIn.Length=F(0); e.FadeOut.Length=F(0); e.Name=t.Name; }
 public void FromVegas(Vegas vegas) { P=vegas.Project;
  P.Video.Width=1920; P.Video.Height=1080; P.Video.FrameRate=60.0; P.Video.PixelAspectRatio=1.0; P.Video.FieldOrder=VideoFieldOrder.ProgressiveScan; P.Video.RenderQuality=VideoRenderQuality.Best; P.Audio.SampleRate=48000; P.Audio.BitDepth=24;
  tv=new VideoTrack(P,0,"PLANS"); P.Tracks.Add(tv);
%s
  A(AT("BRUITAGES"),"bruitages.wav"); AudioTrack o=AT("OPTION coeur et sirene"); A(o,"option_coeur_et_sirene.wav"); o.Mute=true; AT("MUSIQUE");
/*FIN*/ }
/*OUTILS*/}
'''%(D,ev)
open(O+'CREER_LE_PROJET.cs','w',encoding='utf-8-sig').write(base.replace('/*FIN*/','').replace('/*OUTILS*/',''))
c=open('../../../trailer/montage_mika_1412/controle.cs',encoding='utf-8-sig').read(); ren=c[c.index(' void R('):].replace(' void R(',' void REN(').rstrip()[:-1]
fin='''StreamWriter w=new StreamWriter(@"%slog.txt"); w.AutoFlush=true; try { vegas.UpdateUI(); string f=D+"POV longue V2.veg"; w.WriteLine("sauve "+vegas.SaveProject(f));
 vegas.OpenProject(f); P=vegas.Project; w.WriteLine("ROUVERT longueur "+P.Length.FrameCount+" "+P.Video.Width+"x"+P.Video.Height+" "+P.Video.FrameRate+" "+P.Audio.SampleRate+" version "+vegas.Version);
 foreach(Media x in P.MediaPool) w.WriteLine("media "+(x.IsOffline()?"HORS LIGNE ":"ok ")+x.FilePath);
 foreach(Marker m in P.Markers) w.WriteLine("marqueur "+m.Position.FrameCount+" "+m.Label);
 foreach(Track x in P.Tracks) { w.WriteLine("piste "+x.Name+(x.Mute?" [muette]":"")+" evenements "+x.Events.Count); foreach(TrackEvent v in x.Events) w.WriteLine("   "+v.Start.FrameCount+" +"+v.Length.FrameCount+" offset "+v.ActiveTake.Offset.FrameCount+" "+v.Name+" fi "+v.FadeIn.Length.FrameCount+" fo "+v.FadeOut.Length.FrameCount); }
 REN(vegas,w,"8c88ac38-fadc-47d4-83a8-fb688e4c4d88",@"%scontrole.mp4"); REN(vegas,w,"df36241f-e8ea-4b07-9f3b-57008f18a944",@"%scontrole.wav");
 } catch(Exception x) { w.WriteLine("ERREUR "+x); } w.WriteLine("FIN"); w.Close();'''%(HERE,HERE,HERE)
open('vegas_longue/creer.cs','w',encoding='utf-8-sig').write(base.replace('/*FIN*/',fin).replace('/*OUTILS*/',ren+'\n'))
l=open('../../../trailer/montage_mika_1412/lancer.ps1',encoding='utf-8-sig').read(); a=[x for x in l.splitlines() if x.startswith('$d=')][0]; open('vegas_longue/lancer.ps1','w',encoding='utf-8-sig').write(l.replace(a,"$d='"+HERE[:-1]+"'"))
