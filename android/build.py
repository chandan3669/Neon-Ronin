"""Build a small offline WebView activity, its manifest and an APK v2 signature.
Usage: python android/build.py /private/path/to/signing-key.pem
Requires Python 3 and cryptography. Keep the generated signing key private.
"""
import sys,struct,io,zipfile,hashlib,zlib,datetime,os
from pathlib import Path
from cryptography import x509
from cryptography.hazmat.primitives import hashes,serialization as ser
from cryptography.hazmat.primitives.asymmetric import padding,rsa
def I(*a):return struct.pack('<'+'I'*len(a),*a)
def H(*a):return struct.pack('<'+'H'*len(a),*a)
def Q(n):return struct.pack('<Q',n)
def pad(b):return b+b'\0'*(-len(b)%4)
def u(n):return bytes([n]) if n<128 else bytes([128+n%128])+u(n>>7)
pkg='com.chandan3669.neonronin'
url='file:///android_asset/index.html'
def dex():
 A='Landroid/app/Activity;'
 M='L'+pkg.replace('.','/')+'/MainActivity;'
 W='Landroid/webkit/WebView;'
 S='Landroid/webkit/WebSettings;'
 methods=[]
 def m(owner,name,r='V',*args):
  methods.append((owner,name,(r,args)))
  return methods[-1]
 init=m(M,'<init>');parent=m(A,'<init>')
 create=m(M,'onCreate','V','Landroid/os/Bundle;');base=m(A,*create[1:2],'V','Landroid/os/Bundle;')
 new=m(W,'<init>','V','Landroid/content/Context;')
 get=m(W,'getSettings',S)
 js=m(S,'setJavaScriptEnabled','V','Z');dom=m(S,'setDomStorageEnabled','V','Z')
 setview=m(A,'setContentView','V','Landroid/view/View;')
 load=m(W,'loadUrl','V','Ljava/lang/String;')
 protos=sorted(set(p for a,n,p in methods))
 types=sorted(set([a for a,n,p in methods]+[t for r,args in protos for t in (r,*args)]))
 def short(p):return ''.join(t[0] for t in (p[0],*p[1]))
 strings=sorted(set(types+[n for a,n,p in methods]+[short(p) for p in protos]+[url]))
 methods.sort()
 si,ti,pi,mi=strings.index,types.index,protos.index,methods.index
 def call(op,method,*regs):
  return [op+len(regs)*4096,mi(method),sum(x<<(4*i) for i,x in enumerate(regs))]
 # onCreate uses v3=this and v4=savedInstanceState. v0 is the WebView.
 code=call(111,base,3,4)+[0x22,ti(W)]+call(112,new,0,3)+call(110,get,0)+[0x010c,0x1212]+call(110,js,1,2)+call(110,dom,1,2)+call(110,setview,3,0)+[0x011a,si(url)]+call(110,load,0,1)+[14]
 data=bytearray(112);sections=[(0,1,0)]
 def section(k,n):
  sections.append((k,n,len(data)));return len(data)
 def reserve(k,n,size):
  off=section(k,n);data.extend(bytes(n*size));return off
 st=reserve(1,len(strings),4);ty=reserve(2,len(types),4);pr=reserve(3,len(protos),12);mt=reserve(5,len(methods),8);cl=reserve(6,1,32)
 start=section(0x2002,len(strings))
 for j,s in enumerate(strings):
  data[st+j*4:st+j*4+4]=I(len(data));data.extend(u(len(s))+s.encode()+b'\0')
 data=bytearray(pad(data))
 lists=sorted(set(args for r,args in protos if args));section(0x1001,len(lists));off={():0}
 for args in lists:
  off[args]=len(data);data.extend(pad(I(len(args))+H(*map(ti,args))))
 for j,t in enumerate(types):data[ty+4*j:ty+4*j+4]=I(si(t))
 for j,p in enumerate(protos):data[pr+12*j:pr+12*j+12]=I(si(short(p)),ti(p[0]),off[p[1]])
 for j,(a,n,p) in enumerate(methods):data[mt+8*j:mt+8*j+8]=H(ti(a),pi(p))+I(si(n))
 constructor=section(0x2001,2)
 for regs,ins,words in [(1,1,call(112,parent,0)+[14]),(5,2,code)]:
  if regs==5:activity=len(data)
  data.extend(pad(H(regs,ins,2,0)+I(0,len(words))+H(*words)))
 cls=section(0x2000,1)
 data.extend(b'\0\0\1\1'+u(mi(init))+u(65537)+u(constructor)+u(mi(create))+u(4)+u(activity))
 data[cl:cl+32]=I(ti(M),1,ti(A),0,0xffffffff,0,cls,0)
 data=bytearray(pad(data));mp=section(0x1000,1)
 data.extend(I(len(sections))+b''.join(I(*x) for x in sections))
 data[:8]=b'dex\n035\0'
 data[32:112]=I(len(data),112,0x12345678,0,0,mp,len(strings),st,len(types),ty,len(protos),pr,0,0,len(methods),mt,1,cl,len(data)-start,start)
 data[12:32]=hashlib.sha1(data[32:]).digest();data[8:12]=I(zlib.adler32(data[12:]))
 return data

def manifest():
 ids={'theme':0x1010000,'label':0x1010001,'name':0x1010003,'exported':0x1010010,'configChanges':0x101001f,'minSdkVersion':0x101020c,'versionCode':0x101021b,'versionName':0x101021c,'targetSdkVersion':0x1010270}
 strings=list(ids);none=0xffffffff
 def s(x):
  if x not in strings:strings.append(x)
  return strings.index(x)
 def chunk(t,h,b):return H(t,8+len(h))+I(8+len(h)+len(b))+h+b
 def node(t,b):return chunk(t,I(1,none),b)
 ns=s('http://schemas.android.com/apk/res/android');prefix=I(s('android'),ns)
 def tag(name,attrs={},children=b''):
  a=b''
  for k,v in sorted(attrs.items(),key=lambda kv:ids.get(kv[0],0)):
   t,x=(3,s(v)) if isinstance(v,str) else v
   a+=I(ns if k in ids else none,s(k),x if t==3 else none,8+(t<<24),x)
  b=I(none,s(name))
  return node(258,b+H(20,20,len(attrs),0,0,0)+a)+children+node(259,b)
 intent=tag('intent-filter',{},tag('action',{'name':'android.intent.action.MAIN'})+tag('category',{'name':'android.intent.category.LAUNCHER'}))
 act=tag('activity',{'name':pkg+'.MainActivity','exported':(18,none),'configChanges':(17,0x4a0)},intent)
 app=tag('application',{'label':'Neon Ronin','theme':(1,0x01030007)},act)
 sdk=tag('uses-sdk',{'minSdkVersion':(16,24),'targetSdkVersion':(16,35)})
 tree=tag('manifest',{'package':pkg,'versionCode':(16,1),'versionName':'1.0'},sdk+app)
 offsets=[];buf=b''
 for x in strings:
  offsets.append(len(buf));buf+=H(len(x))+x.encode('utf-16le')+H(0)
 pool=chunk(1,I(len(strings),0,0,28+len(offsets)*4,0),I(*offsets)+pad(buf))
 return chunk(3,b'',pool+chunk(384,b'',I(*ids.values()))+node(256,prefix)+tree+node(257,prefix))

def lp(b):return I(len(b))+b
def digest(parts):
 blocks=[part[i:i+1048576] for part in parts for i in range(0,len(part),1048576)]
 sha=lambda b:hashlib.sha256(b).digest()
 return sha(b'\x5a'+I(len(blocks))+b''.join(sha(b'\xa5'+lp(b)) for b in blocks))
def sign(apk,key):
 end=apk[-22:];off=int.from_bytes(end[16:20],'little')
 body,cd=apk[:off],apk[off:-22]
 name=x509.Name([x509.NameAttribute(x509.NameOID.COMMON_NAME,"Chandan - Neon Ronin")])
 cert=x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key()).serial_number(1).not_valid_before(datetime.datetime(2026,1,1)).not_valid_after(datetime.datetime(2066,1,1)).sign(key,hashes.SHA256())
 alg=I(0x103)
 signed=lp(lp(alg+lp(digest([body,cd,end]))))+lp(lp(cert.public_bytes(ser.Encoding.DER)))+lp(b'')
 sig=key.sign(signed,padding.PKCS1v15(),hashes.SHA256())
 signer=lp(signed)+lp(lp(alg+lp(sig)))+lp(key.public_key().public_bytes(ser.Encoding.DER,ser.PublicFormat.SubjectPublicKeyInfo))
 pair=I(0x7109871a)+lp(lp(signer))
 size=Q(len(pair)+32)
 block=size+Q(len(pair))+pair+size+b'APK Sig Block 42'
 return body+block+cd+end[:16]+I(off+len(block))+end[20:]
if __name__=='__main__':
 path=Path(sys.argv[1])
 if not path.exists():
  k=rsa.generate_private_key(65537,3072)
  with os.fdopen(os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'wb') as f:f.write(k.private_bytes(ser.Encoding.PEM,ser.PrivateFormat.PKCS8,ser.NoEncryption()))
 key=ser.load_pem_private_key(path.read_bytes(),None)
 buf=io.BytesIO()
 with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
  z.writestr('AndroidManifest.xml',manifest())
  z.writestr('classes.dex',dex())
  z.write('build/index.html','assets/index.html')
 Path('dist/Neon-Ronin.apk').write_bytes(sign(buf.getvalue(),key))
