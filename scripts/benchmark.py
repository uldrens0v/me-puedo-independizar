"""Measure input dispatch to the second animation frame; not an INP measurement."""
from pathlib import Path
import os
import statistics
from playwright.sync_api import sync_playwright

with sync_playwright() as s:
    browser = s.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport=dict(width=1440, height=900))
    page.set_content(Path("MePuedoIndependizar.html").read_text())
    page.get_by_role("heading",name="Tu presupuesto").wait_for()
    for mode in ("Provincias", "Municipios"):
        page.get_by_text(mode, exact=True).click()
        page.wait_for_timeout(500)
        values = page.evaluate("""async()=>{
            const el=document.querySelector('[aria-label="Simular salario"]');
            const frame=()=>new Promise(r=>requestAnimationFrame(r));
            const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set;
            let times=[];
            for (let i=0;i<12;i++){
              await frame(); const t=performance.now();
              set.call(el,1200+i*65);el.dispatchEvent(new Event('input',{bubbles:true}));
              await frame();await frame();times.push(performance.now()-t);
            }
            return times
        }""")
        print(mode, round(statistics.median(values), 2), "ms", [round(v,1) for v in values])
    browser.close()
