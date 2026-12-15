import copy
import json
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "analysis"))
import bias
import check_claims


def row(**over):
    base = dict(pl_name="x", discoverymethod="Transit", pl_orbper="365.25", pl_orbsmax="", pl_bmasse="1",
                pl_bmasse_reflink="Someone 2020", pl_bmassprov="Mass", st_mass="1", st_rad="1", sy_dist="10",
                pl_controv_flag="0")
    return {**base, **over}


class Bias(unittest.TestCase):
    def test_earth_orbit_from_period(self):
        self.assertAlmostEqual(bias.orbit_au(row()), 1.0, places=6)

    def test_published_orbit_wins(self):
        self.assertEqual(bias.orbit_au(row(pl_orbsmax="2.5")), 2.5)

    def test_earth_transit_chance_is_about_one_in_215(self):
        self.assertEqual(round(1 / bias.transit_chance(1, 1)), 215)

    def test_chance_is_capped(self):
        self.assertEqual(bias.transit_chance(500, 1), 1.0)

    def test_estimated_masses_are_dropped(self):
        self.assertIsNone(bias.measured_mass(row(pl_bmassprov="M-R relationship")))
        self.assertIsNone(bias.measured_mass(row(pl_bmasse_reflink="refstr=CALCULATED_VALUE")))
        self.assertEqual(bias.measured_mass(row()), 1.0)

    def test_minimum_and_estimated_masses_are_counted(self):
        rows = [row(), row(pl_bmassprov="Msini", discoverymethod="Radial Velocity", disc_year="2001", pl_rade=""),
                row(pl_bmassprov="M-R relationship")]
        rows = [{"disc_year": "2020", "pl_rade": "1", **r} for r in rows]
        counts = bias.analyse(rows, rows)["counts"]
        self.assertEqual((counts["plotted"], counts["massMinimum"], counts["massEstimated"]), (2, 1, 1))

    def test_near_needs_both_axes(self):
        self.assertTrue(bias.near(1.9, 0.6, 1, 1))
        self.assertFalse(bias.near(1.0, 2.1, 1, 1))
        self.assertFalse(bias.near(2.1, 1.0, 1, 1))


class Claims(unittest.TestCase):
    def setUp(self):
        path = pathlib.Path(__file__).resolve().parent.parent / "web" / "public" / "results.json"
        self.results = json.loads(path.read_text())

    def test_published_results_support_the_page(self):
        self.assertEqual(check_claims.problems(self.results, self.results), [])

    def test_a_new_planet_close_to_earth_is_caught(self):
        changed = copy.deepcopy(self.results)
        changed["planets"].append(["New Earth b", 0, 2027, 1.0, 1.0, 1.0, 5700])
        self.assertIn("New Earth b", " ".join(check_claims.problems(changed)))

    def test_a_truncated_download_is_caught(self):
        changed = copy.deepcopy(self.results)
        changed["counts"]["kept"] = 3000
        self.assertTrue(check_claims.problems(changed, self.results))


if __name__ == "__main__":
    unittest.main()
