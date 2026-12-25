import numpy as np,wave
def lire(f):
    w=wave.open(f); n=w.getnframes(); c=w.getnchannels(); s=w.getsampwidth(); b=np.frombuffer(w.readframes(n),np.uint8).reshape(-1,s); v=np.zeros((len(b),4),np.uint8); v[:,4-s:]=b; return (v.view('<i4')[:,0]/2**31).reshape(-1,c),w.getframerate()
