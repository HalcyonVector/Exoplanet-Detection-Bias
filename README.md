# Exoplanet Detection Bias: What Planet Hunting Misses

Does the list of known planets show what is out there, or what we are able to see? This project answers that by measuring how each way of finding planets shapes the catalogue. It takes all 6,477 confirmed planets in the NASA Exoplanet Archive, removes disputed ones and masses that were only guessed from a planet's size, fills in missing orbit sizes with Kepler's third law, and compares where each detection method finds its planets. It then uses the geometry of transits to work out how many planets each one we catch stands for, and tests how many planets like our own eight have been found. The results are explored as a scrolling picture in which every planet with a known orbit circles one point, then rearranges to show each finding.

Built with Python (standard library only) for the analysis, and React, TypeScript, Astryx and the Canvas API for the page that presents it.

> **What it's for:** seeing why "most known planets hug their star" is mostly a fact about telescopes, and checking how rarely anyone looking at our own Solar System would notice Earth.

**Live demo:** [halcyonvector.github.io/Exoplanet-Detection-Bias](https://halcyonvector.github.io/Exoplanet-Detection-Bias/)

![Opening view: 6,411 known planets drawn as dots circling one point, tinted by the temperature of their star, over the orbits of our own eight planets](docs/screenshots/sky.png)

![Planets with a measured mass, plotted by distance from their star and mass on log scales, with the Solar System planets marked: most finds sit close in or far heavier than Earth](docs/screenshots/mass-and-distance.png)

---

## Disclaimer

This is a personal learning project. It is **not an estimate of how common planets are** and is not affiliated with NASA or the NASA Exoplanet Archive. The transit correction covers orbital alignment only, so its figures describe one part of the bias, not all of it (see [Honest Limitations](#honest-limitations)).

---

## Findings

All figures come from the archive as retrieved on 16 December 2026. Distances are in astronomical units (AU), where Earth's distance from the Sun is 1.

- **Three in four known planets come from one method.** Of 6,419 undisputed planets, 4,793 (74.7%) were found by transit, 1,173 by radial velocity, 296 by microlensing, 95 by direct imaging and 62 by other methods.
- **Transits find planets that hug their star.** 95.2% of transit planets with a known orbit sit closer to their star than Mercury does to the Sun, and 96.0% of those with a known period have a year under 100 days.
- **Radial velocity reaches Earth's distance, but mostly finds giants there.** Of 355 such planets orbiting between 0.5 and 2 AU with a measured mass, 89.3% are at least as heavy as Saturn. The median is 566 Earth masses.
- **Imaging only sees the far outskirts.** 73.4% of imaged planets with a known orbit are farther out than Neptune, and the median mass is about 3,900 Earths.
- **The longer the year, the more planets we miss.** Counting only orbits tilted out of view, each transit planet with a year under 3 days stands for about 8 planets. At 300 to 1,000 days it stands for about 237, though that rests on just 25 planets.
- **Earth is hard to spot from outside.** A randomly placed observer has a 1 in 215 chance of being lined up to see Earth cross the Sun. For Jupiter it is 1 in 1,119, and for Neptune 1 in 6,466.
- **Nearly half the masses in the archive are not measurements.** 3,032 of the 6,419 were estimated from the planet's radius. Plotting them would draw the estimation formula, not the planets, so they are left out.
- **Only two planets come close to Earth in both distance and mass.** Within a factor of two on each, there are 2 matches for Earth, 1 for Venus, 75 for Jupiter, 6 for Saturn, and none for Mercury, Mars, Uranus or Neptune. Both Earth matches, [OGLE-2013-BLG-0341L B b](https://arxiv.org/abs/1407.1115) and [OGLE-2016-BLG-1195L b](https://arxiv.org/abs/1703.08548), were found by microlensing around stars about a tenth of the Sun's mass, so they are far colder than Earth.

| Method | Planets | Median orbit (AU) | Median measured mass (Earths) | Median distance (light years) |
|---|---|---|---|---|
| Transit | 4,793 | 0.075 | 64 | 1,494 |
| Radial velocity | 1,173 | 0.95 | 355 | 147 |
| Microlensing | 296 | 2.36 | 195 | 20,450 |
| Direct imaging | 95 | 170 | 3,893 | 270 |

| Length of year (days) | Transit planets found | Planets each one stands for |
|---|---|---|
| Under 3 | 795 | 7.9 |
| 3 to 10 | 1,944 | 14.2 |
| 10 to 30 | 1,295 | 29.5 |
| 30 to 100 | 565 | 59.1 |
| 100 to 300 | 163 | 126.5 |
| 300 to 1,000 | 25 | 236.7 |

---

## Features

### The Sky

- **Every planet with a known orbit, 6,411 in all,** placed by distance from its star on a log scale and tinted by the star's temperature. Planets with no recorded star temperature are grey.
- **Discovery replay** from 1992 to 2026, with a running count.
- **Monthly refresh:** a scheduled job downloads the latest archive and republishes the page, so its counts keep moving after the findings above.
- **Hover or tap any planet** for its name, method, discovery year, orbit and measured mass.

### The Findings, Step by Step

- Scrolling picks out each of the four main methods in turn and zooms to the distances where it works.
- The orbits then unroll into a chart of distance against mass, dropping every planet whose mass was only estimated.
- The last step zooms in on the factor-of-two box around Earth and labels the two planets inside it.

### Catch Earth from Another Star

- Drag a planet's path or use the slider to tilt its orbit, and watch the star's light curve respond. Star and planet are drawn to scale with each other, and the curve includes limb darkening.
- Compare a typical hot Jupiter, Mercury, Earth and Jupiter.
- **Ask 1,000 random stars** whether they would see the planet cross, and compare the count with the long-run average.

### Accessibility

- With reduced motion turned on, orbits stand still, the replay is skipped and steps change instantly.
- The text is real HTML, the canvases carry written descriptions, and the layout works at phone width.

---

## Data Source

| Source | What it provides | Use here |
|---|---|---|
| [NASA Exoplanet Archive, Planetary Systems Composite Parameters](https://exoplanetarchive.ipac.caltech.edu/docs/pscp_about.html) | One row per confirmed planet | Method, year, period, orbit, mass, radius, star mass, radius and temperature, distance |
| [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Orbits and masses of our own planets | The Solar System comparison |

### How the Data Is Cleaned

| Step | Rule | Effect |
|---|---|---|
| Disputed planets | Dropped when the archive flags them as controversial | 58 removed, 6,419 kept |
| Estimated masses | Dropped when the archive derived the mass from the radius | 3,032 treated as unknown |
| Missing orbit sizes | Filled from the period and star mass with Kepler's third law | 486 filled, 8 still unknown |
| Planets on the mass chart | Need both an orbit and a measured mass | 3,354 plotted |

The latest snapshot is committed in `data/raw/`. The exact one behind these findings is kept under the tag [`findings-2026-12-16`](https://github.com/HalcyonVector/Exoplanet-Detection-Bias/tree/findings-2026-12-16), so the numbers can be reproduced.

### Monthly Refresh

On the 5th of each month a workflow fetches the archive, reruns the analysis and publishes the new results. Before anything goes live, `check_claims.py` tests the sentences written on the page against the new data, such as transits being about three in four of all planets, or only two planets being close to Earth. If one no longer holds, or the download looks cut short, the job fails and the page stays as it was.

---

## Tech Stack

| Layer | Technology | Details |
|---|---|---|
| **Analysis** | Python 3.12 | Standard library only: download, cleaning, statistics and the transit correction |
| **Page** | React 19, TypeScript, Vite | Reads one JSON file of results |
| **Components** | Astryx | Custom dark theme in `web/src/themes/night` |
| **Graphics** | Canvas 2D and SVG | Hand-written, with no chart library |
| **Testing** | unittest, oxlint, TypeScript | Analysis rules, linting and type checks |
| **Hosting** | GitHub Actions and GitHub Pages | Tests, builds and publishes every push to `main` |

---

## Prerequisites

- **Python 3.12+**
- **Node.js 22.12+**

No API keys or database required.

---

## Quick Start

View the results:

```bash
git clone https://github.com/HalcyonVector/Exoplanet-Detection-Bias.git
cd Exoplanet-Detection-Bias/web
npm ci
npm run dev
```

Reproduce the findings above, from the project folder:

```bash
git checkout findings-2026-12-16
python analysis/bias.py
```

Or analyse the latest archive, which replaces the snapshot (return to `main` first):

```bash
git checkout main
python analysis/fetch.py
python analysis/bias.py
python analysis/check_claims.py
```

---

## Project Structure

```
.github/workflows/       Publishes the page, and refreshes the data monthly
analysis/
  fetch.py               Downloads the archive table
  bias.py                Cleans the data, computes every figure, writes results.json
  check_claims.py        Blocks a refresh that would make the page's text wrong
data/raw/
  pscomppars.csv         Latest archive snapshot
  meta.json              Date it was retrieved
docs/screenshots/        Images used in this README
tests/
  test_bias.py           Tests for the cleaning rules and the geometry
web/
  prerender.js           Writes the rendered text into the built page
  public/results.json    Output of the analysis, read by the page
  src/
    Page.tsx             The whole page, shared by the build and the browser
    prerender.tsx        Renders the page to HTML during the build
    Story.tsx            Scroll story and its steps
    sky.ts               Canvas drawing of the planets, orbits and mass chart
    Transit.tsx          Tilt experiment and light curve
    Footer.tsx           Sources and references
    data.ts              Types, number formats and the star colour scale
    themes/night/        Theme source and its built files
```

---

## Architecture

```
NASA Exoplanet Archive (TAP)
        |  fetch.py
        v
data/raw/pscomppars.csv
        |  bias.py: clean, fill orbits, compare methods, correct for tilt
        v
web/public/results.json
        |
        v
React page: sky, findings, transit experiment
```

### Method

- **Orbit size:** the published value, or `a = (M * P^2)^(1/3)` with the star's mass in Suns and the period in years.
- **Chance of a transit:** for a circular orbit tilted at random, `R_star / a`. See [Winn, Transits and Occultations](https://arxiv.org/abs/1001.2010).
- **Planets each find stands for:** the inverse of that chance, averaged over the transit planets in each range of year length. [Winn and Fabrycky 2015](https://arxiv.org/abs/1410.4199) explain how full surveys correct for what they miss.
- **Similar to a Solar System planet:** both orbit and measured mass within a factor of two.

The page is fully static and published to GitHub Pages by a workflow. The method, count and correction figures come from `results.json`; the transit experiment is calculated in the browser. The build writes the finished text into the page, so it can be read before any script runs, and the planet list for the star map loads after it.

---

## Testing

```bash
python -m unittest discover tests
cd web && npm run lint && npm run build
```

Ten tests check the rules the findings depend on: Kepler's third law gives 1 AU for an Earth-like year, published orbits take priority, Earth's transit chance is about 1 in 215 and never goes above 1, estimated masses are dropped, minimum masses are counted separately, a match needs both distance and mass, and the refresh checks catch a new planet close to Earth or a truncated download. Every push also reruns the analysis and fails if `results.json` no longer matches the snapshot.

---

## Honest Limitations

- **The findings above are dated.** The page refreshes monthly, but this README does not, so its figures describe 16 December 2026.
- **The correction covers alignment only.** It ignores signal strength, how long each star was watched and gaps in coverage. Small planets and long years are missed more often than these figures show, so they cannot be read as how common planets are.
- **The longest-year figure is thin.** Only 25 transit planets have a year between 300 and 1,000 days.
- **870 of the 3,354 plotted masses are minimums.** Radial velocity alone does not reveal an orbit's tilt, so the true mass can be higher.
- **The composite table mixes papers.** The archive fills each planet's row from several studies, so values in one row may not fully agree with each other.
- **Orbits are treated as circular** when working out the chance of a transit.
- **The factor of two is a choice.** A wider or narrower box would give different match counts.
- **The sky is a diagram, not a map.** Distances from the star are real, on a log scale, but angles are arbitrary, speeds are for show, and every planet is drawn around a single point.

---

## Suggested Future Features

- **Signal strength in the correction,** using transit depth and star brightness to estimate which small planets are missed.
- **Bias over time,** showing how each mission shifted the typical planet found.
- **Sensitivity check** on the factor-of-two box, with match counts across a range of sizes.

---

## Author

**Sagnik**

GitHub: [@HalcyonVector](https://github.com/HalcyonVector)

---

## License

MIT License. See [LICENSE](LICENSE).

This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program.
