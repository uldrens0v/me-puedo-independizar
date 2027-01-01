"""Check an actual offline reload at the root and on a prefixed static host."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os, threading
from playwright.sync_api import sync_playwright,expect
class Static(SimpleHTTPRequestHandler):
 def translate_path(self,path):
  return super().translate_path(path.removeprefix('/calculadora'))
 def log_message(self,*args):pass

with ThreadingHTTPServer(('127.0.0.1',0),partial(Static,directory='dist')) as server, sync_playwright() as runtime:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 browser=runtime.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for prefix in ['/','/calculadora/']:
  url=f'http://127.0.0.1:{server.server_port}'+prefix
  ctx=browser.new_context()
  p=ctx.new_page()
  p.set_default_timeout(10000)
  errors=[]
  p.on("pageerror",lambda e: errors.append(str(e)))
  p.goto(url+'?prueba=1')
  p.wait_for_selector('.postcard')
  p.wait_for_function('!!navigator.serviceWorker.controller')
  p.get_by_role('button',name='Saltar tutorial').click()
  urls=p.evaluate("async()=> (await (await caches.open((await caches.keys())[0])).keys()).map(r=>r.url)")
  assert url+'map.json' in urls and all(u.startswith(url) and '?' not in u for u in urls)
  p.set_viewport_size(dict(width=320,height=780))
  p.goto(url+"alquiler/")
  expect(p.locator("main li")).to_have_count(52)
  p.locator('a[href="./50/"]').click()
  assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
  p.locator('a[href="../../#zona=50297"]').click()
  expect(p.locator('.gLead')).to_contain_text('Zaragoza')
  expect(p.locator('.rentChoice')).to_be_visible()
  ctx.grant_permissions(['clipboard-write','clipboard-read'])
  p.get_by_role('button',name="Copiar enlace de la zona").click()
  expect(p.locator(".shareZone")).to_contain_text("Enlace copiado")
  assert p.evaluate("navigator.clipboard.readText()")==url+"#zona=50297"
  p.get_by_role("button",name="Atrás").click()
  example=p.get_by_role("button",name="Ver ejemplo",exact=True)
  example.click()
  expect(p.get_by_role("dialog").get_by_role("status")).to_contain_text("300 €")
  p.get_by_role('button',name='Cerrar',exact=True).click()
  ctx.set_offline(True)
  assert p.reload().from_service_worker
  example.click()
  p.get_by_role("button",name="Compartir entre dos",exact=True).click()
  expect(p.get_by_role("dialog").get_by_role("status")).to_contain_text("700 €")
  p.get_by_role('button',name='Cerrar',exact=True).click()
  p.get_by_role('button',name='Observatorio').click()
  expect(p.locator('.labHero')).to_contain_text('276 municipios')
  assert not errors,errors
  ctx.close()
  print(prefix,'OK',len(urls),'recursos')
 browser.close()
 server.shutdown()
