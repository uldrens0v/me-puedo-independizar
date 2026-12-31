"""Check the packed popup and a JSON round trip without contacting portals."""
import json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright,expect
manifest=json.loads(Path('dist-extension/manifest.json').read_text())
assert manifest["permissions"]==["activeTab","scripting"] and not manifest.get("host_permissions")
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory="dist-extension")) as server,sync_playwright() as s:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 b=s.chromium.launch(executable_path=os.getenv("CHROMIUM"))
 p=b.new_page(viewport=dict(width=372,height=600))
 p.set_default_timeout(5000)
 p.add_init_script("""Object.assign(window.chrome, {
  tabs:{query: async ()=>[{id:123,url:'https://www.idealista.com/inmueble/123/'}]},
  scripting:{executeScript:async ({target,func})=>{
    if(target.tabId!==123)throw Error('wrong tab');
    const listing=document.createElement('div');
    listing.innerHTML='<h1>Piso en alquiler</h1><span class="info-data-price">853,37 €/mes</span>';
    document.body.append(listing);
    // Exercise the serialized production extractor against local DOM fixtures.
    const run=new Function('document','location','return ('+func.toString()+')()');
    const inputs=['idealista.com','fotocasa.es','pisos.com','habitaclia.com','yaencontre.com'];
    const values=inputs.map(domain=>run(listing,new URL('https://www.'+domain+'/')));
    listing.remove();
    return [{result:values.every(price=>price===853.37)?values[0]:null}];
  }}
 })""")
 p.goto(f'http://127.0.0.1:{server.server_port}/')
 p.locator('#detect').click()
 expect(p.locator('#price')).to_have_value('853.37')
 p.locator('#parts').fill('2')
 p.locator('#net').fill('1800')
 expect(p.locator('#details')).to_contain_text("426,69 €")
 expect(p.locator('#details')).to_contain_text("773,31 €")
 assert p.evaluate("document.body.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= 600")
 p.screenshot(path=".cache/extension.png")
 with p.expect_download() as save:p.locator('#save').click()
 plan=Path(save.value.path()).read_bytes()
 assert b"idealista" not in plan
 app=b.new_page(offline=True)
 app.set_default_timeout(6500)
 app.set_content(Path("MePuedoIndependizar.html").read_text())
 app.get_by_role('button',name="Saltar tutorial").click()
 app.get_by_role('button',name="Abrir plan").click()
 app.get_by_label('Archivo del plan').set_input_files({'name':'anuncio.json','mimeType':'application/json','buffer':plan})
 app.get_by_role('button',name='Restaurar plan').click()
 expect(app.get_by_label("Alquiler del piso",exact=True)).to_have_value("853.37")
 expect(app.locator("dialog")).to_contain_text("426,69 €")
 b.close()
 server.shutdown()
 print("Extensión → plan comprobado")
