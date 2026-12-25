using System; using System.IO; using System.Text; using System.Reflection; using System.Collections; using System.Collections.Generic; using System.Globalization; using ScriptPortal.Vegas;
public class EntryPoint {
 static string D=@"C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\pov-armes\vegas_detaille\";
 StreamWriter w; 
 string Q(string s) { StringBuilder b=new StringBuilder("\""); foreach(char c in s??"") { if(c=='"'||c=='\\') b.Append('\\').Append(c); else if(c<32) b.Append(String.Format("\\u{0:x4}",(int)c)); else b.Append(c);} return b.Append("\"").ToString(); }
 string N(double d) { if(double.IsNaN(d)||double.IsInfinity(d)) return "null"; return d.ToString("R",CultureInfo.InvariantCulture); }
 string Val(object o) { if(o==null) return "null"; if(o is Timecode) return N(((Timecode)o).ToMilliseconds()*60/1000.0); if(o is bool) return (bool)o?"true":"false"; if(o is float||o is double||o is int||o is long||o is uint||o is short||o is byte) return N(Convert.ToDouble(o)); return Q(o.ToString()); }
 // proprietes simples de l'objet, sans les objets lies
 string Simple(object o) { List<string> L=new List<string>(); if(o==null) return "null"; L.Add("\"_type\":"+Q(o.GetType().Name));
  foreach(PropertyInfo p in o.GetType().GetProperties(BindingFlags.Public|BindingFlags.Instance)) { if(p.GetIndexParameters().Length>0||!p.CanRead) continue; Type t=p.PropertyType; if(!(t.IsPrimitive||t.IsEnum||t==typeof(string)||t==typeof(Timecode)||t==typeof(VideoMotionBounds)||t==typeof(VideoMotionVertex))) continue; try { object v=p.GetValue(o,null); if(v is VideoMotionBounds) { VideoMotionBounds b=(VideoMotionBounds)v; L.Add(Q(p.Name)+":["+N(b.TopLeft.X)+","+N(b.TopLeft.Y)+","+N(b.TopRight.X)+","+N(b.TopRight.Y)+","+N(b.BottomRight.X)+","+N(b.BottomRight.Y)+","+N(b.BottomLeft.X)+","+N(b.BottomLeft.Y)+"]"); } else if(v is VideoMotionVertex) { VideoMotionVertex b=(VideoMotionVertex)v; L.Add(Q(p.Name)+":["+N(b.X)+","+N(b.Y)+"]"); } else L.Add(Q(p.Name)+":"+Val(v)); } catch(Exception) {} }
  return string.Join(",",L.ToArray()); }
 string Obj(object o,params string[] extra) { if(o==null) return "null"; string s="{"+Simple(o); foreach(string e in extra) if(e!=null) s+=","+e; return s+"}"; }
 object G(object o,string n) { if(o==null) return null; try { PropertyInfo p=o.GetType().GetProperty(n); return p==null?null:p.GetValue(o,null); } catch(Exception) { return null; } }
 delegate string F1(object o);
 string Lst(string n,object c,F1 f) { List<string> L=new List<string>(); try { if(c is IEnumerable) foreach(object o in (IEnumerable)c) { try { L.Add(f(o)); } catch(Exception x) { L.Add(Q("ERREUR "+x.Message)); } } } catch(Exception x) { L.Add(Q("ERREUR "+x.Message)); } return "\""+n+"\":["+string.Join(",",L.ToArray())+"]"; }
 string Env(object e) { return Obj(e,Lst("Points",G(e,"Points"),delegate(object p){return Obj(p);})); }
 string Eff(object e) { if(e==null) return "null"; object ofx=G(e,"OFXEffect"); return Obj(e,"\"PlugIn\":"+Obj(G(e,"PlugIn")),Lst("Keyframes",G(e,"Keyframes"),delegate(object k){return Obj(k);}),ofx==null?null:Lst("Params",G(ofx,"Parameters"),delegate(object k){ object v=G(k,"Value"); return "{\"Name\":"+Q(""+G(k,"Name"))+",\"Value\":"+Q(""+v)+",\"Animated\":"+Val(G(k,"IsAnimated"))+"}"; })); }
 string Fade(object f) { return Obj(f,"\"Transition\":"+Eff(G(f,"Transition"))); }
 string Take(object k) { object m=G(k,"Media"); return Obj(k,"\"Media\":"+(m==null?"null":Obj(m,"\"Generator\":"+Eff(G(m,"Generator")),Lst("Effects",G(m,"Effects"),Eff)))); }
 string Motion(object m) { if(m==null) return "null"; return Obj(m,Lst("Keyframes",G(m,"Keyframes"),delegate(object k){return Obj(k);}),"\"Mask\":"+Obj(G(m,"Mask"))); }
 string Ev(object e) { return Obj(e,"\"Frames\":["+Val(G(e,"Start"))+","+Val(G(e,"Length"))+"]","\"FadeIn\":"+Fade(G(e,"FadeIn")),"\"FadeOut\":"+Fade(G(e,"FadeOut")),Lst("Takes",G(e,"Takes"),Take),"\"ActiveTake\":"+Val(G(G(e,"ActiveTake"),"Index")),Lst("Effects",G(e,"Effects"),Eff),Lst("Envelopes",G(e,"Envelopes"),Env),"\"Motion\":"+Motion(G(e,"VideoMotion"))); }
 string Tr(object t) { return Obj(t,"\"TrackMotion\":"+(G(t,"TrackMotion")==null?"null":Obj(G(t,"TrackMotion"),Lst("MotionKeyframes",G(G(t,"TrackMotion"),"MotionKeyframes"),delegate(object k){return Obj(k);}))),Lst("Effects",G(t,"Effects"),Eff),Lst("Envelopes",G(t,"Envelopes"),Env),Lst("Events",G(t,"Events"),Ev)); }
 void Dump(Vegas v,string veg,string o) { v.OpenProject(D+veg); Project P=v.Project;
  using(StreamWriter s=new StreamWriter(D+o,false,new UTF8Encoding(false))) { s.Write(Obj(P,"\"Video\":"+Obj(P.Video),"\"Audio\":"+Obj(P.Audio),Lst("Bus",P.BusTracks,Tr),Lst("Markers",P.Markers,delegate(object k){return Obj(k);}),Lst("Regions",P.Regions,delegate(object k){return Obj(k);}),Lst("Media",P.MediaPool,delegate(object k){return Obj(k);}),Lst("Tracks",P.Tracks,Tr))); }
  w.WriteLine("EXPORT "+veg+" longueur "+P.Length.ToMilliseconds()*60/1000+" pistes "+P.Tracks.Count); }
 public void FromVegas(Vegas vegas) { w=new StreamWriter(D+"export_log.txt"); w.AutoFlush=true; try {
   Dump(vegas,"ancien_copie.veg","ancien.json");
   vegas.NewProject(); Project P=vegas.Project; P.Audio.SampleRate=48000; P.Audio.BitDepth=24;
   Media m=new Media(D+"sonde.wav"); AudioTrack t=null; double pos=0;
   for(int i=0;i<10;i++) { t=new AudioTrack(P,P.Tracks.Count,"t"+i); P.Tracks.Add(t); t.Volume=1f; AudioEvent e=t.AddAudioEvent(Timecode.FromMilliseconds(pos),Timecode.FromMilliseconds(1000)); Take k=e.AddTake(m.GetAudioStreamByIndex(0)); e.Loop=false; e.FadeIn.Length=Timecode.FromFrames(0); e.FadeOut.Length=Timecode.FromFrames(0); if(i==0) w.WriteLine("normalize "+e.Normalize+" "+e.NormalizeGain+" panx "+t.PanX);
    try { if(i==1) e.FadeIn.Gain=.5f; if(i==2) e.AdjustPlaybackRate(.8,false); if(i==3) e.AdjustPlaybackRate(.8,true); if(i==4) e.PlaybackRate=.8; if(i==5) { e.PlaybackRate=.8; k.Offset=Timecode.FromMilliseconds(500); }
     if(i==6) { Envelope v=new Envelope(EnvelopeType.Pan); t.Envelopes.Add(v); v.Points[0].Y=.5; v.Points[0].Curve=CurveType.None; w.WriteLine("pan "+v.Min+" "+v.Max+" "+v.Points.Count); } if(i==7) t.PanX=.5f; if(i==8) { e.FadeOut.Curve=CurveType.Fast; e.FadeOut.Length=Timecode.FromMilliseconds(500); } if(i==9) e.SetNormalize(true,3.0); } catch(Exception x) { w.WriteLine("ERR "+i+" "+x.Message); }
    w.WriteLine(i+" len "+e.Length.ToMilliseconds()+" rate "+e.PlaybackRate+" off "+k.Offset.ToMilliseconds()); pos+=1500; }
   try { AudioBusTrack b=new AudioBusTrack(); P.BusTracks.Add(b); b.Description="ESSAI"; t.BusTrack=b; w.WriteLine("bus A "+P.BusTracks.Count+" "+b.Name); } catch(Exception x) { w.WriteLine("BUS A "+x.Message); w.WriteLine("n "+P.BusTracks.Count); foreach(BusTrack y in P.BusTracks) w.WriteLine(" bus "+y.Name+" "+y.Description+" "+y.GetType().Name); }
   string[] F=new string[]{"{607682E0-6E21-11D0-AEBC-00A0C9053912}","{00000006-0F56-11D2-9887-00A0C969725B}"}; pos=16000; Media m2=new Media(D+"clic.wav");
   foreach(string f in F) foreach(PlugInNode n in vegas.AudioFX) if((""+n.UniqueID).ToUpper()==f) { int np=0; foreach(EffectPreset z in n.Presets) np++; for(int i=1;i<np;i++) { AudioTrack u=new AudioTrack(P,P.Tracks.Count,"r"); P.Tracks.Add(u); u.Volume=1f; AudioEvent e=u.AddAudioEvent(Timecode.FromMilliseconds(pos),Timecode.FromMilliseconds(100)); e.AddTake(m2.GetAudioStreamByIndex(0)); e.Loop=false; e.FadeIn.Length=Timecode.FromFrames(0); e.FadeOut.Length=Timecode.FromFrames(0); try { Effect q=new Effect(n); u.Effects.Add(q); string nm=q.Presets[i].Name; q.Preset=nm; w.WriteLine("REV "+pos+" "+nm); } catch(Exception x) { w.WriteLine("REV ERR "+x.Message); } pos+=3000; } }
   { AudioTrack u=new AudioTrack(P,P.Tracks.Count,"fin"); P.Tracks.Add(u); u.Volume=1f; AudioEvent e=u.AddAudioEvent(Timecode.FromMilliseconds(pos),Timecode.FromMilliseconds(100)); e.AddTake(m2.GetAudioStreamByIndex(0)); }
   vegas.UpdateUI(); vegas.SaveProject(D+"sonde.veg"); REN(vegas,w,"df36241f-e8ea-4b07-9f3b-57008f18a944",D+"sonde_rendu.wav");

  } catch(Exception x) { w.WriteLine("ERREUR "+x); } w.WriteLine("FIN"); w.Close(); }
 void REN(Vegas v,StreamWriter w,string g,string f) { Guid G=new Guid(g); foreach(Renderer r in v.Renderers) { if(f.EndsWith(".wav")&&!r.ClassID.ToString().StartsWith("80a33477")&&!r.FileTypeName.StartsWith("Wave (Mic")) continue; try { foreach(RenderTemplate t in r.Templates) if(t.TemplateGuid==G) { RenderArgs a=new RenderArgs(); a.OutputFile=f; a.RenderTemplate=t; a.Start=Timecode.FromFrames(0); a.Length=v.Project.Length; DateTime h=DateTime.Now; RenderStatus s=v.Render(a); w.WriteLine(r.FileTypeName+" | "+t.Name+" -> "+s+" "+(DateTime.Now-h).TotalSeconds+" s"); return; } } catch(Exception x) { w.WriteLine(r.FileTypeName+" "+x.Message); } } w.WriteLine("ABSENT "+g); }


}
