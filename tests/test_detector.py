import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from math import isinf
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from detector import Login, detect, distance_km, read_logins

NYC, TOKYO, LONDON = (40.7128, -74.0060), (35.6762, 139.6503), (51.5074, -0.1278)
NEWARK = (40.7357, -74.1724)
NOON = datetime(2026, 11, 2, 12, tzinfo=timezone.utc)


def login(place, minutes=0, user="amara", ip="203.0.113.1"):
    return Login(NOON + timedelta(minutes=minutes), user, ip, "x", *place)


class DistanceTests(unittest.TestCase):
    def test_known_distances(self):
        self.assertAlmostEqual(distance_km(*NYC, *LONDON), 5570, delta=10)
        self.assertAlmostEqual(distance_km(*NYC, *TOKYO), 10850, delta=15)

    def test_date_line_is_short(self):
        self.assertAlmostEqual(distance_km(0, 179.5, 0, -179.5), 111, delta=1)

    def test_opposite_sides_of_the_earth(self):
        self.assertAlmostEqual(distance_km(0, 0, 0, 180), 20015, delta=1)


class DetectTests(unittest.TestCase):
    def test_new_york_then_tokyo_in_thirty_minutes(self):
        [alert] = detect([login(NYC), login(TOKYO, 30)])
        self.assertEqual(alert.minutes, 30)
        self.assertGreater(alert.speed_kmh, 20000)

    def test_real_flight_is_fine(self):
        self.assertEqual(detect([login(NYC), login(LONDON, 8 * 60)]), [])

    def test_nearby_city_is_fine(self):
        self.assertEqual(detect([login(NYC), login(NEWARK, 0)]), [])

    def test_same_moment(self):
        [alert] = detect([login(NYC), login(TOKYO)])
        self.assertTrue(isinf(alert.speed_kmh))

    def test_order_of_the_log_does_not_matter(self):
        self.assertEqual(len(detect([login(TOKYO, 30), login(NYC)])), 1)

    def test_users_are_kept_apart(self):
        self.assertEqual(detect([login(NYC), login(TOKYO, 30, user="ben")]), [])

    def test_trusted_ip_is_left_out(self):
        logins = [login(NYC), login(TOKYO, 5, ip="198.51.100.10"), login(NYC, 10)]
        self.assertEqual(len(detect(logins)), 2)
        self.assertEqual(detect(logins, ["198.51.100.10"]), [])

    def test_limits_can_be_changed(self):
        trip = [login(NYC), login(LONDON, 8 * 60)]
        self.assertEqual(len(detect(trip, max_speed=500)), 1)


class FileTests(unittest.TestCase):
    def read(self, row):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder, "log.csv")
            path.write_text("time,user,ip,city,lat,lon\n" + row)
            return read_logins(path)

    def test_time_zones_are_compared_correctly(self):
        a = self.read("2026-11-02T12:00:00-05:00,A,1.1.1.1,x,0,0")[0]
        b = self.read("2026-11-02T17:00:00,a,1.1.1.1,x,0,0")[0]
        self.assertEqual(a.time, b.time)
        self.assertEqual(a.user, b.user)

    def test_bad_row_names_its_line(self):
        for row in ("not-a-time,a,1.1.1.1,x,0,0", "2026-11-02,a,1.1.1.1,x,95,0", "2026-11-02,a"):
            with self.assertRaisesRegex(ValueError, "line 2"):
                self.read(row)

    def test_sample_log_finds_the_planted_logins(self):
        alerts = detect(read_logins(ROOT / "data/logins.csv"), ["198.51.100.10"])
        found = {(a.user, a.second.city) for a in alerts}
        self.assertEqual(
            {("amara", "Tokyo"), ("chloe", "Lagos"), ("farid", "Sao Paulo")} - found, set()
        )
        self.assertEqual({a.user for a in alerts}, {"amara", "chloe", "farid"})


if __name__ == "__main__":
    unittest.main()
