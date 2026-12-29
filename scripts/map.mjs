import { readFileSync, writeFileSync } from "node:fs";
import { topology } from "topojson-server";
import { merge, feature } from "topojson-client";
import { presimplify, simplify } from "topojson-simplify";
import { geoTransform, geoPath } from "d3-geo";
const read = (k) => JSON.parse(readFileSync(".cache/" + k));
const t = simplify(presimplify(topology({ es: read("es") }, 100000)), 0.000028);
const gs = t.objects.es.geometries;
const path = geoPath(
  geoTransform({
    point(x, y) {
      this.stream.point(
        ...(x < -12
          ? [(x + 18.4) * 34 - 55, 685 + (29.6 - y) * 42]
          : [(x + 9.5) * 75, (44 - y) * 98]),
      );
    },
  }),
).digits(1);
function geometry(shape) {
  const d = path(shape);
  const [x, y] = path.centroid(shape);
  if (!d || !Number.isFinite(x + y))
    throw new Error("Empty or invalid geometry");
  const [[left, top], [right, bottom]] = path.bounds(shape);
  return {
    d,
    x: +x.toFixed(2),
    y: +y.toFixed(2),
    bounds: [left, top, right, bottom].map((v) => +v.toFixed(2)),
  };
}
const towns = gs.map((g) => ({ ...g.properties, ...geometry(feature(t, g)) }));
const offers = read("province-offers");
const provinces = [...new Set(towns.map((v) => v.id.slice(0, 2)))].map((id) => {
  const group = gs.filter((g) => g.properties.id.startsWith(id)),
    name = group[0].properties.province;
  const values = group
      .filter((g) => !g.properties.incasol)
      .map((g) => g.properties.rent)
      .filter(Boolean)
      .sort((a, b) => a - b),
    n = values.length;
  return {
    id,
    name,
    province: name,
    asking: offers[id],
    pop: group.reduce((n, t) => n + t.properties.pop, 0),
    ...geometry(merge(t, group)),
    rent: n
      ? Math.round(
          (values[Math.floor(n / 2)] + values[Math.ceil(n / 2) - 1]) * 50,
        ) / 100
      : null,
  };
});
const land = read("world")
  .features.filter((f) =>
    ["PRT", "FRA", "MAR", "DZA", "ITA", "AND", "GBR"].includes(
      f.properties.ADM0_A3,
    ),
  )
  .map((f) =>
    geoPath(
      geoTransform({
        point(x, y) {
          this.stream.point((x + 9.5) * 75, (44 - y) * 98);
        },
      }),
    ).digits(1)(f),
  );
writeFileSync("public/map.json", JSON.stringify({ towns, provinces, land }));
