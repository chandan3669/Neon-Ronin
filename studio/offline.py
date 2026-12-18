"""Build offline media from local Neon Ronin source. Run before packaging a release."""
from pathlib import Path
import base64, hashlib, json, re

here = Path(__file__).resolve().parent
dist = here.parent / "dist"
def read(name):
    return (dist/name).read_text()
def encoded(name):
    return base64.b64encode((dist/name).read_bytes()).decode('ascii')
def uri(name):
    kind = {".svg": "image/svg+xml", ".png": "image/png", ".woff": "font/woff"}[Path(name).suffix]
    return "data:" + kind + ";base64," + encoded(name)

# File-mode browsers may restrict fetch, so use direct local data throughout.
page = read("index.html").replace('<html lang="en">','<html lang="en" data-portable>')
page = re.sub(r'<link rel="(?:preload|manifest|apple-touch-icon)"[^>]*>\s*', '', page)
page = re.sub(r'<dialog id="offlineBox".*?</dialog>', '', page, flags=re.S)
page = re.sub(r'<button class="square" id="offlineOpen".*?</button>','',page)
page = page.replace('<script src="install.js"></script>','')
page = page.replace('href="emblem.svg"','href="'+uri('emblem.svg')+'"')
page = page.replace('src="logo.svg"','src="'+uri('logo.svg')+'"')
css = read("game.css")
# Use one custom property for the shared title art.
css = css.replace('url(ronin.png)', 'var(--cover-img)')
css = ':root{--cover-img:url('+uri('ronin.png')+')}\n' + css
css = re.sub(r'url\((fonts/[^)]*?\.woff)\)', lambda m:'url('+uri(m[1])+')', css)
page = page.replace('<link rel="stylesheet" href="game.css">','<style>'+css+'</style>')
tracks = {p.name:encoded(p.relative_to(dist)) for p in sorted((dist/'audio').iterdir()) if p.suffix in ('.wav','.mp3')}
def inline(match):
    name = match[1]
    js = read(name)
    if name == 'audio.js':
        js=js.replace("'audio/theme.mp3'", "'data:audio/mpeg;base64,"+tracks.pop('theme.mp3')+"'")
        start,end = js.index(' function prefetch(k){'),js.index(" prefetch('fx');")
        js = js[:start]+' const offlineAudio='+json.dumps(tracks,separators=(',',':'))+';\n'+"""
 function prefetch(k){
  if(!raw[k]){
   const s=atob(offlineAudio[files[k]]);
   const bytes=new Uint8Array(s.length);
   for(let j=0;j<s.length;j++)bytes[j]=s.charCodeAt(j);
   raw[k]=Promise.resolve(bytes.buffer);
  }
  return raw[k];
 }
""" + js[end:]
    assert '</script' not in js.lower()
    return '<script>\n'+js+'\n</script>'
page = re.sub(r'<script src="([^"]+)"></script>',inline,page)
# Include the redistribution notices with the fonts inside the file.
licenses='\n'.join(p.read_text() for p in sorted((dist/'fonts').glob('OFL*.txt')))
page += '\n<!-- Font licenses\n'+licenses.replace('--','- -')+'\n-->\n'
outfile = here.parent/'build'/'index.html'
outfile.parent.mkdir(exist_ok=True)
outfile.write_text(page)
files=sorted(str(p.relative_to(dist)) for p in dist.rglob('*') if p.is_file() and p != outfile
             and p.suffix in ('.js','.css','.woff','.png','.svg','.webmanifest','.wav','.mp3') and p.name!='sw.js')
files.append('./')
body=(here/'sw-template.js').read_text().replace('PATCH_PATHS',json.dumps(files))
digest=hashlib.sha256(body.encode())
for name in files:
    digest.update((dist/('index.html' if name=='./' else name)).read_bytes())
(dist/'sw.js').write_text(body.replace('PATCH_DIGEST',digest.hexdigest()[:16]))
print('Offline assets',len(files),'bytes',sum((dist/('index.html' if f=='./' else f)).stat().st_size for f in files),'portable bytes',outfile.stat().st_size)
