"""Generate a silent 4:5 demo from the real UI. Requires Chromium and FFmpeg."""
from base64 import b64encode
from pathlib import Path
import os
import sys

import subprocess
from playwright.sync_api import sync_playwright

MOVING = "--moving" in sys.argv
CACHE = Path(".cache")
CACHE.mkdir(exist_ok=True)
FONT = next(Path("dist/assets").glob("dm-sans-latin-wght-normal-*.woff2"))



def encode(data):
    return b64encode(data).decode()


with sync_playwright() as s:
    browser = s.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    ui = browser.new_page(viewport=dict(width=1440, height=960),device_scale_factor=2.1 if MOVING else 1.35)
    ui.set_content(Path("MePuedoIndependizar.html").read_text())
    ui.get_by_role("button", name="Ir al mapa",exact=True).click()
    ui.get_by_role("heading",name="Tu presupuesto").wait_for()
    ui.evaluate("document.fonts.ready")
    ui.add_style_tag(content="*{transition:none!important}")
    page = browser.new_page(viewport=dict(width=1080, height=1350))
    page.set_content("""<style>
    @font-face{font-family:DM;font-weight:100 900;src:url(data:font/woff2;base64,"""+encode(FONT.read_bytes())+""")}
    *{box-sizing:border-box}body{margin:0;padding:62px 56px;font-family:DM,sans-serif;background:#ffffff;color:#13243b}
    header,footer{display:flex;align-items:center;justify-content:space-between}
    header{font-size:27px;font-weight:650}b{font-family:DM;font-weight:810;font-size:43px;letter-spacing:-2px}
    span{color:#1654cf}h1{font-family:DM;font-size:60px;letter-spacing:-2.7px;line-height:1.07;font-weight:710;margin:49px 0 34px;height:135px}
    main{display:flex;height:748px;align-items:center;justify-content:center}
    img{max-width:100%;max-height:100%;border:1px solid #d9e3f0;border-radius:12px}
    p{margin:34px 0 0;font-size:33px;line-height:1.34;letter-spacing:-.7px;height:100px}
    footer{margin-top:22px;border-top:2px solid #e0e6ee;padding-top:22px;font-size:21px;color:#516278}
    .night{background:#152234;color:#fff}.night span{color:#91bcff}.night footer{color:#b6c4d6}
    </style>
    <header><b>¿Me puedo independizar?</b><span id="index"></span></header>
    <h1></h1><main><img></main><p></p><footer>Simulación · SERPAVI e INCASÒL 2024 <div>GISCO 2024 · © EuroGeographics</div></footer>""")
    page.locator("header b").evaluate("(el,svg) => el.insertAdjacentHTML('afterbegin', svg)", ui.locator(".brand svg").evaluate("el=>el.outerHTML"))
    page.add_style_tag(content="header b{display:flex;align-items:center;gap:12px}header b svg{width:54px}")
    page.evaluate("document.fonts.ready")
    encoder = subprocess.Popen([
        'ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','6','-i','-',
        '-vf','fps=30,format=yuv420p','-c:v','libx264','-preset','veryfast','-threads','4',
        '-crf','17','-movflags','+faststart','Mudanza.mp4' if MOVING else 'MePuedoIndependizar.mp4'],stdin=subprocess.PIPE)

    def click(label):
        ui.get_by_role('button', name=label, exact=True).click()

    def frame(n,title,desc,selector,duration=4):
        image = ui.locator(selector).screenshot()
        page.evaluate("""async ([n,title,desc,png])=>{
        document.body.className=[1,7].includes(n)?'night':''
        document.querySelector('#index').textContent='0'+n+'   /   07'
        document.querySelector('h1').innerHTML=title
        document.querySelector('p').innerHTML=desc
        const img=document.querySelector('img')
        img.src='data:image/png;base64,'+png
        await img.decode()
        }""",[n,title,desc,encode(image)])
        png = page.screenshot()
        (CACHE / (f"mudanza{n}.png" if MOVING else f"clip{n}.png")).write_bytes(png)
        for _ in range(round(6*duration)):
            encoder.stdin.write(png)

    if MOVING:
        def fill(label, amount):
            ui.get_by_label(label,exact=True).fill(str(amount))
        frame(1,'¿Puedo pagar un piso de 800 €<br><span>si cobro 1.350 € netos?</span>',
              'Simulé una mudanza a Zaragoza con un anuncio ficticio y un límite de alquiler del 30 %.', '.atlas')
        ui.get_by_role('combobox',name='Buscar provincia o municipio').fill("50297")
        ui.keyboard.press('Enter')
        click("Planificar mudanza")
        fill("Alquiler del piso",800)
        fill("Mudanza y muebles",350)
        fill("Otros gastos mensuales de este piso",50)
        fill("Ahorros disponibles",850)
        ui.mouse.move(0,0)
        assert '-100 €' in ui.locator(".moveBalance").inner_text()
        frame(2,'Si pago el piso entero,<br><span>me faltan 100 € al mes</span>',
              'El alquiler y los gastos suman 1.300 €. Solo me quedan 50 € de los 150 € que quería ahorrar.', '.moveBalance',5)
        ui.get_by_label("Reparto del alquiler").select_option("2")
        assert '300 €' in ui.locator(".moveBalance strong").inner_text()
        frame(3,'Si lo comparto,<br><span>me quedan 300 € al mes</span>',
              'Mi parte del alquiler baja a 400 €. Mantengo 500 € de gastos y el objetivo de ahorrar 150 €.', '.moveBalance',5)
        assert '3.850 €' in ui.locator(".moving .target").inner_text()
        frame(4,'¿Cuánto necesito<br><span>antes de firmar?</span>',
              'La entrada cuesta 1.150 €. Para cubrir tres meses más de alquiler y gastos quiero reservar 2.700 €.', '.moving .target',5)
        frame(5,'Para mudarme en un año<br><span>tendría que ahorrar 250 €/mes</span>',
              'Ya tengo 850 €. Me faltan 3.000 € para alcanzar el objetivo de 3.850 €.', '.deadline',5)
        frame(6,'¿Y si cambian<br><span>mis ingresos o los gastos?</span>',
              'Incluso si mi sueldo baja un 10 %, aún quedarían 165 € después del ahorro mensual.', '.moving .stress',5)
        click("Comparar piso")
        fill("Alquiler del piso",930)
        click("Comparar piso")
        assert '780 €' in ui.locator(".shortlist").inner_text()
        ui.set_viewport_size(dict(width=730,height=1000))
        frame(7,'Dos pisos en Zaragoza<br><span>780 € de diferencia al año</span>',
              'Pagar la mitad de 930 € en lugar de la mitad de 800 € me costaría 65 € más al mes.', '.shortlist',5)
    else:
        click("Profesión y sueldo neto")
        ui.get_by_label("Sector profesional").select_option(label="Educación")
        ui.get_by_label("Buscar profesión").fill("Profesor")
        frame(1,'Presupuesto de alquiler<br><span>para un profesor</span>',
              'La aplicación permite elegir entre 195 profesiones o introducir el sueldo directamente.', '.occupation')
        ui.locator(".jobList .row").first.click()
        ui.get_by_label("Sueldo bruto anual (€)").fill("30000")
        assert '1.927 €' in ui.locator(".payResult .summary").inner_text()
        frame(2,'Sueldo de ejemplo<br><span>30.000 € brutos al año</span>',
              'La nómina estimada es de 1.927 € netos al mes con contrato indefinido en territorio común.', '.payResult .summary')
        ui.get_by_label("Hijos a cargo").select_option("1")
        ui.get_by_label("Menores de 3 años").select_option("1")
        ui.get_by_label("Gastos familiares adicionales al mes (€)").fill("215")
        assert '1.968,25 €' in ui.locator(".payResult .summary").inner_text()
        frame(3,'Un hijo menor de tres años<br><span>1.968,25 € netos al mes</span>',
              'Se aplica el mínimo por hijo compartido. Añadimos 215 € de gastos familiares mensuales.', 'dialog',5)
        click('Aplicar al mapa')
        frame(4,'Límite mensual de alquiler<br><span>590,47 €</span>',
              'El límite es el 30 % del neto. Cada provincia muestra la mediana de sus alquileres municipales.', '.atlas')
        click('Comparar')
        click('Comparar Madrid, Valencia y Zaragoza')
        frame(5,'Alquileres en Madrid,<br><span>Valencia y Zaragoza</span>',
              'Zaragoza queda dentro del presupuesto con un alquiler de referencia de 550 €.', 'dialog',5)
        click('Cerrar')
        ui.get_by_role('combobox',name='Buscar provincia o municipio').fill("48916")
        ui.keyboard.press('Enter')
        frame(6,'Usansolo<br><span>Sin precio local publicado</span>',
              'La mediana de cinco municipios próximos da una referencia de 627,66 € al mes.', '.rentSource',5)
        click('Cerrar')
        ui.get_by_role('combobox',name='Buscar provincia o municipio').fill("50297")
        ui.keyboard.press('Enter')
        assert '603,25' in ui.locator('dialog').inner_text()
        frame(7,'Saldo mensual en Zaragoza<br><span>603,25 € disponibles</span>',
              'Se han descontado 550 € de alquiler, 665 € de gastos y 150 € de ahorro mensual.', 'dialog',5)
    encoder.stdin.close()
    if encoder.wait():
        raise RuntimeError("FFmpeg failed")
    browser.close()
