"""Generate an original, simple piano vignette for Rody's campus performance."""
import numpy as np, wave, pathlib, subprocess, sys
sr=32000; duration=25.6; stereo=np.zeros((int(sr*duration),2),np.float32); rng=np.random.default_rng(15123)
# An original eight-measure vignette: gently syncopated arpeggios, no sampled melodies.
chords=[(50,57,64,65),(53,60,64,69),(48,55,62,64),(47,54,57,62),(46,53,60,65),(50,57,60,64),(43,50,57,62),(48,55,62,67)]
melody=[[(.30,72),(.96,74),(1.70,69)],[(.15,76),(1.04,72),(2.04,71)],[(.43,67),(1.25,74),(2.09,72)],[(.24,69),(.88,71),(1.72,66)],[(.45,65),(1.15,69),(1.89,72)],[(.18,74),(.87,71),(1.68,64)],[(.29,69),(1.08,67),(1.99,62)],[(.22,64),(1.11,67),(1.96,72)]]
second='--second' in sys.argv
if second:
 chords=[(45,52,59,60),(48,55,62,65),(43,50,57,60),(46,53,57,64),(50,57,60,65),(47,54,60,62),(45,52,57,64),(48,55,62,69)]
 melody=[[(.21,64),(1.16,71),(1.91,67)],[(.38,69),(1.01,72),(2.02,76)],[(.21,74),(1.22,67),(1.95,69)],[(.48,65),(1.24,72),(2.03,64)],[(.24,65),(.99,69),(1.85,74)],[(.35,71),(1.05,66),(2.11,62)],[(.20,64),(1.18,69),(2.02,71)],[(.25,67),(1.16,74),(2.0,69)]]
beat=.71 if second else .74

def note(start,midi,vel,hold):
 f=440*2**((midi-69)/12);length=min(duration-start,hold+1.1);n=max(0,int(length*sr));
 if n<=0:return
 t=np.arange(n)/sr;v=np.zeros(n);parts=[1,.48,.24,.13,.072,.035,.018]
 for k,a in enumerate(parts,1):
  if f*k>=sr*.46:continue
  freq=f*k*np.sqrt(1+.00019*k*k);decay=(.72+.010*(84-midi))/(1+.28*(k-1));v+=a*np.sin(2*np.pi*freq*t+rng.uniform(0,.035))*np.exp(-t/max(.13,decay))
 env=(1-np.exp(-t/.0055))*np.exp(-np.maximum(0,t-hold)*7.5);v*=env*vel*.14
 pan=np.clip((midi-60)/68,-.48,.48);i=int(start*sr);n=min(n,len(stereo)-i);stereo[i:i+n,0]+=v[:n]*np.sqrt((1-pan)/2);stereo[i:i+n,1]+=v[:n]*np.sqrt((1+pan)/2)
for bar,chord in enumerate(chords):
 t0=.18+bar*beat*4
 for j,ix in enumerate([0,1,2,3,1,2,3,2]):note(t0+j*beat/2,chord[ix],.48 if j%2==0 else .34,.6)
 for onset,key in melody[bar]:note(t0+onset,key,.69,.72 if bar!=7 else .95)
# Small room reflections and final fade, then normalize.
base=stereo.copy()
for delay,g in [(.067,.10),(.111,.085),(.19,.055),(.29,.038)]:
 n=int(sr*delay);stereo[n:]+=base[:-n,::-1]*g
fade=min(int(sr*.65),len(stereo));stereo[-fade:]*=np.linspace(1,0,fade)[:,None];stereo*=.68/max(.1,np.abs(stereo).max());
out=pathlib.Path('src/assets/rody-piano-evening.mp3' if second else 'src/assets/rody-piano.mp3');tmp=pathlib.Path('/tmp/rody-campus-piano.wav')
with wave.open(str(tmp),'wb') as w:w.setparams((2,2,sr,0,'NONE','not compressed'));w.writeframes((stereo*32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg','-v','error','-y','-i',str(tmp),'-c:a','libmp3lame','-b:a','64k',str(out)],check=True)
