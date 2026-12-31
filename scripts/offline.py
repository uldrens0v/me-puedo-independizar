"""Bundle the compiled website without depending on minified JS identifiers."""
from pathlib import Path
from html import escape
import base64
import re

dist = Path('dist')


def uri(path, mime):
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode()


css = next(dist.glob('assets/*.css')).read_text()
css = re.sub(r'url\((?:\./)?([^)]*woff2)\)',
             lambda m: 'url(' + uri(dist/'assets'/Path(m[1]).name, 'font/woff2') + ')', css)
js = next(dist.glob('assets/*.js')).read_text()
data = (dist/'map.json').read_text().replace('<', r'\u003c')
notices = escape((dist / 'NOTICE.txt').read_text())
video = uri(dist / "ejemplo-zaragoza.mp4","video/mp4")
icon = re.search(r'<link\s+rel="icon"[^>]+>', (dist/'index.html').read_text()).group()
page = f''' <!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{icon}<title>¿Me puedo independizar? · Mapa de alquiler en España</title><style>{css}</style>
<body style="margin:0"><div id="root"></div>
<div hidden><pre>{notices}</pre></div><script id="snapshot" type="application/json">{data}</script>
<script type="application/octet-stream" id="videoData">{video}</script><script type="module">''' + js.replace('</script', r'<\/script') + '</script></body></html>'
Path('MePuedoIndependizar.html').write_text(page)
