"""Check the Zaragoza example, budget hand-off, and the yearly cash flow."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

out = Path(".cache/year")
out.mkdir(parents=True, exist_ok=True)
errors = []
with sync_playwright() as runtime:
    browser = runtime.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p = browser.new_page(offline=True, viewport=dict(width=1340,height=960), reduced_motion="reduce")
    p.set_default_timeout(12000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.route("**/*",lambda r: errors.append(r.request.url) or r.abort())
    p.set_content(Path("MePuedoIndependizar.html").read_text())
    p.wait_for_selector(".postcard")
    p.add_script_tag(path="node_modules/axe-core/axe.min.js")

    def click(name):
        p.get_by_role("button", name=name, exact=True).click()

    def fill(name, amount):
        p.get_by_label(name, exact=True).fill(str(amount))

    def audit(name):
        for width in (1340,390,320):
            p.set_viewport_size(dict(width=width,height=920))
            if p.evaluate("() => [...document.querySelectorAll('dialog[open],html,.yearFlow,.eventLine')].some(el=>el.scrollWidth>el.clientWidth+1)"):
                errors.append((name,width,"overflow"))
            if width!=320:
                p.screenshot(path=out/f"{name}{width}.png")
        issues=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.slice(0,4).map(n=>n.target)])""")
        if issues:
            errors.append((name, issues))
        print(name, errors[-1:],flush=True)

    click("Saltar tutorial")
    click("Ver ejemplo · 44 s")
    p.wait_for_function("document.querySelector('video').readyState>=1")
    click("0:23 Compartir entre dos")
    p.wait_for_function("document.querySelector('video').currentTime>23.4")
    p.locator("video").evaluate("v=>v.pause()")
    assert p.locator(".chapters").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    audit("video")
    click("Probar con estas cifras")
    expect(p.locator(".labEdit")).to_contain_text("Zaragoza")
    click("Cerrar")
    p.get_by_role("button",name="Ejemplo de Zaragoza").click()
    expect(p.locator(".rentSplit")).to_contain_text("4.800 € al año")
    expect(p.locator(".rentSplit")).to_contain_text("700 €")
    shared_row=p.locator(".splitRow").last
    click("3")
    expect(shared_row).to_contain_text("266,67 €")
    click("2")
    audit("share")
    click("Ver el primer año entre 2")
    expect(p.locator(".yearCall")).to_contain_text("11.100 €")
    click("Añadir ingreso o gasto puntual")
    fill("Importe del movimiento 1",3680)
    expect(p.locator(".yearCall")).to_contain_text("280 € más")
    with p.expect_download() as save:
        click("Descargar calendario CSV")
    lines=save.value.path().read_text().splitlines()
    assert len(lines)==14 and lines[2].endswith(";-280,00")
    p.locator(".yearFlow").scroll_into_view_if_needed()
    audit("calendar")
    click("Eliminar movimiento 1")
    click("Cerrar")
    p.get_by_role("searchbox").fill("50297")
    p.get_by_role("searchbox").press("Enter")
    click("Mi alquiler")
    fill("Alquiler mensual (€)",800)
    click("Continuar")
    click("Introducir mi sueldo sin elegir profesión")
    fill("Lo que cobras al mes (€)",1800)
    click("Continuar")
    fill("Gastos sin alquiler (€)",500)
    fill("Ahorro objetivo (€)",200)
    click("Ver resultado")
    p.locator(".resultOptions summary").first.click()
    p.locator(".rentSplit fieldset button").nth(1).click()
    click("Planificar la mudanza entre 3")
    expect(p.get_by_label("Reparto del alquiler")).to_have_value("3")
    expect(p.get_by_label("Alquiler del piso",exact=True)).to_have_value("800")
    p.locator(".cashSchedule summary").click()
    expect(p.locator(".cashSchedule")).to_contain_text("533,34 € más")
    click("Añadir ingreso o gasto puntual")
    audit("plan")
    browser.close()
    assert not errors,errors
