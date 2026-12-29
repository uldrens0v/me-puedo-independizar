"""Generate distances to GeoNames mapped beaches (CC BY 4.0) from municipal map centres."""
import json
import math
import sys
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
towns = json.loads((root / "public/map.json").read_text())["towns"]
with zipfile.ZipFile(sys.argv[1]) as archive:
    lines = archive.read("ES.txt").decode().splitlines()
beaches = [(float(row[4]), float(row[5])) for row in (line.split("\t") for line in lines)
           if row[7] in ("BCH", "BCHS") and row[8] == "ES"]


def km(a, b, x, y):
    rad = math.radians
    hav = (math.sin(rad(a-x)/2)**2 +
           math.cos(rad(a))*math.cos(rad(x))*math.sin(rad(b-y)/2)**2)
    return 12742 * math.asin(math.sqrt(hav))


near = {}
for town in towns:
    x, y = town["x"], town["y"]
    if town["id"][:2] in ("35", "38"):
        lat, lon = 29.6 - (y-685)/42, (x+55)/34 - 18.4
    else:
        lat, lon = 44-y/98, x/75-9.5
    closest = min((km(lat, lon, a, b) for a, b in beaches
                   if abs(lat-a) < .1 and abs(lon-b) < .14), default=11)
    if closest <= 10:
        near[town["id"]] = round(closest, 1)
assert "08019" in near and "28079" not in near
(root / "src/beaches.json").write_text(json.dumps(near, sort_keys=True) + "\n")
print(len(beaches), "beaches,", len(near), "municipalities")
