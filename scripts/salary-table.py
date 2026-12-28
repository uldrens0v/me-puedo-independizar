"""Write the reviewed national salary catalogue to a spreadsheet-ready CSV."""
import csv
import json
from pathlib import Path

catalog = json.loads(Path("src/salaries.json").read_text())
with Path("Salarios.csv").open("w", encoding="utf-8-sig", newline="") as out:
    table = csv.writer(out, delimiter=";")
    table.writerow(["Sector de búsqueda", "Profesión", "Bruto anual de referencia (EUR)", "Nivel",
                    "Categoría de la fuente", "Fuente", "Fecha o año", "Registros en la unidad más frecuente", "Enlace"])
    for item in sorted(catalog["jobs"], key=lambda j: (j["sector"], j["name"])):
        group = catalog["groups"][item["group"]]
        specific = "annual" in item
        value = item.get("annual", group["pay"])
        url = ("https://es.indeed.com/career/" + item["id"] + "/salaries" if specific
               else "https://www.ine.es/jaxiT3/Tabla.htm?t=" + group["table"])
        level = "Puesto" if specific else ("Sector" if group["table"] == "28185" else "Grupo ocupacional")
        table.writerow([item["sector"], item["name"], f"{value:.2f}".replace(".",","), level,
                        item.get("title",group["label"]), "Indeed España" if specific else "INE",
                        item.get("date","2024"), item.get("n",""), url])
