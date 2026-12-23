"""Original physical and modal sketches of ZIPPER's field sounds, no samples required."""
from synth import *

def save(name,x,db=-2,rate=29400,loop=False):
    # Downsample once after nonlinear processing. Keep cycles periodic through the filter.
    if rate!=SR:
        n=882
        if loop:x=np.pad(x,(n,n),mode='wrap')
        ratio=np.gcd(rate,SR)
        x=signal.resample_poly(x,rate//ratio,SR//ratio)
        if loop:x=x[round(n*rate/SR):-round(n*rate/SR)]
    if not loop:
        n=round(rate*.025)
        x[-n:]*=np.linspace(1,0,n)
    write(name,peak(x,db),rate=rate)

def cycle(x,seconds,cross=.28):
    n=round(seconds*SR)
    k=round(cross*SR)
    y=x[-n-k:-k].copy()
    slide=np.linspace(0,1,k)
    y[:k]=y[:k]*np.sin(slide*np.pi/2)+x[-k:]*np.cos(slide*np.pi/2)
    return y

def diesel():
    # Six cylinders, one injection every 120 degrees, 960 rpm.
    t=time(7)
    pulse=np.zeros_like(t)
    for i in range(325):
        j=round((i/48+.0009*sine(i/42)+U(-.00026,.00026))*SR)+200
        power=[1.06,.88,1.,.97,1.12,.92][i%6]*U(.926,1.08)
        a=time(.094)
        short=np.exp(-a*171)
        piston=(sine(99*a-.41*np.exp(-a*440))+.35*sine(176*a))*np.exp(-a*41)
        bark=short*(.61*sine(335*a)+.74*noise(a,170,1420))*.36
        tappet=noise(a,500,4200)*.148*np.exp(-np.abs(.002-a)*1450)
        valves=noise(a,1060,4800)*np.exp(-np.abs(.008-a)*908)*.092
        pulse[j:j+len(a)]+=power*(piston+bark+tappet+valves)*attack(a,.00045)
    crank=16*t+.013*sine(1.13*t)
    blow=(.79*sine(3*crank+.13)+.43*sine(6*crank)+.15*sine(9*crank))
    engine=filtr(pulse*.91+blow,36,3100)+noise(t,68,180)*.136+noise(t,475,1750)*.034
    engine=np.tanh(engine*.86)+.027*noise(t,1030,4380)+.049*noise(t,130,370)
    # Crossfade exactly four extra revolutions to avoid clicks.
    save('diesel',cycle(filtr(engine,35,4300),5,.25),-3,22050,True)
    t=time(6)
    x=noise(t,322,1415)*.044+noise(t,1200,2730)*.019
    ph=208*t+.21*sine(1.75*t)+.019*sine(13*t)+.026*sine(38*t)
    x+=(.24*sine(ph)+.162*sine(2*ph+.18)+.052*sine(3*ph+.23)+.018*sine(ph*6))*(.81+.135*sine(8*t))
    x+=.097*sine(115*t+.08*sine(5*t))+.12*noise(t,114,220)
    save('pump',cycle(x,4,.25),-5,22050,True)

def resonance(t,frequencies,lengths,strengths):
    x=np.zeros_like(t)
    for f,d,g in zip(frequencies,lengths,strengths):
        x+=sine((f*U(.985,1.018))*t+U(-.025,.025))*g*np.exp(-t/d)
    return x

def strike():
    for i in range(4):
        t=time(.45)
        bottom=resonance(t,[76,132,186,320],[.049,.042,.032,.023],[.49,.73,.45,.6])
        latch=resonance(t,[610,938,1404,2590,3837],[.023,.046,.031,.028,.027],[.472,.324,.24,.164,.068])
        latch+=noise(t,570,5100)*.604*np.exp(-t/.0052)
        grit=noise(t,250,1270)*np.exp(-t/.02)
        clang=np.roll(latch,round(SR*U(.010,.019)))+latch*.66
        x=filtr((bottom+clang+grit*.28)*attack(t,.00041),37,6420)
        x=echo(x,[.026,.061,.097],[.183,-.078,.029])
        save('seat'+str(i),np.tanh(x*.95),-2)
    t=time(.26)
    flange=resonance(t,[261,477,935,1946],[.013,.022,.012,.015],[.31,.48,.33,.29])
    rubber=noise(t,185,2400)*np.exp(-t/.012)*.52
    save('grip',echo((rubber+flange)*attack(t,.001),[.021],[.44]),-4)
    t=time(.68)
    rim=resonance(t,[46,67,88,150,319],[.054,.065,.046,.058,.037],[.46,.8,.43,.32,.22])
    bump=noise(t,82,890)*.53*np.exp(-t/.027)
    save('joint',echo((rim+bump)*attack(t,.002),[.043,.076],[.51,-.16]),-2,22050)
    t=time(1.08)
    panel=resonance(t,[80,187,330,680,1461,2758],[.082,.039,.087,.129,.111,.24],[.6,.7,.94,.74,.38,.2])
    snap=noise(t,87,4900)*np.exp(-t/.034)
    glass=np.zeros_like(t)
    for k in range(19):
        start=U(.047,.42)
        f=U(1760,6900)
        glass+=sine(f*t)*np.exp(-np.abs(t-start)/.0043)*.57
    save('mirror',echo(np.tanh((panel+snap+glass)*.92)*attack(t,.00032),[.14,.27,.32],[.26,.085,.048]),-1.6)
    t=time(.89)
    # Pressure relief valve as the crew brings the machine to a stop.
    vent=noise(t,530,5600,3)*np.exp(-t*6.9)+.36*noise(t,200,4510)*np.exp(-np.abs(t-.184)*15)
    save('vent',vent*attack(t,.022),-2)

def airhorn():
    # A pair of air columns, reed breakup and an audible bloom in the bay.
    t=time(8.4)
    x=0
    for k,f in enumerate([104.06,156.12]):
        h=t.clip(.013*k)-.013*k
        stage=np.exp(-h*6.53)
        ph=h*f+1.21*stage+.079*sine(3.7*h)+.16*sine(.54*h)-.82*np.maximum(0,h-3.42)**2
        voice=0
        for n,p in enumerate([1,.57,.33,.308,.2,.165,.076,.067,.031,.014,.019,.009,.008],1):
            voice+=sine(n*ph+U())*p*(1-stage**(.4+.133*n))
        voice+=.036*noise(t,360,1350)
        x+=np.tanh(voice)*(.85-.23*k)*(.958+.022*sine(4.47*h)+.034*sine(1.78*h))*attack(h,.065)*release(h,3.59-.19*k,.121)
    tail=room(x,4.47,1760)[:len(x)]*.148
    hall=echo(x,[.066,.39,.94,1.79,2.35,3.71],[.23,.106,.214,-.096,.062,.021])
    save('fog-signal',filtr(hall+tail,69,1920),-2,22050)
    for short in [0,1]:
        t=time(.65 if short else .98)
        result=0
        for f in ([398,503] if short else [286,357]):
            ph=t*f+.17*np.exp(-t*49)+.006*sine(11*t)
            v=0
            for n,amp in enumerate([.83,1,.68,.51,.47,.28,.17,.13,.11,.07,.05],1):
                v+=sine(n*ph+U())*amp
            result+=np.tanh(v*.85)*attack(t,.009)*release(t,(.136 if short else .336)+U(-.012,.016),.028)
        save('hello' if short else 'honk',echo(result,[.061,.153,.36],[.25,.152,.042]),-4)

def outside():
    t=time(12)
    wind=(noise(t,49,135)*.65+noise(t,194,487)*.29+noise(t,565,1990)*.14+noise(t,2000,6100)*.052)
    wind*=.85+.065*sine(.55*t)+.11*sine(.2223*t)+.028*sine(1.07*t)
    wind+=noise(t,539,594,4)*np.maximum(0,.047+.033*sine(.41*t))
    save('air',cycle(wind,9),-1,22050,True)
    swell=noise(t,53,412)*(.53+.12*sine(t*.42))
    crest=noise(t,328,3720)*(.164+.08*sine(t*.27)+.09*sine(t*.419))
    save('water',cycle(swell+crest,10),-1,22050,True)
    shower=noise(t,508,5760)*.15+noise(t,120,910)*.13+noise(t,5800,10200)*.036
    for i in range(1600):
        a=time(U(.01,.039))
        start=int(U(0,len(t)-len(a)))
        f=U(700,5900)
        drop=.7*noise(a,590,5640)+sine(a*f+a**2*U(-9000,9850))*.47
        shower[start:start+len(a)]+=drop*attack(a,.000321)*np.exp(-a/U(.002,.009))*U(.15,.59)
    save('rain',cycle(shower,8),-1,29400,True)
    for i in range(2):
        # A vehicle crossing the line of sight. Tire hiss, slipstream and exhaust.
        t=time(2.)
        d=t-.97
        phase=(t*U(95,177)-np.sqrt(.082+d*d)*11)
        passby=(noise(t,200,1760)*.81+noise(t,770,6730)*.321+.41*sine(phase)+.19*sine(phase*3.01))
        passby=filtr(passby,0,7500 if i else 2300)
        passby*=np.exp(-np.abs(d)**1.51*4.3)
        passby+=noise(t,97,340)*np.exp(-((d-.17)*3.8)**2)*.61
        save('tires'+str(i),passby*attack(t,.047),-1)

def gulls():
    for i in range(3):
        t=time(3.3)
        call=np.zeros_like(t)
        for j,on in enumerate(([.022,.83,1.22],[.017,.57],[.012,.34,.67,1.27])[i]):
            length=.75 if j==0 and i==0 else (.53-j*.07 if i==1 else U(.233,.356))
            a=time(length+.134)
            p=np.clip(a/length,0,1)
            pitch=U(781,894)-j*67
            hz=pitch*(.68+.44*(1-np.exp(-p*13))-.4*p**2.53+.008*sine(24*a)+.019*sine(7*a))
            ph=np.cumsum(hz+.016*noise(a,90,180)*hz)/SR
            waver=.054*sine(1.53*ph)*(.52+.44*sine(9*a))
            rasp=sine(ph*2+waver)*.32+sine(ph*3-waver)*.16+sine(ph*5)*.06+noise(a,870,3720)*.074
            cry=(sine(ph)+rasp)*attack(a,.042)*release(a,length-.071,.046)*(.93+.047*sine(19*a))
            start=int(on*SR)
            call[start:start+len(a)]+=cry*(1-j*.13)
        call=echo(call,[.06,.24,.51],[.14,.073,.038])
        call+=room(call,1.3,4220)[:len(t)]*.13
        save('gull'+str(i),call,-4,22050)

if __name__=='__main__':
    diesel();strike();airhorn();outside();gulls()
