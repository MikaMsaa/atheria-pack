# Enregistre la sortie audio par defaut de Windows (loopback WASAPI) dans un WAV jusqu'a ce que le fichier stop existe
# ou que la duree max soit atteinte. Ecrit l'heure de debut (epoch) dans <wav>.debut.txt pour caler l'image.
import sys, os, time, wave
import pyaudiowpatch as pa
wav, stop, dmax = sys.argv[1], sys.argv[2], float(sys.argv[3])
a = pa.PyAudio(); d = a.get_default_wasapi_loopback()
sr, ch = int(d['defaultSampleRate']), d['maxInputChannels']
w = wave.open(wav, 'wb'); w.setnchannels(ch); w.setsampwidth(2); w.setframerate(sr)
s = a.open(format=pa.paInt16, channels=ch, rate=sr, input=True, input_device_index=d['index'], frames_per_buffer=1024)
import threading
# un flux de silence sur la sortie garde le loopback actif (sinon read() bloque quand rien ne joue)
o = a.open(format=pa.paInt16, channels=ch, rate=sr, output=True)
fin = [False]
def silence():
    z = b'\0' * 1024 * ch * 2
    while not fin[0]: o.write(z)
threading.Thread(target=silence, daemon=True).start()
t0 = time.time(); open(wav + '.debut.txt', 'w').write(repr(t0))
n = 0
while time.time() - t0 < dmax and not os.path.exists(stop):
    b = s.read(1024, exception_on_overflow=False); w.writeframes(b); n += 1024
    # le loopback ne livre rien quand rien ne joue : on complete par du silence pour garder la synchro
    retard = (time.time() - t0) * sr - n
    if retard > sr * 0.2:
        k = int(retard); w.writeframes(b'\0' * k * ch * 2); n += k
fin[0] = True; s.stop_stream(); s.close(); w.close(); a.terminate()
print('fini', n / sr, 's')
