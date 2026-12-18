"""Render an indexed mono PCM bank for low-latency, polyphonic game sounds."""
from compose import OUT, S, rng, tau, env, noise, clock, sin, wave, sweep, filt, hz
import numpy as np
from scipy.io import wavfile
import json

clips=[]
index={}
frames=0
def put(name,x):
    global frames
    x=filt(x,55,'high')
    x/=np.max(np.abs(x))
    x=np.tanh(1.67*x)*.93*env(clock(len(x)/S),.0018,.009)
    length=len(x)
    index[name]=[round(frames/S,6),round(length/S,6)]
    clips.extend([x,np.zeros(640)])
    frames += length+640

def bell(f,t,ring=8,tone=1):
    ret=np.zeros_like(t)
    for partial,power in [(1,1),(2.008,.39),(2.995,.18),(4.12,.17),(5.46,.063)]:
        ret+=power*wave(f*partial,t)*np.exp(-t*ring*(.48+.32*partial))
    return ret*env(t,.002)
def hum(t,f):
    return sin(tau*f*t+sin(125*t)*2.2)*np.exp(-6*t)
def arp(name,notes,delay,speed=6):
    t=clock(.63+delay*(len(notes)-1))
    x=t*0
    for j,n in enumerate(notes):
        a=int(j*delay*S)
        tt=t[:len(t)-a]
        x[a:]+=bell(hz(n),tt,speed)+.42*wave(hz(n-12),tt)*np.exp(-speed*tt)*env(tt,.005)
    put(name,x)

t=clock(.15)
put('press',sweep(640,1120,t,3)*np.exp(-47*t)+.72*bell(1460,t,28))
put('step',noise(t,1200,5600)*np.exp(-67*t)*.3+sweep(420,105,t,5)*np.exp(-53*t)+.31*bell(620,t,66))
t=clock(.28)
put('land',noise(t,160,1800)*np.exp(-21*t)*.45+.76*sweep(290,59,t,6)*np.exp(-25*t)+.18*noise(t,3700,8200)*np.exp(-30*t))
put('jump',noise(t,350,1900)*env(t,.011)*np.exp(-18*t)*.5+sweep(196,672,t,1.4)*np.exp(-11*t)+.44*sweep(552,1410,t,1.6)*np.exp(-16*t))
t=clock(.42)
put('double',.42*noise(t,1200,8700)*env(t,.022)*np.exp(-14*t)+sweep(470,1350,t,2)*np.exp(-8*t)+.38*bell(1320,t,8))
put('shard',bell(hz(81),t,11)+.39*bell(hz(88),t,13))
put('slash',.68*noise(t,3200,8500)*np.exp(-((t-.034)/.035)**2)+noise(t,350,2700)*np.exp(-((t-.072)/.049)**2)+.6*sweep(1510,89,t,6)*np.exp(-14*t)+.32*bell(1320,t,13))
put('return',.73*noise(t,1000,5300)*np.exp(-((t-.05)/.04)**2)+.62*noise(t,230,1700)*np.exp(-((t-.084)/.059)**2)+.56*sweep(2160,270,t,5)*np.exp(-13*t)+.24*bell(2020,t,10))
t=clock(.76)
put('parry',bell(880,t,5)+.66*bell(1320,t,6)+.2*bell(2460,t,8)+1.3*noise(t,1600,7600)*np.exp(-31*t)+.65*sweep(440,2280,t,4)*np.exp(-9*t))
put('damage',.83*hum(t,152)+noise(t,130,2800)*np.exp(-14*t)*.55+sweep(204,42,t,3)*np.exp(-6*t)+.47*wave(433,t)*np.exp(-10*t))
put('gate',.67*noise(t,1200,9100)*np.exp(-12*t)+sweep(348,45,t,7)*np.exp(-11*t)+sum(np.roll(bell(f,t,18),i*690)*.36 for i,f in enumerate([1410,2080,2700,1120,3280])))
put('drone',.92*noise(t,120,1600)*np.exp(-8*t)+.73*sweep(245,49,t,6)*np.exp(-6*t)+.5*sweep(1530,270,t,4)*np.exp(-8*t)*np.sign(wave(36,t)))
put('rocket',noise(t,200,1700)*env(t,.23,.27)*.5+sweep(170,852,t,1.7)*env(t,.15,.2)*.38+.4*bell(440,t,9))
put('shield',bell(548,t,6)+.5*sweep(275,1096,t,3)*np.exp(-4*t)+.48*bell(822,t,8))
put('block',.5*noise(t,320,5100)*np.exp(-15*t)+.7*hum(t,272)+.45*bell(548,t,5)+sweep(603,140,t,3)*np.exp(-10*t))
put('combo',bell(660,t,10)+.31*bell(1320,t,8)+.27*bell(880,t,5))
t=clock(1.23)
put('explode',.56*noise(t,60,1070)*np.exp(-5*t)+.57*noise(t,1800,4900)*np.exp(-12*t)+sweep(221,42,t,9)*np.exp(-4*t)+.25*hum(t,129))
put('overdrive',.3*noise(t,780,3400)*np.exp(-5*t)+sweep(59,251,t,5)*np.exp(-3*t)+sum(.45*sweep(f,4*f,t,3)*env(t,.07)*np.exp(-4*t) for f in [147,220,294])+.46*bell(1176,t,4))
put('fade',sweep(856,87,t,4)*np.exp(-5*t)+.44*noise(t,550,1900)*np.exp(-7*t))
put('warning',.7*hum(t,222)+np.roll(.7*hum(t,222),round(S*.27))+.55*bell(111,t,5)+.3*bell(444,t,5))
arp('start',[50,57,62,65,69],.06)
arp('heart',[65,69,72,77],.075)
arp('charged',[74,77,81,86],.079)
arp('sector',[62,65,69,74,77,81],.06)
arp('lost',[57,53,50,45],.18,3.6)
arp('won',[50,57,62,69,72,77,81,86],.1,3.2)
wavfile.write(OUT/'fx.wav',S,(np.concatenate(clips)*32767).astype('<i2'))
(OUT/'bank.js').write_text("'use strict';\nconst Effects = "+json.dumps(index,indent=1)+';\n')
print(len(index),'cues in',frames/S,'seconds')
