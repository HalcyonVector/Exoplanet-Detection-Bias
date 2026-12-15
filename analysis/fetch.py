"""Download the NASA Exoplanet Archive composite table to data/raw/pscomppars.csv."""
import datetime as dt
import json
import pathlib
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
COLUMNS = (
    "pl_name,hostname,discoverymethod,disc_year,disc_facility,pl_orbper,pl_orbper_reflink,"
    "pl_orbsmax,pl_orbsmax_reflink,pl_rade,pl_rade_reflink,pl_bmasse,pl_bmasse_reflink,pl_bmassprov,"
    "st_mass,st_rad,st_teff,sy_dist,pl_controv_flag,tran_flag,rv_flag"
)


def main():
    query = urllib.parse.urlencode({"query": f"select {COLUMNS} from pscomppars order by pl_name", "format": "csv"})
    url = f"https://exoplanetarchive.ipac.caltech.edu/TAP/sync?{query}"
    with urllib.request.urlopen(url, timeout=180) as response:
        body = response.read()
    if not body.startswith(b"pl_name,"):
        raise SystemExit("The archive returned an error instead of a table:\n" + body[:400].decode())
    raw = ROOT / "data" / "raw"
    raw.mkdir(parents=True, exist_ok=True)
    (raw / "pscomppars.csv").write_bytes(body)
    (raw / "meta.json").write_text(json.dumps({"retrieved": dt.date.today().isoformat()}))
    print(f"Saved {body.count(bytes([10])) - 1} planets")


if __name__ == "__main__":
    main()
