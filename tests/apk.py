from pathlib import Path
import io,hashlib,zlib,zipfile,struct
from cryptography import x509
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding
apk=Path('dist/Neon-Ronin.apk').read_bytes()
def uint(a):return int.from_bytes(a,'little')
def field(f):return f.read(uint(f.read(4)))
def inner(b):return io.BytesIO(field(io.BytesIO(b)))
cd=uint(apk[-6:-2])
assert apk[cd-16:cd]==b'APK Sig Block 42'
start=cd-uint(apk[cd-24:cd-16])-8
assert apk[start:start+8]==apk[cd-24:cd-16]
assert uint(apk[start+16:start+20])==0x7109871a
signer=inner(inner(apk[start+20:]).read())
data=field(signer)
sig=inner(field(signer))
assert uint(sig.read(4))==0x103
stream=io.BytesIO(data)
d=inner(field(stream))
cert=x509.load_der_x509_certificate(field(io.BytesIO(field(stream))))
cert.public_key().verify(field(sig),data,padding.PKCS1v15(),hashes.SHA256())
assert uint(d.read(4))==0x103
def pack(n):return struct.pack('<I',n)
digests=[]
for part in [apk[:start],apk[cd:-22],apk[-22:-6]+pack(start)+apk[-2:]]:
 for i in range(0,len(part),1048576):
  b=part[i:i+1048576]
  digests.append(hashlib.sha256(bytes([165])+pack(len(b))+b).digest())
assert field(d)==hashlib.sha256(bytes([90])+pack(len(digests))+b''.join(digests)).digest()
with zipfile.ZipFile(io.BytesIO(apk)) as z:
 assert not z.testzip()
 dex=z.read('classes.dex')
 assert uint(dex[8:12])==zlib.adler32(dex[12:]) and dex[12:32]==hashlib.sha1(dex[32:]).digest()
 assert uint(dex[32:36])==len(dex)
 xml=z.read('AndroidManifest.xml')
 assert uint(xml[4:8])==len(xml)
 html=z.read('assets/index.html')
 assert b'Made by' in html and b'data:audio/mpeg' in html and b'id="getCopy"' not in html
print('Verified APK signature, block digest, manifest size, DEX checksums and bundled game')
