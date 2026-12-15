"""Measure what each planet-finding method can see, and write web/public/results.json."""
import collections
import csv
import json
import math
import pathlib
import statistics

ROOT = pathlib.Path(__file__).resolve().parent.parent
SUN_RADIUS_AU = 0.00465047
MAIN = ["Transit", "Radial Velocity", "Microlensing", "Imaging"]
# Semi-major axis (AU) and mass (Earth masses), NASA planetary fact sheet.
SOLAR = [
    ("Mercury", 0.387, 0.0553), ("Venus", 0.723, 0.815), ("Earth", 1.0, 1.0), ("Mars", 1.524, 0.107),
    ("Jupiter", 5.203, 317.8), ("Saturn", 9.537, 95.2), ("Uranus", 19.19, 14.5), ("Neptune", 30.07, 17.1),
]
PERIOD_BINS = [(0, 3), (3, 10), (10, 30), (30, 100), (100, 300), (300, 1000)]


def number(text):
    return float(text) if text not in ("", None) else None


def measured_mass(row):
    """Mass in Earth masses, or None when it was only estimated from the radius."""
    if row["pl_bmassprov"] == "M-R relationship" or "CALCULATED" in row["pl_bmasse_reflink"].upper():
        return None
    return number(row["pl_bmasse"])


def orbit_au(row):
    """Published orbit size, or Kepler's third law when only the period is known."""
    size = number(row["pl_orbsmax"])
    if size:
        return size
    period, mass = number(row["pl_orbper"]), number(row["st_mass"])
    if period and mass:
        return (mass * (period / 365.25) ** 2) ** (1 / 3)
    return None


def transit_chance(star_radius_suns, orbit):
    """Chance that a randomly tilted circular orbit crosses its star as seen from Earth."""
    return min(1.0, star_radius_suns * SUN_RADIUS_AU / orbit)


def near(orbit, mass, ref_orbit, ref_mass, factor=2.0):
    """True when both orbit and mass are within the given factor of a reference planet."""
    return (abs(math.log(orbit / ref_orbit)) <= math.log(factor)
            and abs(math.log(mass / ref_mass)) <= math.log(factor))


def quartiles(values):
    if len(values) < 4:
        return None
    q1, q2, q3 = statistics.quantiles(values, n=4)
    return [round(q1, 4), round(q2, 4), round(q3, 4)]


def planet_record(row):
    """Name, method, year, orbit (AU), measured mass or null, radius, star temperature (K) or null."""
    method = row["discoverymethod"]
    mass, radius, heat = measured_mass(row), number(row["pl_rade"]), number(row.get("st_teff", ""))
    return [row["pl_name"], MAIN.index(method) if method in MAIN else 4, int(row["disc_year"]),
            float(f"{orbit_au(row):.4g}"), mass and float(f"{mass:.4g}"), radius and float(f"{radius:.3g}"),
            heat and round(heat)]


def load(path):
    with open(path, encoding="utf-8") as handle:
        rows = list(csv.DictReader(handle))
    return rows, [r for r in rows if r["pl_controv_flag"] != "1"]


def analyse(rows, kept):
    points = []
    for r in kept:
        orbit, mass = orbit_au(r), measured_mass(r)
        if orbit and mass:
            points.append((r, orbit, mass))

    wobble = [m for r, o, m in points if r["discoverymethod"] == "Radial Velocity" and 0.5 <= o <= 2]
    methods = []
    for name in MAIN:
        group = [r for r in kept if r["discoverymethod"] == name]
        methods.append({
            "method": name,
            "planets": len(group),
            "orbit": quartiles([o for r in group if (o := orbit_au(r))]),
            "mass": quartiles([m for r in group if (m := measured_mass(r))]),
            "massCount": sum(measured_mass(r) is not None for r in group),
            "distancePc": quartiles([d for r in group if (d := number(r["sy_dist"]))]),
        })

    bins = []
    for low, high in PERIOD_BINS:
        seen, implied = 0, 0.0
        for r in kept:
            period = number(r["pl_orbper"])
            if r["discoverymethod"] != "Transit" or period is None or not low <= period < high:
                continue
            orbit, star = orbit_au(r), number(r["st_rad"])
            if not orbit or not star:
                continue
            seen += 1
            implied += 1 / transit_chance(star, orbit)
        bins.append({"from": low, "to": high, "seen": seen, "implied": round(implied),
                     "each": round(implied / seen, 1) if seen else None})

    solar = []
    for name, orbit, mass in SOLAR:
        solar.append({"name": name, "orbit": orbit, "mass": mass,
                      "similar": sum(near(o, m, orbit, mass) for _, o, m in points),
                      "transitOneIn": round(1 / transit_chance(1.0, orbit))})

    others = collections.Counter(r["discoverymethod"] for r in kept if r["discoverymethod"] not in MAIN)
    transit_periods = [p for r in kept if r["discoverymethod"] == "Transit" and (p := number(r["pl_orbper"]))]
    return {
        "counts": {
            "archive": len(rows), "controversial": len(rows) - len(kept), "kept": len(kept),
            "massEstimated": sum(measured_mass(r) is None and bool(r["pl_bmasse"]) for r in kept),
            "plotted": len(points), "withOrbit": sum(orbit_au(r) is not None for r in kept),
            "massMinimum": sum(r["pl_bmassprov"] == "Msini" for r, _, _ in points),
            "wobbleNearEarth": len(wobble),
            "wobbleGiantShare": round(100 * sum(m >= 95.2 for m in wobble) / len(wobble), 1),
            "transitShare": round(100 * methods[0]["planets"] / len(kept), 1),
            "transitUnder100d": round(100 * sum(p < 100 for p in transit_periods) / len(transit_periods), 1),
            "inverseUsed": sum(b["seen"] for b in bins),
            "others": sum(others.values()),
        },
        "methods": methods, "bins": bins, "solar": solar,
        "planets": [planet_record(r) for r in kept if orbit_au(r)],
    }


def main():
    raw = ROOT / "data" / "raw"
    result = analyse(*load(raw / "pscomppars.csv"))
    result["retrieved"] = json.loads((raw / "meta.json").read_text())["retrieved"]
    (ROOT / "web" / "public" / "results.json").write_text(json.dumps(result, separators=(",", ":")))
    print(json.dumps({k: v for k, v in result.items() if k != "planets"}, indent=1))


if __name__ == "__main__":
    main()
