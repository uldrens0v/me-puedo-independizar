"""Validate the portable comparison, its export and the calculator handoff."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

cache = Path(".cache/space")
cache.mkdir(exist_ok=True, parents=True)
errors = []


def click(name):
    page.get_by_role("button", name=name, exact=True).click()


def inspect(name, widths):
    page.mouse.move(0, 0)
    for width in widths:
        page.set_viewport_size(dict(width=width, height=920 if width > 400 else 844))
        page.wait_for_timeout(160)
        page.screenshot(path=cache / f"{name}-{width}.png")
        wide = page.evaluate("""() => [...document.querySelectorAll('html,dialog[open],.spaceColumn')]
             .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className || el.tagName)""")
        if wide:
            errors.append((name, width, wide))
    if os.getenv("AXE"):
        issues = page.evaluate("""async()=> (await axe.run(document,{
            runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}
        })).violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.target)])""")
        if issues:
            errors.append((name, issues))
    print(name, errors[-1:], flush=True)


with sync_playwright() as s:
    browser = s.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(offline=True, reduced_motion="reduce")
    page.set_default_timeout(7500)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda r: errors.append(r.request.url) or r.abort())
    page.set_content(Path("MePuedoIndependizar.html").read_text())
    page.wait_for_selector(".postcard")
    page.evaluate("document.fonts.ready")
    if os.getenv("AXE"):
        page.add_script_tag(path="node_modules/axe-core/axe.min.js")
    inspect("inicio", [390, 1440])
    page.locator(".sl-front").click()
    dialog = page.locator(".spaceDialog")
    expect(dialog.locator(".spaceFigure strong")).to_have_text(["33 m²","47 m²","71 m²"])
    expect(dialog.locator(".spacePrice").first).to_contain_text("Faltan 253,5 €")
    inspect("metros", [1440, 780, 390, 320])
    with page.expect_download() as downloaded:
        click("Guardar comparativa en PNG")
    downloaded.value.save_as(cache/"comparativa.png")
    assert (cache/"comparativa.png").read_bytes()[:8] == b"\x89PNG\r\n\x1a\n"
    nearby = dialog.locator(".spaceNear button").first
    replacement = nearby.locator("span").evaluate("el=>el.firstChild.textContent")
    nearby.click()
    expect(dialog.locator(".spacePlace").last).to_contain_text(replacement)
    expect(dialog.locator(".spacePlace").last).to_be_focused()
    page.get_by_label("Alquiler máximo al mes (€)").fill("0")
    expect(dialog.locator(".spaceFigure strong").first).to_have_text("0 m²")
    click("1.000 €")
    expect(dialog.locator(".spaceFigure strong").first).to_have_text("44 m²")
    page.get_by_label("Quiero un piso de").select_option("40")
    expect(dialog.locator(".spacePrice").first).to_contain_text("892 €")
    dialog.locator(".spacePlace").last.click()
    other = page.get_by_role("combobox",name="Buscar otra zona o código INE")
    expect(other).to_be_focused()
    other.fill("48916")
    inspect("buscar", [390, 1440])
    other.press("Enter")
    expect(dialog.locator(".spaceFigure").last).to_contain_text("Referencia provincial")
    dialog.locator(".spacePlace").nth(1).click()
    other.fill("08019")
    other.press("Enter")
    expect(dialog.locator(".spacePrice").nth(1)).to_contain_text("804 €")
    dialog.locator(".commute summary").click()
    trips = dialog.locator(".tripZones fieldset")
    for i, (cost, minutes) in enumerate([("0","30"),("3","90"),("9","115")]):
        group = trips.nth(i)
        group.locator("select").select_option("daily")
        group.get_by_label("Ida y vuelta (€)").fill(cost)
        group.get_by_label("Ida y vuelta (min/día)").fill(minutes)
    expect(trips.nth(1)).to_contain_text("28 € menos")
    expect(trips.nth(1)).to_contain_text("20 h más de viaje")
    expect(trips.nth(1)).to_contain_text("1,4 € por cada hora")
    page.get_by_label("Días presenciales al mes").fill("8")
    expect(trips.nth(1)).to_contain_text("64 € menos")
    trips.first.get_by_label("Alquiler al mes (€)").fill("900")
    listing = trips.nth(1).get_by_label("Alquiler al mes (€)")
    listing.fill("-2")
    expect(listing).to_have_attribute("aria-invalid","true")
    expect(trips.nth(1)).not_to_contain_text("64 € menos")
    listing.fill("750,00")
    trips.nth(1).get_by_label("Ida y vuelta (€)").fill("6")
    expect(trips.nth(1)).to_contain_text("102 € menos")
    expect(trips.nth(1)).to_contain_text("8 h más de viaje")
    page.get_by_label("Días presenciales al mes").fill("20")
    expect(trips.nth(1)).to_contain_text("30 € menos")
    expect(trips.nth(1)).to_contain_text("1,5 € por cada hora")
    expect(trips.nth(1)).to_contain_text("Dejas de ahorrar con 25 días presenciales")
    dialog.locator(".commute").evaluate("el=>el.scrollIntoView({block:'center'})")
    inspect("trayectos", [1440, 390, 320])
    listing.fill("")
    expect(trips.nth(1)).to_contain_text("924 € al mes")
    click("Ver 40 m² en Madrid")
    expect(page.locator(".rentChoice")).to_contain_text("892 €")
    expect(page.get_by_label("Superficie del mapa")).to_have_value("40")
    click("Ir al mapa")
    click("Comparar")
    click("Comparar Madrid, Valencia y Zaragoza")
    page.locator(".sl-compare").click()
    expect(dialog.locator(".spacePlace").last).to_contain_text("Zaragoza")
    page.keyboard.press("Escape")
    expect(page.locator(".comparison")).to_be_visible()
    click("Cerrar")
    search=page.get_by_role("combobox",name="Buscar provincia o municipio")
    search.fill("28079")
    search.press("Enter")
    page.locator(".sl-detail").click()
    expect(page.get_by_label("Alquiler máximo al mes (€)")).to_have_value("405")
    click("Ver 45 m² en Madrid")
    expect(page.locator(".unitLine")).to_contain_text("45 m²")
    browser.close()
    assert not errors, errors
    print("Zones, price per area, travel time, export and navigation OK")
