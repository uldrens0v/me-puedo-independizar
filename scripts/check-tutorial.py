"""Simulate the production origin and changing networks without contacting a server."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = "https://me-puedo-independizar.pages.dev/"
network = "192.0.2.1"
errors = []
cache = Path(".cache/tour")
cache.mkdir(exist_ok=True, parents=True)


def respond(route):
    url = route.request.url
    assert url.startswith(BASE), url
    path = url.removeprefix(BASE) or "index.html"
    if path == "cdn-cgi/trace":
        if network is None:
            return route.abort()
        return route.fulfill(body=f"fl=mock\nip={network}\nloc=ES\n")
    route.fulfill(path=Path("dist") / path)


def click(name):
    page.get_by_role("button", name=name, exact=True).click()


def audit(name):
    expect(page.locator(".tutorial")).to_be_focused()
    assert page.locator(".tutorial").evaluate("""el => {
        const style = getComputedStyle(el);
        return style.borderLeft === style.borderRight;
    }"""), name
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name
    page.screenshot(path=cache / f"{name}.png")
    if os.getenv("AXE"):
        issues = page.evaluate("""async()=> (await axe.run(document,{
            runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}
        })).violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.target)])""")
        print(name, issues, flush=True)
        errors.extend(issues)


with sync_playwright() as s:
    browser = s.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    # Keep every reload on the simulated network. check-pwa.py exercises the
    # actual service worker against an HTTP server in a separate context.
    page = browser.new_page(viewport=dict(width=390, height=844), reduced_motion="reduce",
                            service_workers="block")
    page.set_default_timeout(6500)
    page.route("**/*", respond)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(BASE)
    tip = page.get_by_role("group", name="Tutorial", exact=True)
    expect(tip).to_be_visible()
    click("Saltar tutorial")
    expect(tip).to_have_count(0)
    page.reload()
    expect(page.get_by_role("button", name="Ver tutorial",exact=True)).to_be_visible()
    network = "2001:db8::1"
    page.reload()
    expect(tip).to_be_visible()
    saved = page.evaluate("JSON.stringify(localStorage)")
    assert network not in saved and "192.0.2.1" not in saved
    assert page.evaluate('JSON.parse(localStorage["viveaqui.tutorial"]).length') == 2
    for network in ["192.0.2.1", None]:
        page.reload()
        expect(page.get_by_role("button", name="Ver tutorial",exact=True)).to_be_visible()
    click("Ver tutorial")
    expect(tip).to_be_visible()
    if os.getenv("AXE"):
        page.add_script_tag(path="node_modules/axe-core/axe.min.js")
    search = page.get_by_role("searchbox")
    search.fill("08019")
    search.press("Enter")
    click("Mi alquiler")
    amount = page.get_by_label("Alquiler mensual (€)", exact=True)
    amount.fill("0")
    click("Continuar")
    expect(amount).to_be_visible()
    amount.fill("680.50")
    click("Continuar")
    click("No tengo trabajo")
    expect(tip).to_contain_text("0 € de sueldo")
    click("Atrás")
    click("Atrás")
    expect(amount).to_have_value("680.50")
    click("Continuar")
    click("No tengo trabajo")
    page.get_by_label("Ayudas mensuales (€)").fill("950")
    click("Ver resultado")
    expect(page.locator(".gAmounts strong").first).to_have_text("285 €")
    expect(page.locator(".gAnswer")).to_contain_text("395,5 € por encima")
    expect(page.locator("dl")).to_contain_text("-330,5 €")
    click("Cambiar alquiler")
    amount.fill("720")
    click("Atrás")
    expect(page.locator(".gAnswer")).to_contain_text("395,5 € por encima")
    click("Cambiar alquiler")
    amount.fill("700.50")
    click("Actualizar resultado")
    expect(page.locator(".gAnswer")).to_contain_text("415,5 € por encima")
    click("Ver anuncios")
    expect(page.locator(".portalSites a").first).to_have_attribute("href", "https://www.idealista.com/alquiler-viviendas/barcelona-barcelona/")
    audit("portales")
    click("Revisar el balance")
    audit("balance")
    click("Paso anterior del tutorial")
    click("Revisar el balance")
    click("Explorar el mapa")
    audit("mapa")
    for width in [320, 768, 1366, 390]:
        page.set_viewport_size(dict(width=width, height=844))
        assert page.evaluate("""() => {
            const [pin, size, controls] = ['.pin', '.sizeTag', '.controls'].map(
                sel => document.querySelector(sel).getBoundingClientRect());
            const separate = (a,b) => a.bottom <= b.top || a.top >= b.bottom || a.right <= b.left || a.left >= b.right;
            return separate(pin,size) && separate(size,controls) && document.documentElement.scrollWidth <= innerWidth;
        }"""), width
    click("Ver el ranking")
    audit("ranking")
    click("Paso anterior del tutorial")
    click("Ver el ranking")
    click("Comparar zonas")
    audit("comparar")
    click("Ver ofertas de empleo")
    audit("ofertas")
    click("Ver guardados")
    audit("guardados")
    click("Planificar la mudanza")
    audit("mudanza")
    expect(page.get_by_label("Alquiler del piso")).to_have_value("700.5")
    click("Terminar tutorial")
    expect(tip).to_have_count(0)
    expect(page.locator("dialog")).to_have_count(0)
    expect(page.locator(".adjust")).to_contain_text("285 €")
    page.reload()
    expect(page.get_by_role("button", name="Ver tutorial",exact=True)).to_be_visible()
    page.add_init_script("Object.defineProperty(window, 'localStorage', { get() { throw Error('disabled') } })")
    page.reload()
    expect(tip).to_be_visible()
    click("Ir al mapa")
    expect(tip).to_have_count(0)
    browser.close()
    assert not errors, errors
    print("Network changes, skip, replay, rent, unemployment, portals and map tour OK")
