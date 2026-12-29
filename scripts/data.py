"""Reproduce the 2024 baseline and 2025 rental observations. Never silently mix source versions."""

import csv
import hashlib
import json
import re
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from urllib.request import urlretrieve

CACHE = Path(".cache")
SOURCES = {
    "incasol25": (
        "https://analisi.transparenciacatalunya.cat/resource/qww9-bvhh.csv?any=2025&periode=gener-desembre&$limit=2000&$order=codi_territorial",
        "09d530d6c427f25980c097cc9de8bc85cd2b7509f869e14c062a9ba19d1505e3",
    ),
    "incasol": (
        "https://analisi.transparenciacatalunya.cat/resource/qww9-bvhh.csv?any=2024&periode=gener-desembre&$limit=2000&$order=codi_territorial",
        "c0231e58f32c17db934881663d334a132cdb2fa063048772cf4ae9c44ca01b9c",
    ),
    "rent": (
        "https://raw.githubusercontent.com/albaaa1998-ui/Mapa-alquiler-espana/1a8baff9da3dd518236e4e11349eef537ffeb55b/datos/serpavi_muni_2024.csv",
        "33ffdb065d6912d3b0dc2c20899d35e359fdbf65cfefa71fcb8e7d2703f30c09",
    ),
    "padron": (
        "https://www.ine.es/jaxiT3/files/t/es/csv_bdsc/29005.csv",
        "82ec11d6a428cd6605e57f4e3580e5b2940edce6a2317d11fd1f78538382dd3a",
    ),
    "geo24": (
        "https://gisco-services.ec.europa.eu/distribution/v2/lau/geojson/LAU_RG_01M_2024_4326.geojson",
        "ae07901e0a11cb7891d1a6d6a31cfd833e25672ca318908856b0e34a1acca594",
    ),
    "world": (
        "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson",
        "3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb",
    ),
}


def inputs():
    CACHE.mkdir(exist_ok=True)
    for name, (url, expected) in SOURCES.items():
        dest = CACHE / name
        source = dest if dest.exists() else dest.with_suffix(".part")
        if source != dest:
            urlretrieve(url, source)
        with source.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        if digest != expected:
            raise ValueError(f"{name} checksum changed. Review {url} before updating.")
        if source != dest:
            source.replace(dest)


def formatted(name):
    parts = []
    for part in name.split("/"):
        title, sep, article = part.partition(", ")
        if sep and article.lower() in ("el","la","los","las","a","o","as","os","l'","es","sa","ses","els","les","s'","eth","era"):
            part = article.capitalize() + ("" if article.endswith("'") else " ") + title
        parts.append(part)
    return "/".join(parts)


def price(row):
    if row.get("alquiler_mes", "NA") == "NA":
        return dict(rent=None, m2=None, contracts=None)
    euros = Decimal(row["alquiler_mes"]).quantize(Decimal(".01"), rounding=ROUND_HALF_UP)
    unit = Decimal(row["precio_m2"])
    contracts = int(row["n_contratos"])
    if not (0 < euros < 100000 and 0 < unit < 1000 and contracts > 0):
        raise ValueError(f"Invalid record {row['cod_mun']}")
    return dict(rent=float(euros), m2=float(unit), contracts=contracts)


def deposits(source, year, population):
    bands = {"<= 350 euros/mes": "Hasta 350 €", "> 350 i <= 450 euros/mes": "Más de 350 y hasta 450 €",
             "> 450 i <= 600 euros/mes": "Más de 450 y hasta 600 €", "> 600 euros/mes": "Más de 600 €"}
    bonds = {}
    with (CACHE / source).open(encoding="utf-8-sig") as file:
        for record in csv.DictReader(file):
            code = record["codi_territorial"]
            value = float(record["renda"]) if record["renda"] else None
            if (record["ambit_territorial"] != "Municipi" or code in bonds or code not in population or record["any"] != year
                    or record["periode"] != "gener-desembre" or (value is not None and not 0 < value < 100000)):
                raise ValueError(f"Invalid annual rental deposit record {code}")
            bonds[code] = dict(value=value, count=int(record['habitatges']), band=bands[record["tram_preus"]])
    return bonds


def asking_prices(population):
    # Transcribed public report values, in euros per square metre and month.
    path = Path("scripts/oferta-2025.csv")
    offers = {}
    with path.open(encoding="utf-8") as file:
        for record in csv.DictReader(file):
            code = record["ine"]
            price = float(record["eur_m2"])
            route = record["ruta"]
            if (code in offers or not 0 < price < 100 or
                    not re.fullmatch(r"[a-z0-9-]+/[a-z0-9-]+(/[a-z0-9-]+)?", route)):
                raise ValueError(f"Invalid price or route for {code}")
            if len(code) == 2:
                rate = float(record["variacion_provincial_pct"])
                if not -100 < rate < 100 or route.count("/") != 1:
                    raise ValueError(f"Invalid provincial rate for {code}")
                offers[code] = dict(unit=price, path=route, change=rate)
            else:
                if (code not in population or record["variacion_provincial_pct"]
                        or route.rsplit("/", 1)[0] != offers[code[:2]]["path"]):
                    raise ValueError(f"Incorrect municipality or province for {code}")
                offers[code] = dict(unit=price, path=route)
    if {k for k in offers if len(k)==2} != {k[:2] for k in population} - {"51"}:
        raise ValueError("Missing or unexpected province")
    return offers, hashlib.sha256(path.read_bytes().replace(b"\r\n",b"\n")).hexdigest()


def main():
    inputs()
    with (CACHE / "rent").open(encoding="utf-8-sig") as file:
        rows = list(csv.DictReader(file))
    rent = {r["cod_mun"]: r for r in rows}
    if len(rows) != len(rent) or any(len(i) != 5 or not i.isdigit() for i in rent):
        raise ValueError("Invalid or duplicate INE codes")
    names = {code[:2]: formatted(row["provincia"]) for code, row in rent.items()}
    names.update({"07": "Illes Balears", "46": "Valencia/València"})
    # The historic series includes former municipalities with empty totals.
    population = {}
    official = {}
    with (CACHE / "padron").open(encoding="utf-8-sig") as file:
        for location, sex, year, value in csv.reader(file, delimiter=";"):
            if (year, sex) != ("2024", "Total") or not value:
                continue
            code = location[:5]
            if code in population:
                raise ValueError(f"Duplicate INE population {code}")
            official[code] = formatted(location[6:])
            population[code] = int(value.replace(".", ""))
    bonds = deposits("incasol", "2024", population)
    current = deposits("incasol25", "2025", population)
    offers, snapshot = asking_prices(population)
    (CACHE / "province-offers").write_text(json.dumps({k:v for k,v in offers.items() if len(k)==2}))
    features, ids = [], set()
    for f in json.loads((CACHE / "geo24").read_bytes())["features"]:
        p = f["properties"]
        if p["CNTR_CODE"] != "ES":
            continue
        i = p["GISCO_ID"].removeprefix("ES_")
        if len(i) != 5 or not i.isdigit() or i in ids:
            raise ValueError(f"Invalid LAU ID {i}")
        ids.add(i)
        row = rent.get(i, {})
        f["properties"] = dict(id=i, name=formatted(row.get("municipio", p["LAU_NAME"])),
                               province=names[i[:2]], pop=population[i], **price(row))
        if i in offers:
            f["properties"]["asking"] = offers[i]
        if i in current:
            f["properties"]["deposit25"] = current[i]
        if i in bonds:
            f["properties"]["deposit"] = bonds[i]
            if not f["properties"]["rent"] and bonds[i]["value"]:
                f["properties"].update(incasol=True, rent=bonds[i]["value"])
        if official[i] != f["properties"]["name"]:
            f["properties"]["alias"] = official[i]
        features.append(f)
    if ids != population.keys():
        raise ValueError("GISCO and INE 2024 municipalities differ")
    unmatched = sorted(rent.keys() - ids)
    if any(price(rent[i])["rent"] for i in unmatched):
        raise ValueError("Priced municipality missing from geometry")
    report = dict(sources=SOURCES, populationMatches=len(population), municipalities=len(ids), sourceRows=len(rows),
                  matched=len(ids & rent.keys()), unmatched=unmatched,
                  noSource=sorted(ids - rent.keys()),
                  depositRecords=len(bonds), depositPrices=sum(bool(b["value"]) for b in bonds.values()),
                  additionalPrices=sum(f["properties"].get("incasol", False) for f in features),
                  additionalBands=sum("deposit" in f["properties"] and not f["properties"]["rent"] for f in features),
                  priced=sum(f["properties"]["rent"] is not None for f in features))
    local_offers = {i for i in offers if len(i) == 5}
    local_bonds = {i for i, v in current.items() if v["value"]}
    historical = {f["properties"]["id"] for f in features if f["properties"]["rent"]}
    report["rents2025"] = dict(
        report="https://www.idealista.com/sala-de-prensa/informes-precio-vivienda/alquiler/report/2025/",
        historicalPages="https://www.idealista.com/sala-de-prensa/informes-precio-vivienda/alquiler/{ruta}/historico/",
        snapshot="scripts/oferta-2025.csv", sha256LF=snapshot,
        provincialOffers=len(offers)-len(local_offers), municipalOffers=len(local_offers),
        depositRecords=len(current), depositPrices=len(local_bonds), both=len(local_offers & local_bonds),
        municipalSources=len(local_offers | local_bonds),
        projected=len(historical - local_offers - local_bonds - {"51001"}),
        historicalOnly=["51001"], localTotal=len(local_offers | local_bonds | historical),
        localWithSize=len(local_offers | {i for i in historical if rent.get(i, {}).get("alquiler_mes","NA") != "NA"}))
    Path("public/coverage.json").write_text(json.dumps(report, indent=2) + "\n")
    (CACHE / "es").write_text(json.dumps(dict(type="FeatureCollection", features=features)))
    print(f"{report['priced']} priced municipalities out of {len(ids)}")


if __name__ == "__main__":
    main()
