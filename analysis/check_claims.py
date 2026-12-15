"""Stop a data refresh when results.json no longer supports the sentences written on the page."""
import json
import pathlib
import subprocess
import sys
from math import log10

ROOT = pathlib.Path(__file__).resolve().parent.parent
RESULTS = "web/public/results.json"
EARTH_MATCHES = {"OGLE-2013-BLG-0341L B b", "OGLE-2016-BLG-1195L b"}
TRANSIT, IMAGING = 0, 3


def share(group, test):
    return sum(map(test, group)) / max(1, len(group))


def problems(new, old=None):
    """List every written claim that the new results break."""
    counts, planets = new["counts"], new["planets"]
    transit = [p for p in planets if p[1] == TRANSIT]
    imaged = [p for p in planets if p[1] == IMAGING]
    matches = {p[0] for p in planets if p[4] and 0.5 <= p[3] <= 2 and 0.5 <= p[4] <= 2}
    checks = [
        (72 <= counts["transitShare"] <= 78, "transits are no longer about three in four of all planets"),
        (share(transit, lambda p: p[3] < 0.387) > 0.9, "transit planets no longer crowd inside Mercury's orbit"),
        (share(imaged, lambda p: p[3] > 30.07) > 0.5, "most imaged planets are no longer beyond Neptune"),
        (0.4 <= counts["plotted"] / counts["withOrbit"] <= 0.6, "about half the sky no longer falls away"),
        (matches == EARTH_MATCHES, f"the planets close to Earth changed: {sorted(matches)}"),
        (all(-2.5 <= log10(p[3]) <= 4.4 for p in planets), "an orbit falls outside the chart"),
        (all(-1.9 <= log10(p[4]) <= 4.05 for p in planets if p[4]), "a mass falls outside the chart"),
    ]
    if old:
        checks.append((counts["kept"] >= 0.98 * old["counts"]["kept"], "the archive lost more than 2% of its planets"))
    return [text for ok, text in checks if not ok]


def main():
    new = json.loads((ROOT / RESULTS).read_text())
    committed = subprocess.run(["git", "show", f"HEAD:{RESULTS}"], cwd=ROOT, capture_output=True)
    found = problems(new, json.loads(committed.stdout) if committed.returncode == 0 else None)
    if found:
        sys.exit("The page needs a rewrite before this data goes live:\n- " + "\n- ".join(found))
    print(f"All claims hold for {new['counts']['kept']} planets")


if __name__ == "__main__":
    main()
