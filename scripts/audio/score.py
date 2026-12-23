"""Marin by Eight. Original 64-bar instrumental, tempo 80 with a late backbeat."""
from synth import *
from voices import pluck, upright, tine, wash

beat=.75
bars=64
length=round(beat*4*bars*SR)
keys=np.zeros((length,2),np.float32)
beatBus=np.zeros_like(keys)
solo=np.zeros_like(keys)
bass=np.zeros_like(keys)
pad=np.zeros_like(keys)

def play(bus,sec,source,level=1.,p=0):
    i=round(sec*SR)%length
    end=i+len(source)
    x=np.outer(source,level*pan(p)).astype(np.float32)
    if end>length:
        bus[:end-length]+=x[length-i:]
        x=x[:length-i]
    bus[i:end]+=x

def kit():
    t=time(.51)
    kick=attack(t,.0011)*sine(56*t+1.62*(1-np.exp(-t*45)))*np.exp(-t*11.1)
    kick+=.069*noise(t,2100,4400)*np.exp(-t/.006)
    kick=filtr(np.tanh(kick*1.55),33,3500)
    # Layer the body of a small drum under the soft buzzing wires.
    snare=(.39*sine(187*t-1.15*np.exp(-t*74))+.253*sine(321*t))*np.exp(-19.8*t)
    snare+=.327*noise(t,770,6100)*np.exp(-t*17.4)*(.84+.15*sine(121*t))
    snare=filtr(echo(np.tanh(snare*1.32)*attack(t,.0008),[.009,.015,.03],[.43,.28,.13]),150,4900)
    rim=(sine(827*t)+.47*sine(1649*t)+.37*noise(t,850,7450))*np.exp(-69*t)
    rim+=.25*noise(t,1280,4500)*np.exp(-24*t)
    hats=[]
    for n in range(8):
        s=noise(t,5200,11600,3)
        hats.append((s*.55+.32*sine((8133+U(-170,170))*t))*
                    np.exp(-t*(U(30,57) if n<6 else 15))*attack(t,.0007))
    return kick,snare,rim,hats
kick,snare,rim,hats=kit()

chords={
 'Bb9':(34,[53,57,60,62]),'Aalt':(33,[52,55,61,65]),'Dm9':(38,[53,57,60,64]),
 'G13':(31,[53,59,64,69]),'Gm9':(31,[53,58,62,69]),'C13':(36,[52,58,62,69]),
 'F9':(41,[52,57,60,67]),'Cm9':(36,[51,55,58,62]),'F13':(41,[51,57,62,67]),
 'Am9':(33,[52,55,59,60]),'Dalt':(38,[54,60,63,69]),'F6':(41,[50,57,60,67]),
 'Eb9':(39,[50,55,58,65]),'D7':(38,[54,57,60,64]),'Gsus':(31,[53,57,60,62]),
 'Calt':(36,[52,58,61,68]),'Ehalf':(40,[50,55,58,62]),'Bb6':(34,[50,55,60,65]),
 'Gm7':(31,[50,53,58,65]),'C9':(36,[52,55,58,62]),'Fmaj':(41,[52,57,60,65])
}
A=[['Bb9'],['Aalt'],['Dm9'],['G13'],['Gm9'],['C13'],['F9'],['Cm9','F13']]
B=[['Am9'],['Dalt'],['Gm9'],['C9'],['F6'],['Ehalf','Aalt'],['Dm9'],['Gsus','G13']]
C=[['Eb9'],['D7'],['Gm9'],['C13'],['Am9'],['Dalt'],['Gm7'],['C13','Calt']]
sections=[A,A,B,A,C,B,A,A]
# Notes are (beat, pitch, articulation). Each phrase leaves the clacks room.
tune=[
 [(0,69,.68),(.59,72,.28),(1,74,1.15),(2.57,72,.63),(3.58,69,.21)],
 [(.013,67,.71),(1.1,65,.42),(1.58,64,1.35)],
 [(.58,65,.31),(1,69,.68),(2,72,.25),(2.61,76,1.14)],
 [(.022,74,1.41),(2,71,.39),(2.55,69,1.02)],
 [(0,70,1.07),(1.54,69,.42),(2.01,67,.72),(3.58,65,.26)],
 [(.14,64,.71),(1.52,67,.43),(2.2,62,1.27)],
 [(.55,60,.36),(1,64,.45),(1.57,67,.36),(2,69,1.2)],
 [(1.62,67,.35),(2.22,65,.77),(3.6,60,.21)]
]
reply=[
 [(.57,64,.51),(1.55,67,.39),(2,71,.57),(3.1,72,.49)],
 [(.03,69,1.4),(2.64,66,.63)],
 [(0,67,.52),(.58,65,.26),(1.,62,.85),(2.95,58,.7)],
 [(.16,60,1.76),(3.61,64,.28)],
 [(0,69,1.23),(1.57,67,.53),(2.92,64,.68)],
 [(1,62,.33),(1.6,64,.32),(2.12,61,1.2)],
 [(.0,62,.19),(.56,65,.29),(1,69,1.),(2.54,72,1.08)],
 [(.112,69,.44),(.62,67,.35),(1.33,65,.74)]
]
bridge=[
 [(0,67,.71),(1.61,65,.45),(2.07,63,1.34)],
 [(.51,62,.74),(1.62,66,.3),(2.08,69,1.1)],
 [(0,70,1.35),(2.52,67,.5),(3.26,65,.32)],
 [(1.4,64,.82),(2.59,62,.29),(3.01,60,.34)],
 [(1.07,64,.4),(1.63,67,.4),(2.53,71,.75)],
 [(.02,69,1.22),(1.61,66,.47),(2.69,63,.49)],
 [(0,62,1.3),(2.53,60,.45),(3.12,58,.33)],
 [(.01,57,.59),(1,55,.41),(1.57,58,1.),(3.5,61,.25)]
]
for bar in range(bars):
    part=bar//8; j=bar%8
    harmony=sections[part][j]
    start=bar*4*beat
    for slot,ch in enumerate(harmony):
        offset=start+slot*2*beat
        root,notes=chords[ch]
        two=len(harmony)==2
        hold=(1.82 if two else (2.35 if bar%2 else 2.88))*beat
        timing=U(-.02,.023) if bar>0 else .007
        for k,note in enumerate(notes):
            at=offset+timing+k*U(.008,.024)
            play(keys,at,tine(note,hold),.113*U(.78,1.14),-.25+.073*k)
            if (part in [2,3,4,6] or (part==0 and bar<3)) and k>0:
                play(pad,at+.05,wash(note,beat*(1.84 if two else 3.66)),.032,[-.1,.47,-.52,.08][k])
        if not two and part!=4 and bar<62:
            at=offset+beat*([2.62,2.52,3.03,2.56][bar%4])+U(-.012,.012)
            for k,note in enumerate(notes[1:]):
                play(keys,at+k*.013,tine(note,.47),.072*U(.63,1.1),.08*k)
        if 1<bar<63:
            play(bass,offset+.009,upright(root,1.20*beat),.245)
            if not two:
                accent=offset+[1.56,2.02,1.55,2.59][bar%4]*beat
                play(bass,accent,upright(root+(12 if bar%4==1 else 7),.41),.145)
                if bar%3!=2:
                    play(bass,offset+3.06*beat,upright(root,.42),.17)
                if bar%2:
                    nxt=chords[sections[(bar+1)//8][(bar+1)%8][0]][0]
                    play(bass,offset+3.61*beat,upright(nxt-1,.17),.118)
    # The drums follow the bass, but the backbeat is deliberately late.
    if 4<=bar<62 and bar not in [32,33,34,35]:
        if bar<60:
            for position,velocity in [[.0,1.],[1.57,.67],[2.55,.86]] if j%2==0 else [[0,1.],[.6,.55],[2.04,.84],[3.6,.48]]:
                if position!=0 and (j==7 or U()<.173): continue
                play(beatBus,start+position*beat+U(-.004,.006),kick,.407*velocity)
        for position in [1,3]:
            play(beatBus,start+beat*position+U(.021,.038),snare if bar>7 and bar<59 else rim,.173 if bar>7 and bar<59 else .112,-.063)
        if bar%4==3 and bar<59:
            play(beatBus,start+2.82*beat,snare,.045,.1)
            play(beatBus,start+3.58*beat,rim,.064,.19)
        for h in range(8):
            offBeat=h%2==1
            at=start+beat*(h/2+(.063 if offBeat else 0))+U(-.007,.009)
            play(beatBus,at,hats[int(U(6,8) if h==7 and j%2 else U(0,6))],(.026 if offBeat else .042)*U(.79,1.14),.22)
    if part>0 and bar<61:
        melody=bridge if part==4 else reply if part in (2,5) else tune
        for n,(pos,key,dur) in enumerate(melody[j]):
            if part in (2,7) and (n%2==0 and j%2==0): continue
            x=(pos*beat+start)+U(-.014,.023)
            level=U(.109,.156)
            if part in (2,4,7):
                play(solo,x,tine(key,dur*beat,1.31),level,.146)
            else:
                play(solo,x,pluck(key,dur*beat),level*1.49,.158)
                if part in (3,6) and dur>.71:
                    play(solo,x+.033,tine(key-12,dur*beat),.04,-.29)
    if bar in (0,2,6,7,15,23,46,49,55,60,62):
        play(solo,start+2.61*beat,pluck([74,69,77,67,69,67,69,69][j],.96),.106,.41)
        if bar%2==0:
            play(solo,start+3.32*beat,pluck([72,64,76,65,67,64,67,65][j],.63),.072,.28)

print('Voices rendered',flush=True)
# An eighth-note echo and dark plate reverb, wrapped to the beginning to loop.
wet=np.zeros_like(keys)
for k in range(2):
    reverb=room(keys[:,k]*.24+solo[:,1-k]*.31+beatBus[:,k]*.066+pad[:,k]*.12,1.6+k*.15,4830)
    wet[:,k]=reverb[:length]
    wet[:len(reverb)-length,k]+=reverb[length:]
    wet[:,k]+=.212*np.roll(solo[:,1-k],round(beat*SR*.747))+.096*np.roll(solo[:,k],round(beat*SR*1.504))
music=keys+pad+wet+solo
del keys,pad,wet,solo
# Near-imperceptible tape wow and vinyl grain. Keep the kick and bass stable.
index=np.arange(length,dtype=np.float64)
drift=9*sine(index*(69/length))+2*sine(index*(855/length))+.45*sine(index*(3956/length))
for k in range(2):
    music[:,k]=np.interp(index+drift,index,music[:,k])
    music[:,k]+=noise(index,1180,7410)*.00137
    for _ in range(730):
        i=int(U(0,length-61))
        music[i:i+60,k]+=noise(index[:60],499,3456)*np.exp(-.1*index[:60])*U(.001,.021)
del index,drift
music=np.tanh(music*1.51+beatBus*1.26+bass*1.35)
music=filtr(music,34,7876,order=3)
meter=pyln.Meter(SR)
print('Raw level',meter.integrated_loudness(music),flush=True)
music=music*gain(-16.8-meter.integrated_loudness(music))
music=.932*np.tanh(music/.932)
print('Done',meter.integrated_loudness(music),flush=True)
write('marin-by-eight',music,160,meta={'title':'Marin by Eight','album':'ZIPPER','artist':'ZIPPER Soundtrack'})
