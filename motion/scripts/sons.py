# Sons doux générés : sonnerie de téléphone (marimba, deux notes) et "raté" (deux notes descendantes feutrées)
import numpy as np, soundfile as sf, sys
SR=44100
def note(f, d, dec=6.0, amp=0.5):
    t=np.arange(int(SR*d))/SR
    env=np.exp(-dec*t)*np.minimum(1,t/0.004)
    return amp*env*(np.sin(2*np.pi*f*t)+0.25*np.sin(2*np.pi*4*f*t)*np.exp(-20*t))
def seq(parts):
    out=np.zeros(int(SR*sum(p[1] for p in parts))+SR//2); pos=0
    for f,d in parts:
        n=note(f,d+0.3); out[pos:pos+len(n)]+=n[:len(out)-pos]; pos+=int(SR*d)
    return out/np.max(np.abs(out))*0.7
out=sys.argv[1]
sf.write(out+"/sonnerie.wav", seq([(1318.5,0.12),(1046.5,0.12),(1318.5,0.12),(1046.5,0.3)]), SR)
sf.write(out+"/rate.wav", seq([(392,0.16),(311.1,0.4)]), SR)
