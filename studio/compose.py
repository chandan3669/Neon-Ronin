"""Original Neon Ronin score and effects. Rebuild with Python, NumPy, SciPy and ffmpeg."""
from pathlib import Path
import json
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

OUT = Path(__file__).resolve().parents[1] / 'dist' / 'audio'
OUT.mkdir(exist_ok=True)
S = 32000
rng = np.random.default_rng(508)
tau = 2 * np.pi
sin = np.sin

def clock(seconds):
    return np.arange(round(seconds*S)) / S

def filt(x, cut, kind='low'):
    return sosfilt(butter(3,cut,btype=kind,output='sos',fs=S),x,axis=0)

def noise(t,low,high):
    a=filt(rng.normal(size=len(t)), [low,high],'band')
    return a / np.std(a)

def env(t,attack=.002,release=.018):
    return np.minimum(1,t/attack)*np.minimum(1,(t[-1]-t)/release)

def wave(f,t):
    return sin(tau*f*t)

def sweep(a,b,t,power=1.):
    f = b + (a-b)*(1-t/t[-1])**power
    return sin(np.cumsum(f)*tau/S)

def hz(n):
    return 440*2**((n-69)/12)

def mp3(name, samples, rms=.166, bitrate='144k'):
    samples = filt(samples,32,'high')
    samples = np.tanh(samples*rms/np.std(samples)*1.09)*.92
    samples[:96] *= np.linspace(0,1,96)[:,None]
    samples[-96:] *= np.linspace(1,0,96)[:,None]
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(S),'-ac','2','-i','pipe:0',
                    '-c:a','libmp3lame','-b:a',bitrate,'-write_xing','1',str(OUT/(name+'.mp3'))],
                    input=samples.astype('<f4').tobytes(),check=True)
    print(name,round(len(samples)/S,2),'s',round(np.std(samples),3),'RMS')

def score(name,bpm,bars,kind):
    beat=60/bpm
    N=round(bars*4*beat*S)
    drums=np.zeros((N,2))
    bass=drums.copy()
    pads=drums.copy()
    melody=drums.copy()
    def add(bus,start,signal,amp,pan=0):
        idx=round((start*beat)*S)%N
        signal=signal[:,None]*np.array([1-pan,1+pan])*.8*amp
        n=min(len(signal),N-idx)
        bus[idx:idx+n]+=signal[:n]
        if n<len(signal):bus[:len(signal)-n]+=signal[n:]
    def note(bus,at,n,d,gain,timbre,pan=0):
        t=clock(beat*d)
        f=hz(n)
        p=tau*f*t
        if timbre=='pad':
            v=sum(sin(p*det*h+.4*sin(4*t+h))/h**1.6 for det in [.995,1.004] for h in range(1,6))*.48
            v*=env(t,.19,.4)
        elif timbre=='pluck':
            v=sin(p+2.4*sin(p*2)*np.exp(-20*t))+.18*sin(p*2.003)
            v*=env(t,.005)*np.exp(-9*t)
        elif timbre=='sub':
            v=np.tanh(1.4*sin(p)+.54*sin(2*p)+.43*sin(3*p)+.16*sin(5*p)*np.exp(-6*t))
            v*=env(t,.008,.045)
        else:
            q=p+.28*sin(tau*t*5.4)*np.minimum(1,3*t)
            v=sum(sin(q*h)/h**1.35 for h in range(1,8))+.57*sin(q*1.005)
            v*=env(t,.018,.08)*(.55+.45*np.exp(-6*t))
        add(bus,at,v,gain,pan)
    t=clock(.41)
    kick=(sin(tau*(49*t-3.4*np.exp(-48*t)))+.37*sin(tau*(98*t-5.1*np.exp(-57*t))))*np.exp(-10*t)
    kick+=.26*noise(t,2200,9200)*np.exp(-250*t)
    kick=np.tanh(kick*1.48)*env(t,.0006)
    snare=(.64*noise(t,1350,8200)*np.exp(-15*t)+sin(tau*(181*t-.57*np.exp(-52*t)))*np.exp(-25*t))*env(t,.0008)
    snare+=.2*noise(t,680,4200)*np.exp(-10*t)*env(t,.023,.1)
    hat=noise(t,6800,14300)*env(t,.001)
    # Tonal centre D minor. Bass octaves, syncopated melody and stereo plucks.
    harmony={
       38:[50,57,60,65,69],34:[46,53,57,62,65],41:[53,60,65,69,72],
       36:[48,55,58,64,67],33:[45,52,55,61,64],31:[43,50,53,58,62]}
    prog=([38,34,41,36,38,34,31,33] if kind!='boss' else [38,38,34,36,38,31,34,33])
    lead=[
        [(0,69,.6),(.75,72,.26),(1,74,1.55),(3,72,.49),(3.5,69,.46)],
        [(0,65,1.28),(1.5,62,.55),(2.25,65,.6),(3,69,.9)],
        [(0,72,.7),(.75,69,.4),(1.5,65,1.5),(3.25,69,.6)],
        [(0,67,1.1),(1.25,64,.4),(2,60,.89),(3.5,64,.37)],
        [(0,65,.4),(.5,69,.52),(1.5,74,.55),(2.25,77,.48),(3,76,1)],
        [(0,74,1.9),(2.5,69,.5),(3.25,65,.65)],
        [(0,67,1.1),(1.5,70,.7),(2.5,74,.68),(3.25,70,.66)],
        [(0,69,1.4),(1.5,64,.47),(2.5,61,1.25)]]
    for b in range(bars):
        k=b%8
        root=prog[k]; chord=harmony[root]; at=4*b
        for j,n in enumerate(chord):
            note(pads,at,n,4.68,.128 if kind=='menu' else .093,'pad',[-.3,.48,-.41,.24,.15][j])
        if kind=='menu':
            note(bass,at,root,3.7,.105,'pad')
            for j in [0,3,4,7]:
                note(melody,at+j*.5,chord[[1,2,3,4,3,1,0,2][j]]+12,1.45,.18,'pluck',(-1)**j*.34)
            if b%2==0:note(melody,at+2,chord[2]+12,1.8,.057,'lead')
            continue
        for j in range(4):
            if j%2==0 or b%8!=7 or j!=3:add(drums,at+j,kick,.89)
            if j in [1,3]:
                add(drums,at+j,snare,.57)
                add(drums,at+j+.036,snare,.079,-.5)
            add(drums,at+j+.5,hat*np.exp(-19*t),.108,.3)
            for m in [.25,.75]:
                if kind=='boss' or b>=4:add(drums,at+j+m,hat*np.exp(-53*t),.08,-.3)
        if b%4==3:
            for j in range(3):
                add(drums,at+3.25+j*.25,snare,.13+.07*j,j*.45-.5)
            add(drums,at+3.5,kick,.6)
        if k in [0,4]:
            tail=clock(1.25)
            add(drums,at,noise(tail,5200,14200)*env(tail,.002)*np.exp(-4*tail),.111,-.25)
        if b%8==7:
            tt=clock(beat*2)
            add(drums,at+2,noise(tt,2000,7900)*env(tt,.2,.1)*(tt/tt[-1])**3,.155,.33)
        for j in range(8):
            up = j in ([1,4,7] if kind=='boss' else [3,7])
            note(bass,at+j*.5,root+12*up,.438,.38 if not up else .264,'sub')
            n=chord[[1,2,4,3,1,3,2,0][j]]+12
            if kind=='boss' or b<8 or j%2:
                note(melody,at+j*.5,n,.69,.113 if b>=8 else .15,'pluck',(-1)**j*.45)
            if kind=='boss' and j%2==0:
                note(melody,at+j*.5+.25,n-12,.6,.13,'pluck',.26)
        if b>=8 or kind=='boss':
            for off,n,d in lead[k]:
                if kind=='boss':n=chord[int(off*2)%len(chord)]+(12 if b>=8 else 0)
                note(melody,at+off,n,d,.142,'lead',-.15)
        elif k in [0,4]:
            note(melody,at+1.5,chord[-1],1.75,.09,'lead',.06)
    # Beat-synced cross delay and reflections, wrap the tail into the loop.
    melody=melody+.237*np.roll(melody[:,::-1],round(.75*beat*S),axis=0)+.112*np.roll(melody,round(1.5*beat*S),axis=0)
    for delay in [.051,.076,.219]:
        pads+=np.roll(pads[:,::-1],round(delay*S),axis=0)*.17
    duck=np.ones((N,1)) if kind=='menu' else 1-.68*np.exp(-11*((np.arange(N)[:,None]/S)%beat))
    mp3(name,drums+(pads+bass)*duck+melody*(duck*.45+.55),.138 if kind=='menu' else .17)

def rainfall():
    t=clock(9.6)
    x=np.zeros((len(t),2))
    for side in range(2):
        x[:,side]=.4*noise(t,460,1350)+.4*noise(t,3100,7000)+.8*noise(t,100,450)
        for _ in range(216):
            tt=clock(rng.uniform(.03,.077))
            i=rng.integers(0,len(t)-len(tt))
            f=rng.uniform(880,3900)
            x[i:i+len(tt),side]+=env(tt,.001)*(sweep(f*.84,f,tt,2)*1.6+noise(tt,1600,6200))*np.exp(-84*tt)*rng.uniform(.24,1.32)
    mp3('rooftops',x,.107,'112k')

if __name__=='__main__':
    score('after-rain',96,8,'menu')
    score('glass-streets',128,24,'run')
    score('redline',144,16,'boss')
    rainfall()
