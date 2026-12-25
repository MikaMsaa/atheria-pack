import re
s=open('sonde.cs',encoding='utf-8-sig').read()
s=re.sub(r'\n   foreach\(PlugInNode n in vegas\.AudioFX\).*?\n','\n',s)
s=re.sub(r'\n   foreach\(PropertyInfo p in typeof\(Proj.*?\n','\n',s)
a=s.index('   AudioBusTrack b='); e=s.index('   vegas.UpdateUI(); REN')
s=s[:a]+r'''   try { AudioBusTrack b=new AudioBusTrack(); P.BusTracks.Add(b); b.Description="ESSAI"; t.BusTrack=b; w.WriteLine("bus A "+P.BusTracks.Count+" "+b.Name); } catch(Exception x) { w.WriteLine("BUS A "+x.Message); w.WriteLine("n "+P.BusTracks.Count); foreach(BusTrack y in P.BusTracks) w.WriteLine(" bus "+y.Name+" "+y.Description+" "+y.GetType().Name); }
   string[] F=new string[]{"{607682E0-6E21-11D0-AEBC-00A0C9053912}","{00000006-0F56-11D2-9887-00A0C969725B}"}; pos=16000; Media m2=new Media(D+"clic.wav");
   foreach(string f in F) foreach(PlugInNode n in vegas.AudioFX) if((""+n.UniqueID).ToUpper()==f) { int np=0; foreach(EffectPreset z in n.Presets) np++; for(int i=1;i<np;i++) { AudioTrack u=new AudioTrack(P,P.Tracks.Count,"r"); P.Tracks.Add(u); u.Volume=1f; AudioEvent e=u.AddAudioEvent(Timecode.FromMilliseconds(pos),Timecode.FromMilliseconds(100)); e.AddTake(m2.GetAudioStreamByIndex(0)); e.Loop=false; e.FadeIn.Length=Timecode.FromFrames(0); e.FadeOut.Length=Timecode.FromFrames(0); try { Effect q=new Effect(n); u.Effects.Add(q); string nm=q.Presets[i].Name; q.Preset=nm; w.WriteLine("REV "+pos+" "+nm); } catch(Exception x) { w.WriteLine("REV ERR "+x.Message); } pos+=3000; } }
   { AudioTrack u=new AudioTrack(P,P.Tracks.Count,"fin"); P.Tracks.Add(u); u.Volume=1f; AudioEvent e=u.AddAudioEvent(Timecode.FromMilliseconds(pos),Timecode.FromMilliseconds(100)); e.AddTake(m2.GetAudioStreamByIndex(0)); }
'''+s[e:]
s=s.replace('REN(vegas,w,"df','vegas.SaveProject(D+"sonde.veg"); REN(vegas,w,"df')
open('sonde2.cs','w',encoding='utf-8-sig').write(s)
import numpy as np,wave
x=np.zeros(4800); x[100]=.9
w=wave.open('clic.wav','wb'); w.setnchannels(1); w.setsampwidth(3); w.setframerate(48000); w.writeframes((x*(2**23-1)).astype('<i4').reshape(-1,1).view(np.uint8).reshape(-1,4)[:,:3].tobytes()); w.close()
