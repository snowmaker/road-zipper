"""Shared synthesis utilities. All audio in this project is generated from scratch."""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal
import soundfile as sf
import pyloudnorm as pyln

SR = 44100
TAU = 2*np.pi
random = np.random.default_rng(471)
U = random.uniform
WORK = Path('build/audio')
DEST = Path('web/assets/audio')
for p in (WORK, DEST): p.mkdir(exist_ok=True,parents=True)

def time(seconds, rate=SR):
    return np.arange(round(seconds*rate),dtype=np.float64)/rate

def hz(note):
    return 440*2**((note-69)/12)

def sine(x): return np.sin(x*TAU)

def gain(db): return 10**(db/20)

def filtr(samples,lo=0,hi=0,order=2,rate=SR):
    def cut(data,f,b):
        return signal.sosfilt(signal.butter(order,f,btype=b,fs=rate,output='sos'),data,axis=0)
    if lo: samples=cut(samples,lo,'highpass')
    if hi: samples=cut(samples,hi,'lowpass')
    return samples

def noise(t,lo=0,hi=0,order=2):
    n=filtr(random.normal(size=len(t)),lo,hi,order)
    return n/max(1e-6,n.std())

def attack(t,a=.012): return 1-np.exp(-t/max(a,.00001))
def release(t,end,r=.1): return np.exp(-np.maximum(t-end,0)/r)
def pan(x):
    return np.array([np.sqrt((1-x)/2),np.sqrt((1+x)/2)])

def echo(x, seconds, levels):
    wet=np.copy(x)
    for d,l in zip(seconds,levels):
        n=round(d*SR)
        wet[n:]+=x[:-n]*l
    return wet

def peak(x,db=-1.5):
    return x*(gain(db)/max(.00001,np.abs(x).max()))

def room(x,decay=1.65,tone=4800):
    # A diffuse, damped tail with a small cluster of early reflections.
    t=time(decay)
    ir=noise(t,187,tone,2)*np.exp(-6.3*t/decay)*attack(t,.027)
    ir[:round(.018*SR)]=0
    ir/=np.sqrt(np.sum(ir*ir))
    for ms,amount in [(26,.32),(47,.19),(63,-.13),(82,.13)]:
        ir[round(ms*.001*SR)]+=amount
    y=signal.oaconvolve(x,ir,mode='full')
    return y

def write(name,x,mp3=0,rate=SR,meta=None):
    path=(WORK if mp3 else DEST)/(name+'.wav')
    sf.write(path,x,rate,subtype='PCM_16')
    if mp3:
        args=['ffmpeg','-y','-loglevel','error','-i',str(path),'-codec:a','libmp3lame','-b:a',str(mp3)+'k']
        if meta:
            for k,v in meta.items(): args+=['-metadata',k+'='+v]
        subprocess.run(args+[str(DEST/(name+'.mp3'))],check=True)
    print(name,'%.2f s'% (len(x)/rate),'peak %.2f dB'%(20*np.log10(max(1e-7,np.abs(x).max()))),flush=True)
