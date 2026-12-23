"""Generate both halves of a parallel wiper sweep to this game's crank speed.

PYTHONPATH=scripts/audio python3 scripts/audio/wipers.py [output-folder]
"""
from synth import *
import sys
duration=.5/.736
T=time(duration)
u=T/duration
velocity=np.sin(np.pi*u)
travel=.5-.5*np.cos(np.pi*u)
dest=Path(sys.argv[1]) if len(sys.argv)>1 else DEST
dest.mkdir(exist_ok=True,parents=True)

def transient(stamp, freq, length, power):
    d=np.maximum(T-stamp,0)
    t=attack(d,.00086)*np.exp(-d/length)
    phase=(freq*d-.12*np.exp(-d*1000))
    x=.83*sine(phase)+.33*sine(phase*1.879)+.24*sine(phase*2.73)
    return (x+.33*noise(d,365,2190))*t*power

def sweep(go):
    # Rubber flexes at the turn. The return stroke drags less water.
    k=1 if go else -1
    stop=transient(.002,136+9*k,.025,.95)+transient(.014,312+19*k,.011,.47)
    stop+=transient(.033,178+7*k,.02,.24)
    stop*=1 if go else .789
    # The motor turns continuously while its load follows the crank.
    x=166*T+1.84*velocity+.023*sine(36*T)
    motor=(.099*sine(x)+.042*sine(x*2)+.016*sine(x*4))*(.48+.4*velocity)
    # A narrow wet lip breaks contact in clusters. Center the highest
    # frequencies in the fastest part of the stroke.
    rubber=noise(T,162,496)*.105+noise(T,358,1060)*.072
    droplets=abs(noise(T,8,67))
    water=(.044*noise(T,630,1576)+.019*noise(T,1770,4070))*(1.19 if go else .83)
    air=.011*noise(T,2720,5440)
    rub=(rubber+water*(.44+.16*droplets)+air)*(.884+.116*sine(5.3*travel))
    edge=np.exp(-np.square((u-.116)/.068))+.783*np.exp(-np.square((u-.89)/.074))
    pitch=(272+36*k+37*velocity+12*noise(T,20,106))*1.304
    z=np.cumsum(pitch)/SR
    squeak=(sine(z)+.39*sine(1.967*z)+.17*sine(2.919*z))*edge*.104
    blade=stop+motor+(rub+squeak)*velocity**.58
    blade=filtr(np.tanh(blade*1.07),61,5280)
    blade=echo(blade,[.009,.021],[.108,.064])*attack(T,.002)
    blade*=np.clip((duration-T)/.021,0,1)
    wave=signal.resample_poly(blade,1,2)
    wave=peak(wave,-3.3 if go else -4.57)
    wave[[0,-1]]=0
    filename=dest/('sweep-out.wav' if go else 'sweep-in.wav')
    sf.write(filename,wave,SR//2,subtype='PCM_16')
    print(filename,'%.6fs'%(2*len(wave)/SR),'rms %.1f dB'%(10*np.log10(np.mean(wave*wave))))
    return wave
outward=sweep(True)
home=sweep(False)
