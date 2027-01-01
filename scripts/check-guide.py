"""Check the first visit and its effect on the existing map, with no network."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

errors = []
cache = Path(".cache")
cache.mkdir(exist_ok=True)


def click(name):
    page.get_by_role("button", name=name, exact=True).click()


def audit(name, widths=(1440, 320, 390)):
    page.mouse.move(0, 0)
    for width in widths:
        page.set_viewport_size(dict(width=width, height=920))
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (name, width)
        if name == "resultado":
            assert page.locator(".portalSites").evaluate("""async list => {
                const links = [...list.querySelectorAll("a")];
                await document.fonts.ready;
                if (!links.every(a => a.querySelector(".portalPlain")?.getBoundingClientRect().width > 0)) return false;
                const boxes = links.map(a => a.getBoundingClientRect());
                return boxes.length === 5 && boxes.every((b,i) =>
                    Math.abs(b.width - list.getBoundingClientRect().width) <= 1 &&
                    b.height >= 44 && (!i || b.top >= boxes[i-1].bottom)) &&
                    new Set(links.map(a => getComputedStyle(a).backgroundColor)).size === 5;
            }"""), width
        if width != 320:
            page.screenshot(path=cache / f"guide-{name}-{width}.png", full_page=True)
    if os.getenv("AXE"):
        issues = page.evaluate("""async()=> (await axe.run(document,{
            runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}
        })).violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.target)])""")
        print(name, issues, flush=True)
        errors.extend(issues)


with sync_playwright() as s:
    browser = s.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(offline=True, reduced_motion="reduce")
    page.set_default_timeout(6000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda r: errors.append(r.request.url) or r.abort())
    page.set_content(Path("MePuedoIndependizar.html").read_text())
    page.wait_for_selector(".postcard")
    page.evaluate("document.fonts.ready")
    if os.getenv("AXE"):
        page.add_script_tag(path="node_modules/axe-core/axe.min.js")
    audit("destino", (1440, 1024, 768, 390, 320))
    click("Ver todas las provincias")
    expect(page.locator(".gGrid button")).to_have_count(52)
    expect(page.locator(".gGrid .postcard")).to_have_count(52)
    audit("provincias", (320, 1024))
    click("Ver destinos destacados")
    page.locator(".gGrid button").filter(has_text="Gran Canaria").click()
    expect(page.locator(".gStatus")).to_have_text("21 municipios")
    click("Ver más municipios")
    expect(page.locator(".gGrid button")).to_have_count(21)
    expect(page.locator(".gGrid button").nth(12)).to_be_focused()
    expect(page.locator(".gGrid")).not_to_contain_text("Arrecife")
    audit("isla", (320,))
    click("Atrás")
    page.locator(".gGrid button").first.click()
    click("Usar toda la provincia")
    audit("alquiler")
    click("Continuar")
    audit("trabajo")
    click("Ver las 195 profesiones")
    expect(page.locator(".gGrid button").first).to_be_focused()
    page.get_by_label("Buscar profesión").fill("mecanico")
    expect(page.locator(".gJobs")).to_contain_text("Mecánico")
    page.get_by_label("Buscar profesión").fill("Fontanera")
    page.get_by_label("Buscar profesión").press("Enter")
    expect(page.get_by_label("Sueldo bruto anual (€)")).to_have_value("29647")
    page.get_by_label("Sueldo bruto anual (€)").fill("30000")
    audit("sueldo")
    click("Continuar")
    page.get_by_label("Hijos a cargo").select_option("2")
    page.get_by_label("Menores de 3 años").select_option("2")
    page.get_by_label("Hijos a cargo").select_option("1")
    expect(page.get_by_label("Menores de 3 años")).to_have_value("1")
    page.get_by_label("Discapacidad reconocida").select_option("medium")
    page.locator(".gAid summary").click()
    page.get_by_label("Ayuda de alquiler (€)").fill("100")
    page.get_by_label("Complemento de infancia (€)").fill("40.50")
    click("Usar suma de 140,5 €")
    page.get_by_label("Gastos familiares adicionales (€)").fill("120")
    audit("familia")
    click("Ver resultado")
    expect(page.locator(".gAnswer")).to_contain_text("Oferta provincial")
    expect(page.locator(".gAnswer")).to_contain_text("1.421 €")
    page.get_by_label("Superficie del mapa").select_option("50")
    expect(page.locator(".gAnswer")).to_contain_text("1.015 €")
    page.get_by_label("Superficie del mapa").select_option("0")
    expect(page.locator(".gAnswer")).to_contain_text("1.421 €")
    expect(page.locator("dl")).to_contain_text("140,5 €")
    click("Cambiar tema")
    page.locator(".sl-result").click()
    audit("metros en modo oscuro")
    click("Ver 45 m² en Valencia")
    expect(page.locator(".rentChoice")).to_contain_text("711 €")
    click("Atrás")
    expect(page.locator(".gAnswer")).to_contain_text("1.421 €")
    expect(page.get_by_label("Superficie del mapa")).to_have_value("0")
    expect(page.locator("dl")).to_contain_text("140,5 €")
    sites = page.locator(".portalSites a")
    expect(sites).to_have_count(5)
    expect(sites.first).to_have_attribute("href", "https://www.idealista.com/alquiler-viviendas/madrid-provincia/")
    click("Comprar")
    expect(sites.nth(2)).to_have_attribute("href", "https://www.pisos.com/venta/pisos-madrid/")
    expect(sites.nth(3)).to_have_attribute("href", "https://www.habitaclia.com/comprar/viviendas/madrid-provincia/s")
    expect(sites.last).to_have_attribute("href", "https://www.yaencontre.com/venta/pisos/madrid-provincia")
    audit("resultado")
    page.get_by_role("button", name="Comprar", exact=True).focus()
    for idx, brand in enumerate(["Idealista", "Fotocasa", "Pisos.com", "Habitaclia", "yaencontre"]):
        page.keyboard.press("Tab")
        expect(sites.nth(idx)).to_be_focused()
        expect(sites.nth(idx)).to_have_accessible_name(f"{brand} · ver viviendas en venta en la provincia de Madrid (nueva pestaña)")
        assert sites.nth(idx).evaluate("a => getComputedStyle(a).outlineStyle !== 'none'")
    page.emulate_media(forced_colors="active")
    expect(page.locator(".portalPlain:visible")).to_have_count(5)
    expect(sites.locator("img")).to_have_count(0)
    page.emulate_media(forced_colors="none")
    click("Atrás")
    expect(page.get_by_label("Hijos a cargo")).to_have_value("1")
    click("Ver resultado")
    page.set_viewport_size(dict(width=1366, height=850))
    click("Ir al mapa")
    expect(page.get_by_label("Ayudas mensuales")).to_have_value("140.5")
    assert float(page.get_by_label("Ingresos netos mensuales").input_value()) > 1927
    page.get_by_role("button",name="Volver a la guía").click()
    audit("oscuro")
    page.keyboard.press("Tab")
    expect(page.get_by_role("button", name="Ver tutorial")).to_be_focused()
    page.keyboard.press("Tab")
    expect(page.get_by_role("button", name="Ver ejemplo", exact=True)).to_be_focused()
    page.keyboard.press("Tab")
    expect(page.get_by_role("searchbox")).to_be_focused()
    page.keyboard.type("50297")
    page.keyboard.press("Enter")
    click("Continuar")
    page.get_by_role("button",name="Introducir mi sueldo").press("Enter")
    page.get_by_label("Lo que cobras al mes (€)").fill("0")
    page.get_by_label("Lo que cobras al mes (€)").press("Enter")
    expect(page.get_by_label("Discapacidad reconocida")).to_have_count(0)
    page.get_by_label("Ayudas mensuales (€)").fill("900")
    page.get_by_label("Gastos familiares adicionales (€)").fill("0")
    page.get_by_label("Ahorro objetivo (€)").press("Enter")
    expect(page.locator(".gAmounts strong").first).to_have_text("270 €")
    click("Comprar")
    click("Ver ficha")
    expect(sites.first).to_have_attribute("href", "https://www.idealista.com/venta-viviendas/zaragoza-zaragoza/")
    expect(page.locator(".placeHead")).to_contain_text("Zaragoza")
    browser.close()
    assert not errors, errors
    print("Guided budget, map integration, offline, keyboard and accessibility OK")
