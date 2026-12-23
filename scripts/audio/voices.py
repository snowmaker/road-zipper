"""Instruments used for the album loop and film coda."""
from synth import *
from functools import lru_cache

@lru_cache(maxsize=96)
def tine(note,hold,accent=1):
    f=hz(note)
    t=time(hold+.63)
    ph=f*t+.0017*sine(4.2*t)
    # A felt hammer excites a flexible tine next to a pickup.
    shimmer=.52*sine(3.002*ph)*np.exp(-t/.37)*accent+.26*sine(ph*.997)*np.exp(-t/.9)
    body=sine(ph+shimmer*.24)+.092*sine(2.006*ph+.07)*np.exp(-t*.92)
    ping=.245*sine(3.033*ph+.074)*np.exp(-t*6.7)*accent
    click=noise(t,500,3900)*np.exp(-t*165)*.091
    trem=1+.057*sine(t*3.38+note*.017)
    env=attack(t,.0053)*np.exp(-t/(1.7*(300/f)**.31))*release(t,hold,.089)
    return np.tanh((body+ping+click)*1.03)*trem*env

@lru_cache(maxsize=96)
def pluck(note,hold):
    f=hz(note)
    t=time(hold+1.15)
    ph=t*f+.023*sine(t*4.72)*attack(t,.4)+.051*(1-np.exp(-t*36))
    x=np.zeros_like(t)
    for n in range(1,12):
        partial=sine(n*ph*(1+.000071*n*n)+.066*n)
        x+=partial*np.exp(-t*(1.87+.46*n))*np.sin(n*1.15)/n**1.24
    x+=.038*noise(t,900,5200)*np.exp(-t/.019)
    return filtr(x*attack(t,.0038)*release(t,hold,.19),80,4400)

@lru_cache(maxsize=56)
def upright(note,hold):
    f=hz(note)
    t=time(hold+.3)
    ph=t*f+.086*(1-np.exp(-t*29))
    x=sine(ph)*.85+sine(ph*2)*.33*np.exp(-t*.8)+sine(3*ph-.09)*.275*np.exp(-t*2.8)
    x+=.146*sine(ph*4)*np.exp(-t*5)+.11*noise(t,100,1700)*np.exp(-t/.033)
    return np.tanh(1.3*x)*np.exp(-t/.952)*attack(t,.005)*release(t,hold,.041)

@lru_cache(maxsize=36)
def wash(note,hold):
    t=time(hold+2.36)
    a=hz(note)*t
    x=.42*sine(a*1.003)+.37*sine(a*.997+.23)+.26*sine(2.001*a+.11)
    return x*attack(t,.21)*release(t,hold,.43)*(.94+.06*sine(.58*t))

