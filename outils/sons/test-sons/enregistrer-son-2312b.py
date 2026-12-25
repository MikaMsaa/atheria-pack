# Copie corrigee d'enregistrer-son-2312.py (23/12 apres-midi) : la sortie par defaut est devenue SteelSeries Sonar
# Gaming 8 canaux 96 kHz ; le flux de silence s'ouvre maintenant sur le peripherique WASAPI de sortie (meme nombre de
# canaux que le loopback) et on n'ecrit que les canaux 0-1 (stereo) ; le niveau crete des autres canaux va dans
# <wav>.canaux.txt pour verifier qu'on ne perd rien.
import sys, os, time, wave, threading
import numpy as np
import pyaudiowpatch as pa
wav, stop, dmax = sys.argv[1], sys.argv[2], float(sys.argv[3])
a = pa.PyAudio(); d = a.get_default_wasapi_loopback()
w_api = a.get_host_api_info_by_type(pa.paWASAPI); dout = a.get_device_info_by_index(w_api['defaultOutputDevice'])
sr, ch = int(d['defaultSampleRate']), d['maxInputChannels']
w = wave.open(wav, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
s = a.open(format=pa.paInt16, channels=ch, rate=sr, input=True, input_device_index=d['index'], frames_per_buffer=1024)
o = a.open(format=pa.paInt16, channels=int(dout['maxOutputChannels']), rate=sr, output=True, output_device_index=dout['index'])
fin = [False]
def silence():
    z = b'\0' * 1024 * int(dout['maxOutputChannels']) * 2
    while not fin[0]: o.write(z)
threading.Thread(target=silence, daemon=True).start()
crete = np.zeros(ch)
t0 = time.time(); open(wav + '.debut.txt', 'w').write(repr(t0))
n = 0
while time.time() - t0 < dmax and not os.path.exists(stop):
    b = np.frombuffer(s.read(1024, exception_on_overflow=False), dtype=np.int16).reshape(-1, ch)
    crete = np.maximum(crete, np.abs(b.astype(np.int32)).max(0))
    w.writeframes(np.ascontiguousarray(b[:, :2]).tobytes()); n += len(b)
    retard = (time.time() - t0) * sr - n
    if retard > sr * 0.2:
        k = int(retard); w.writeframes(b'\0' * k * 4); n += k
fin[0] = True; s.stop_stream(); s.close(); w.close(); a.terminate()
open(wav + '.canaux.txt', 'w').write('crete par canal (int16) : ' + ' '.join(str(int(c)) for c in crete) + '\n')
print('fini', n / sr, 's', 'crete', crete)
