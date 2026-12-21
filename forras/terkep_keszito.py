# terkep_adat.js készítése a Natural Earth közkincs (public domain) térképéből.
# Kell hozzá: pip install pyshp shapely ; és kicsomagolva a mappában: ne_10m_admin_0_countries, ne_110m_admin_0_countries, ne_10m_populated_places
# Futtatás: python terkep_keszito.py <shp-mappa> <kimenet>
import sys, glob, math, json, shapefile, warnings
from shapely.geometry import shape, box
warnings.filterwarnings("ignore")
BE, KI = sys.argv[1:3]
olvas = lambda n: shapefile.Reader(glob.glob(f"{BE}/**/{n}.shp", recursive=True)[0][:-4], encoding="utf8")
EU = box(-25, 33.5, 45, 72)
def vet(lon, lat):  # Mercator, 1 egység = 0,01 fok
    lat = max(-60, min(80, lat))
    return round((lon + 180) * 100), round(18000 - math.degrees(math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))) * 100)
def ut(g, turi, mini):
    ki = ""
    for p in (g.geoms if hasattr(g, "geoms") else [g]):
        if p.geom_type != "Polygon" or p.area < mini: continue
        for gy in [p.exterior, *p.interiors]:
            q = []
            for c in gy.simplify(turi).coords:
                v = vet(c[0], c[1])
                if not q or v != q[-1]: q.append(v)
            if len(q) < 4: continue
            q = q[:-1]
            ki += f"M{q[0][0]} {q[0][1]}l" + " ".join(f"{b[0]-a[0]} {b[1]-a[1]}" for a, b in zip(q, q[1:])).replace(" -", "-") + "z"
    return ki
orsz = {}
for n, reszletes in (("ne_10m_admin_0_countries", 1), ("ne_110m_admin_0_countries", 0)):
    for r in olvas(n).iterShapeRecords():
        iso = r.record["ISO_A2_EH"]; iso = iso if len(iso) == 2 and iso != "-9" else r.record["ADM0_A3"]
        if iso == "AQ" or iso in orsz: continue
        g = shape(r.shape.__geo_interface__).buffer(0)
        kozel = g.intersection(EU).area > .3 * g.area
        erinti = g.intersects(EU)
        if reszletes and not erinti: continue
        d = ut(g, .012 if kozel else .05 if erinti else .1, .0009 if kozel else .02 if erinti else .05)
        if d: orsz[iso] = [r.record["NAME_HU"] or r.record["NAME"], d]
# az Európán kívüli kis országok neve is kell a városokhoz
nevek = {}
for r in olvas("ne_10m_admin_0_countries").iterRecords():
    if len(r["ISO_A2_EH"]) == 2: nevek.setdefault(r["ISO_A2_EH"], r["NAME_HU"] or r["NAME"])
var = {}
for r in olvas("ne_10m_populated_places").iterRecords():
    lo, la = r["LONGITUDE"], r["LATITUDE"]
    if (-25 < lo < 45 and 33 < la < 72) or r["SCALERANK"] <= 4:
        var.setdefault((r["NAME_HU"] or r["NAME"], r["ISO_A2"]), (r["POP_MAX"], round(la, 2), round(lo, 2)))
vl = [[n, i, a, o] for (n, i), (p, a, o) in sorted(var.items(), key=lambda x: -x[1][0]) if len(i) == 2 and i != "-9"]
with open(KI, "w", encoding="utf8") as f:
    f.write("// Térképadat az utazásokhoz. Forrás: Natural Earth (közkincs). Készíti: forras/terkep_keszito.py\n")
    f.write("window.TERKEP = " + json.dumps({"orszagok": orsz, "nevek": nevek, "varosok": vl}, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(orsz), "ország,", len(vl), "város", [k for k in ("AT", "MT", "GR", "EE", "FI", "PL", "HU", "US", "JP") if k not in orsz])
