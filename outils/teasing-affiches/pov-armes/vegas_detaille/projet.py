# projet.py : sons.json + plans.json -> CREER_LE_PROJET_DETAILLE.cs (pour Mika) et creer.cs (meme chose + sauvegarde, reouverture, rendu de controle)
import json,os
H='vegas_detaille/'; HA=os.path.abspath(H)+'\\'; V=os.path.abspath('../../../trailer/A REGARDER/POV armes V2/Vegas')+'\\'
PL=json.load(open(H+'plans.json',encoding='utf8')); PI=json.load(open(H+'sons.json',encoding='utf8')); q=lambda s:json.dumps(s,ensure_ascii=False)
BUS=[('TIRS',('AK','GLOCK','M249'),1),('MECANISMES',('DOUILLES','MECA'),1),('ZOMBIES',('ZOMBIES',),1),('SOUFFLE',('SOUFFLE',),0),('PAS',('PAS','EAU'),1),('PARKOUR',('PARKOUR',),1),('IMPACTS',('IMPACTS',),1),('VOITURE',('MOTEUR','VMECA','VCHOCS'),0),('AMBIANCE',('PLUIE','TONNERRE'),0),('COEUR ET SIRENE',('COEUR','SIRENE'),0)]
o=[]; w=o.append
for f,nom,ini,n,t,_ in PL: w(f'  V("{f}",{q(nom)},{ini},{n},{t},{24 if t==0 else 0},{18 if f=="06_parkour" else 0});')
for b,cs,rev in BUS:
    w(f'  Bus("{b}",{"true" if rev else "false"});')
    for p in PI:
        if p['c'] not in cs: continue
        muet=p['c'] in('COEUR','SIRENE'); w(f'  T({q(p["nom"])},{"true" if muet else "false"});'); pan=any(abs(e['pan'])>1e-3 for e in p['ev'])
        for e in p['ev']: w('  S(%s,%s,%.6f,%.6f,%.6f,%.6f,%.3f,%.6f,%.6f,%s);'%(q(e['f'].replace('/','\\')),q(e['nom']),e['t'],e['L'],e['off'],e['g'],e['pan'] if pan else 9,e['fi'],e['fo'],'true' if e['cfo']=='Fast' else 'false'))
    w('  Groupe();')
w('  Bus("MUSIQUE",false); T("MUSIQUE",false);')
base='''// Recree le projet POV longue V2 DETAILLE dans Vegas Pro 15 (Outils > Script > Executer le script)
using System; using System.IO; using System.Collections.Generic; using ScriptPortal.Vegas;
public class EntryPoint {
 static string D=@"%s";
 Vegas vg; Project P; VideoTrack tv; AudioTrack at; AudioBusTrack bus; List<Track> grp=new List<Track>(); Dictionary<string,Media> M=new Dictionary<string,Media>(); Envelope pe; PlugInNode rv; int nbus; string nom=""; string journal="";
 Timecode F(long n) { return Timecode.FromFrames(n); }
 Timecode X(double s) { return Timecode.FromMilliseconds(s*1000.0); }
 Media Med(string f) { if(!M.ContainsKey(f)) M[f]=new Media(D+"medias\\\\"+f); return M[f]; }
 void V(string f,string nom,int ini,int n,int pos,int fi,int fo) { VideoEvent e=tv.AddVideoEvent(F(pos),F(n)); Take k=e.AddTake(Med("plans_marges\\\\"+f+".mp4").GetVideoStreamByIndex(0)); k.Offset=F(ini); e.Loop=false; e.ResampleMode=VideoResampleMode.Disable; e.MaintainAspectRatio=true; e.FadeIn.Length=F(fi); e.FadeOut.Length=F(fo); if(fi>0) e.FadeIn.Curve=CurveType.Linear; if(fo>0) e.FadeOut.Curve=CurveType.Linear; e.Name=nom; P.Markers.Add(new Marker(F(pos),nom)); }
 void Bus(string n,bool rev) { nom=n; bus=null; try { bus=(AudioBusTrack)P.BusTracks[2+nbus]; nbus++; bus.Description=n; if(rev&&rv!=null) { Effect x=new Effect(rv); bus.Effects.Add(x); x.Preset=x.Presets[11].Name; } } catch(Exception x) { journal+="BUS "+n+" "+x.Message+"; "; } }
 void T(string n,bool muet) { at=new AudioTrack(P,P.Tracks.Count,n); P.Tracks.Add(at); at.Volume=1.41421356f; at.Mute=muet; if(bus!=null) at.BusTrack=bus; grp.Add(at); pe=null; }
 void S(string f,string nom,double t,double l,double off,double g,double pan,double fi,double fo,bool rapide) { AudioEvent e=at.AddAudioEvent(X(t),X(l)); Take k=e.AddTake(Med("sons_detail\\\\"+f).GetAudioStreamByIndex(0)); k.Offset=X(off); e.Loop=false; e.Name=nom; if(g>1) e.SetNormalize(true,g); else e.FadeIn.Gain=(float)g; e.FadeIn.Length=X(fi); e.FadeIn.Curve=CurveType.Linear; e.FadeOut.Length=X(fo); e.FadeOut.Curve=rapide?CurveType.Fast:CurveType.Linear;
  if(pan<5) { if(pe==null) { pe=new Envelope(EnvelopeType.Pan); at.Envelopes.Add(pe); pe.Points[0].Curve=CurveType.None; pe.Points[0].Y=-pan; if(t>0) pe.Points.Add(new EnvelopePoint(X(t),-pan,CurveType.None)); } else pe.Points.Add(new EnvelopePoint(X(t),-pan,CurveType.None)); } }
 void Groupe() { try { foreach(Track t in P.Tracks) t.Selected=false; foreach(Track t in grp) t.Selected=true; TrackGroup tg=P.GroupSelectedTracks(); tg.Name=nom; tg.CollapseTrackGroup(); foreach(Track t in grp) t.Selected=false; } catch(Exception x) { journal+="GROUPE "+x.Message+"; "; } grp.Clear(); }
 public void FromVegas(Vegas vegas) { vg=vegas; P=vegas.Project; foreach(PlugInNode n in vegas.AudioFX) if((""+n.UniqueID).ToUpper()=="{607682E0-6E21-11D0-AEBC-00A0C9053912}") rv=n;
  P.Video.Width=1920; P.Video.Height=1080; P.Video.FrameRate=60.0; P.Video.PixelAspectRatio=1.0; P.Video.FieldOrder=VideoFieldOrder.ProgressiveScan; P.Video.RenderQuality=VideoRenderQuality.Best; P.Audio.SampleRate=48000; P.Audio.BitDepth=24;
  for(int i=0;i<%d;i++) try { P.AddAudioBusTrack(); } catch(Exception) {} // Vegas 15 cree le bus mais ne le montre qu'apres reouverture
  vegas.SaveProject(D+"medias\\\\depart.veg"); vegas.OpenProject(D+"medias\\\\depart.veg"); P=vegas.Project;
  tv=new VideoTrack(P,0,"PLANS"); P.Tracks.Add(tv);
%s
/*FIN*/ }
/*OUTILS*/}
'''%(V,len(BUS)+1,'\n'.join(o))
c=open('vegas_longue/creer.cs',encoding='utf-8-sig').read(); ren=c[c.index(' void REN('):].rstrip()[:-1]
fin='''StreamWriter w=new StreamWriter(@"%slog.txt"); w.AutoFlush=true; try { w.WriteLine("JOURNAL "+journal); vegas.UpdateUI(); string f=D+"POV longue V2 DETAILLE.veg"; w.WriteLine("sauve "+vegas.SaveProject(f));
 vegas.OpenProject(f); P=vegas.Project; w.WriteLine("ROUVERT longueur "+P.Length.FrameCount+" "+P.Video.Width+"x"+P.Video.Height+" "+P.Video.FrameRate+" "+P.Audio.SampleRate+" version "+vegas.Version);
 int h=0,m=0; foreach(Media x in P.MediaPool) { m++; if(x.IsOffline()) { h++; w.WriteLine("HORS LIGNE "+x.FilePath); } } w.WriteLine("medias "+m+" hors ligne "+h+" marqueurs "+P.Markers.Count+" groupes de pistes "+P.TrackGroups.Count);
 foreach(TrackGroup tg in P.TrackGroups) w.WriteLine("groupe "+tg.Name+" "+tg.Count+" pistes"); foreach(BusTrack b in P.BusTracks) w.WriteLine("bus "+b.Name+" "+b.Description+" effets "+b.Effects.Count);
 int tot=0; foreach(Track x in P.Tracks) { tot+=x.Events.Count; int ch=0; for(int i=1;i<x.Events.Count;i++) if(x.Events[i].Start<x.Events[i-1].End&&x.IsAudio()) ch++; w.WriteLine("piste "+(x.Index+1)+" "+x.Name+(x.Mute?" [muette]":"")+" evenements "+x.Events.Count+" chevauchements "+ch+" bus "+(x.BusTrack==null?"":x.BusTrack.Name)); if(x.IsVideo()) foreach(TrackEvent v in x.Events) w.WriteLine("   "+v.Start.FrameCount+" +"+v.Length.FrameCount+" offset "+v.ActiveTake.Offset.FrameCount+" media "+v.ActiveTake.Media.Length.FrameCount+" "+v.Name+" fi "+v.FadeIn.Length.FrameCount+" fo "+v.FadeOut.Length.FrameCount); } w.WriteLine("TOTAL evenements "+tot+" pistes "+P.Tracks.Count);
 REN(vegas,w,"df36241f-e8ea-4b07-9f3b-57008f18a944",@"%scontrole.wav"); foreach(int k in new int[]{6,12,20,60,133,134,300,450,600,1000,1440,1446,1447,1448,1700,2000,2600,2604,2700,2780,2900,3040}) vegas.SaveSnapshot(@"%ssnap_"+k+".png",ImageFileFormat.PNG,Timecode.FromFrames(k));
 } catch(Exception x) { w.WriteLine("ERREUR "+x); } w.WriteLine("FIN"); w.Close();'''%(HA,HA,HA)
open(H+'creer.cs','w',encoding='utf-8-sig').write(base.replace('/*FIN*/',fin).replace('/*OUTILS*/',ren+'\n'))
