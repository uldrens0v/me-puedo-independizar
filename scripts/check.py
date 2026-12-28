"""Exercise the real production build over local interception and offline HTML."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

CACHE = Path(".cache")
CACHE.mkdir(exist_ok=True)
URL = "https://me-puedo-independizar.test/"
ERRORS = []
AUDITS = []


def local(route):
    path = route.request.url.removeprefix(URL) or "index.html"
    if not route.request.url.startswith(URL) or ".." in path:
        ERRORS.append(route.request.url)
        return route.abort()
    route.fulfill(path=Path("dist") / path)


def audit(name):
    if not os.getenv("AXE"):
        return
    if not page.evaluate("Boolean(window.axe)"):
        page.add_script_tag(path="node_modules/axe-core/axe.min.js")
    issues = page.evaluate("""async()=> (await axe.run(document,{
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
    })).violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.target)])""")
    print("axe",name,issues,flush=True)
    if issues:
        AUDITS.append((name,issues))


def shot(name):
    page.mouse.move(0, 0)
    page.wait_for_timeout(260)
    page.screenshot(path=CACHE / f"{name}.png")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert page.evaluate("!document.querySelector('dialog') || document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth+1"), name


def click(name):
    page.get_by_role("button", name=name, exact=True).click()


def find(name):
    box = page.get_by_role("combobox", name="Buscar provincia o municipio")
    box.fill(name)
    box.press("Enter")


def start(p):
    p.set_default_timeout(7000)
    p.on("pageerror", lambda e: ERRORS.append(str(e)))
    return p


with sync_playwright() as s:
    browser = s.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = start(browser.new_page(viewport=dict(width=1440, height=900)))
    page.route("**/*", local)
    page.goto(URL)
    click("Ir al mapa")
    page.get_by_role("heading",name="Tu presupuesto").wait_for()
    expect(page.locator("text[data-id='28'] tspan")).to_have_text("582 €")
    expect(page.locator(".coverage")).to_contain_text("1.256 de 2.636")
    assert page.locator(".bars span[title]").count() == 40
    shot("inicio")
    assert page.title().startswith("¿Me puedo independizar?")
    click("Profesión y sueldo neto")
    expect(page.locator(".jobList .row")).to_have_count(195)
    shot("profesiones")
    page.get_by_label("Sector profesional").select_option(label="Educación")
    page.get_by_label("Buscar profesión").fill("Profesora")
    page.locator(".jobList .row").first.click()
    expect(page.get_by_label("Sueldo bruto anual (€)")).to_have_value("31100")
    page.get_by_label("Sueldo bruto anual (€)").fill("30000")
    expect(page.locator(".payResult .summary")).to_contain_text("1.927")
    page.get_by_label("Hijos a cargo").select_option("1")
    page.get_by_label("Menores de 3 años").select_option("1")
    page.get_by_label("Discapacidad reconocida del trabajador").select_option("medium")
    page.get_by_label("Gastos familiares adicionales al mes (€)").fill("215")
    find("50297")
    expect(page.locator(".payResult")).to_contain_text("Zaragoza")
    expect(page.locator(".payResult")).to_contain_text("738,25")
    shot("nomina")
    audit("salary")
    click("Aplicar y abrir ficha")
    expect(page.locator(".placeHead")).to_contain_text("Zaragoza")
    click("Cerrar")
    assert float(page.get_by_label("Ingresos netos mensuales").input_value())>1927
    click("Profesión y sueldo neto")
    click("Neto mensual")
    page.get_by_label("Neto mensual medio (€)").fill("1876.56")
    click("Aplicar al mapa")
    expect(page.get_by_label("Ingresos netos mensuales")).to_have_value("1876.56")
    click("Restablecer")
    find("08063")
    expect(page.locator(".rentSource")).to_contain_text("763,33")
    shot("fianzas")
    click("Cerrar")

    click("Directorio de provincias y municipios")
    assert page.locator(".directory select option").count()==53
    page.locator(".directory select").select_option("48")
    page.get_by_label("Municipio o código INE").fill("Usansolo")
    shot("directorio")
    audit("directory")
    page.locator(".directory .alternative").first.click()
    expect(page.locator(".provenance")).to_contain_text("Sin precio municipal")
    expect(page.locator(".rentSource")).to_contain_text("627,66")
    shot("referencia")
    click("Volver")
    expect(page.locator(".directory select")).to_have_value("48")
    expect(page.get_by_label("Municipio o código INE")).to_have_value("Usansolo")
    page.locator(".directory .alternative").first.click()
    click("Ver en mapa")
    expect(page.locator("path[data-id='48916']")).to_have_attribute("fill","url(#ref-3)")
    page.locator(".proxySwitch input").uncheck()
    expect(page.locator("path[data-id='48916']")).to_have_attribute("fill","#cbd3dd")
    page.locator(".proxySwitch input").check()
    click("Centrar")
    click("Provincias")
    find("28")
    expect(page.locator(".provStats")).to_contain_text("dato local")
    shot("provincia")
    click("Ver todos los municipios (179)")
    expect(page.locator(".directory select")).to_have_value("28")
    click("Cerrar")
    audit("map")
    click("Ofertas")
    shot("empleo")
    expect(page.locator("dialog .summary strong")).to_contain_text("1.185")
    audit("jobs")
    with page.expect_download() as downloaded:
        click("Descargar ofertas en PNG")
    downloaded.value.save_as(CACHE / "ofertas.png")
    page.get_by_label("Alquiler A", exact=True).fill("650")
    expect(page.locator("dialog .summary strong")).to_contain_text("1.440")
    click("Zaragoza · Cambiar municipio B")
    find("Málaga")
    expect(page.locator("dialog .editCity").last).to_contain_text("Málaga")
    click("Cerrar")
    click("Simular una subida salarial")
    page.get_by_label("Aumento mensual").press("End")
    shot("subida")
    click("Aplicar al mapa")
    expect(page.get_by_label("Ingresos netos mensuales")).to_have_value("2350")
    shot("nuevo")
    click("Municipios")
    expect(page.locator("text[data-id='28079']")).to_have_text("Madrid")
    shot("municipios")
    # Ensure reused SVG nodes update when the budget and highlighted band change.
    madrid = page.locator("path[data-id='28079']")
    expect(madrid).to_have_attribute("fill", "#ffa16a")
    click("Asequible")
    expect(madrid).to_have_attribute("opacity", "0.18")
    page.get_by_label("Ingresos netos mensuales").fill("3000")
    expect(madrid).to_have_attribute("fill", "#72ceb0")
    expect(madrid).to_have_attribute("opacity", "1")
    page.get_by_label("Ingresos netos mensuales").fill("2350")
    click("Asequible")
    click("Provincias")
    find("Malaga")
    expect(page.locator(".placeHead")).to_contain_text("Málaga")
    shot("ficha")
    audit("details")
    page.locator("summary").click()
    page.get_by_label("Precio del anuncio").fill("730")
    expect(page.locator(".offer")).to_contain_text("Supera tu presupuesto en 25")
    click("Guardar Málaga")
    with page.expect_download() as downloaded:
        click("Guardar PNG")
    downloaded.value.save_as(CACHE / "tarjeta.png")
    click("Añadir a comparación")
    find("Madrid")
    find("Zaragoza")
    assert page.locator("article").count() == 3
    shot("comparacion")
    audit("compare")
    with page.expect_download() as downloaded:
        click("Guardar PNG")
    downloaded.value.save_as(CACHE / "poster.png")
    click("Cerrar")
    click("Ranking")
    page.get_by_label("Población mínima").select_option("100000")
    page.get_by_label("Solo asequibles").check()
    shot("ranking")
    audit("ranking")
    with page.expect_download() as downloaded:
        click("Exportar CSV")
    table = downloaded.value.path().read_text(encoding="utf-8-sig")
    assert "Zaragoza" in table and '"28079"' not in table and "Ingresos" not in table
    click("Cerrar")
    page.reload()
    click("Ir al mapa")
    page.get_by_role("heading",name="Tu presupuesto").wait_for()
    expect(page.get_by_label("Ingresos netos mensuales")).to_have_value("1350")
    page.locator("nav button").last.click()
    expect(page.locator(".entry")).to_contain_text("Málaga")
    click("Cerrar")
    click("Alquiler de referencia")
    shot("metros")
    click("Aplicar 70 m²")
    find("Madrid")
    expect(page.locator(".summary")).to_contain_text("977,78")
    click("Ver en mapa")
    shot("zoom")
    click("Centrar")
    click("Provincias")
    click("Cambiar tema")
    shot("oscuro")
    audit("dark")
    click("Metodología")
    page.keyboard.press("Escape")
    assert not page.locator("dialog").count()
    page.route("**/map.json",lambda route:route.fulfill(status=500, body="{}"))
    page.reload()
    page.get_by_text("No se pudo cargar", exact=False).wait_for()
    page.close()

    page = start(browser.new_page(viewport=dict(width=390, height=844),has_touch=True))
    page.route("**/*",lambda route: ERRORS.append(route.request.url) or route.abort())
    page.set_content(Path("MePuedoIndependizar.html").read_text())
    page.get_by_role("button", name="Ir al mapa",exact=True).click()
    page.get_by_role("button",name="Provincias",exact=True).wait_for()
    shot("movil")
    click("Calcular sueldo neto")
    page.get_by_label("Buscar profesión").fill("Camisero")
    page.locator(".jobList .row").first.click()
    expect(page.locator(".jobPicked")).to_contain_text("INE 2024")
    shot("sueldo-movil")
    click("Cerrar")
    click("Directorio de provincias y municipios")
    page.locator(".directory select").select_option("07")
    shot("directorio-movil")
    click("Cerrar")
    find("51")
    expect(page.locator(".placeHead")).to_contain_text("Ceuta")
    click("Cerrar")
    page.locator(".adjust").tap()
    shot("presupuesto-movil")
    expect(page.get_by_role("button", name="Ver mapa", exact=True)).to_be_in_viewport()
    expect(page.locator("aside .scenario")).to_be_in_viewport(ratio=1)
    click("Añadir segundo ingreso")
    page.get_by_label("Segundo ingreso", exact=True).fill("1000")
    click("Ver mapa")
    assert "705" in page.locator(".adjust").inner_text()
    page.locator("text[data-id='28']").tap()
    expect(page.locator(".placeHead")).to_contain_text("Madrid")
    expect(page.locator(".modalHead")).to_contain_text("Provincia")
    shot("movil-ficha")
    click("Cerrar")
    click("Comparar")
    click("Comparar Madrid, Valencia y Zaragoza")
    shot("movil-comparar")
    click("Cerrar")
    page.set_viewport_size(dict(width=320,height=660))
    click("Ofertas")
    shot("movil-ofertas")
    click("Cerrar")
    page.set_viewport_size(dict(width=1024,height=768))
    shot("tablet")
    browser.close()
    assert not ERRORS, ERRORS
    assert not AUDITS, AUDITS
    print("Desktop, mobile, local data, offline mode, privacy and exports OK")
