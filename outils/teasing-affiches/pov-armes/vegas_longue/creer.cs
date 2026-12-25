// Recree le projet POV longue V2 dans Vegas Pro 15 (Outils > Script > Executer le script)
using System; using System.IO; using ScriptPortal.Vegas;
public class EntryPoint {
 static string D=@"C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\trailer\A REGARDER\POV armes V2\Vegas\";
 Project P; VideoTrack tv;
 Timecode F(long n) { return Timecode.FromFrames(n); }
 void V(string f,string nom,int ini,int n,int pos) { VideoEvent e=tv.AddVideoEvent(F(pos),F(n)); Take k=e.AddTake(new Media(D+"medias\\plans\\"+f+".mp4").GetVideoStreamByIndex(0)); k.Offset=F(ini); e.Loop=false; e.ResampleMode=VideoResampleMode.Disable; e.MaintainAspectRatio=true; e.FadeIn.Length=F(0); e.FadeOut.Length=F(0); e.Name=nom; P.Markers.Add(new Marker(F(pos),nom)); }
 AudioTrack AT(string n) { AudioTrack t=new AudioTrack(P,P.Tracks.Count,n); P.Tracks.Add(t); t.Volume=1.41421356f; return t; }
 void A(AudioTrack t,string f) { AudioEvent e=t.AddAudioEvent(F(0),F(3041)); e.AddTake(new Media(D+"medias\\son\\"+f).GetAudioStreamByIndex(0)); e.Loop=false; e.FadeIn.Length=F(0); e.FadeOut.Length=F(0); e.Name=t.Name; }
 public void FromVegas(Vegas vegas) { P=vegas.Project;
  P.Video.Width=1920; P.Video.Height=1080; P.Video.FrameRate=60.0; P.Video.PixelAspectRatio=1.0; P.Video.FieldOrder=VideoFieldOrder.ProgressiveScan; P.Video.RenderQuality=VideoRenderQuality.Best; P.Audio.SampleRate=48000; P.Audio.BitDepth=24;
  tv=new VideoTrack(P,0,"PLANS"); P.Tracks.Add(tv);
  V("01_hopital_entree","Hôpital 1 - il entre",0,134,0);
  V("02_hopital_rafale_ak","Hôpital 2 - rafale AK",0,108,134);
  V("03_hopital_recharge_ak","Hôpital 3 - recharge AK",0,128,242);
  V("04_hopital_glock","Hôpital 4 - Glock",0,150,370);
  V("05_hopital_chute","Hôpital 5 - chute",0,202,520);
  V("06_parkour","Parkour",0,726,722);
  V("07_rue_m249_a","M249 1",0,141,1448);
  V("08_rue_m249_b","M249 2",0,222,1589);
  V("09_voiture_conducteur","Voiture 1 - conducteur",0,793,1811);
  V("10_voiture_exterieur","Voiture 2 - vue de la rue",60,152,2604);
  V("11_noir","Noir",0,45,2756);
  V("12_logo_date","Logo et date",0,240,2801);
  A(AT("BRUITAGES"),"bruitages.wav"); AudioTrack o=AT("OPTION coeur et sirene"); A(o,"option_coeur_et_sirene.wav"); o.Mute=true; AT("MUSIQUE");
StreamWriter w=new StreamWriter(@"C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\pov-armes\vegas_longue\log.txt"); w.AutoFlush=true; try { vegas.UpdateUI(); string f=D+"POV longue V2.veg"; w.WriteLine("sauve "+vegas.SaveProject(f));
 vegas.OpenProject(f); P=vegas.Project; w.WriteLine("ROUVERT longueur "+P.Length.FrameCount+" "+P.Video.Width+"x"+P.Video.Height+" "+P.Video.FrameRate+" "+P.Audio.SampleRate+" version "+vegas.Version);
 foreach(Media x in P.MediaPool) w.WriteLine("media "+(x.IsOffline()?"HORS LIGNE ":"ok ")+x.FilePath);
 foreach(Marker m in P.Markers) w.WriteLine("marqueur "+m.Position.FrameCount+" "+m.Label);
 foreach(Track x in P.Tracks) { w.WriteLine("piste "+x.Name+(x.Mute?" [muette]":"")+" evenements "+x.Events.Count); foreach(TrackEvent v in x.Events) w.WriteLine("   "+v.Start.FrameCount+" +"+v.Length.FrameCount+" offset "+v.ActiveTake.Offset.FrameCount+" "+v.Name+" fi "+v.FadeIn.Length.FrameCount+" fo "+v.FadeOut.Length.FrameCount); }
 REN(vegas,w,"8c88ac38-fadc-47d4-83a8-fb688e4c4d88",@"C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\pov-armes\vegas_longue\controle.mp4"); REN(vegas,w,"df36241f-e8ea-4b07-9f3b-57008f18a944",@"C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\pov-armes\vegas_longue\controle.wav");
 } catch(Exception x) { w.WriteLine("ERREUR "+x); } w.WriteLine("FIN"); w.Close(); }
 void REN(Vegas v,StreamWriter w,string g,string f) { Guid G=new Guid(g); foreach(Renderer r in v.Renderers) { if(f.EndsWith(".wav")&&!r.ClassID.ToString().StartsWith("80a33477")&&!r.FileTypeName.StartsWith("Wave (Mic")) continue; try { foreach(RenderTemplate t in r.Templates) if(t.TemplateGuid==G) { RenderArgs a=new RenderArgs(); a.OutputFile=f; a.RenderTemplate=t; a.Start=Timecode.FromFrames(0); a.Length=v.Project.Length; DateTime h=DateTime.Now; RenderStatus s=v.Render(a); w.WriteLine(r.FileTypeName+" | "+t.Name+" -> "+s+" "+(DateTime.Now-h).TotalSeconds+" s"); return; } } catch(Exception x) { w.WriteLine(r.FileTypeName+" "+x.Message); } } w.WriteLine("ABSENT "+g); }

}
