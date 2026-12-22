"""Write a made-up week of logins with known answers.

It goes to data/ for the command line and docs/ for the web page.

Names are invented and the IPs come from ranges reserved for documentation.
"""

import csv
import random
from datetime import datetime, timedelta, timezone

CITIES = {
    "New York": (40.7128, -74.0060),
    "Newark": (40.7357, -74.1724),
    "Baltimore": (39.2904, -76.6122),
    "Washington": (38.9072, -77.0369),
    "Chicago": (41.8781, -87.6298),
    "London": (51.5074, -0.1278),
    "Lagos": (6.5244, 3.3792),
    "Sao Paulo": (-23.5505, -46.6333),
    "Tokyo": (35.6762, 139.6503),
}
HOME = {
    "amara": "New York",
    "ben": "Baltimore",
    "chloe": "Chicago",
    "diego": "Washington",
    "elena": "New York",
    "farid": "Baltimore",
}
VPN = "198.51.100.10"
START = datetime(2026, 11, 2, tzinfo=timezone.utc)


def main():
    rng = random.Random(7)
    rows = []

    def add(day, hour, minute, user, city, ip=None):
        time = START + timedelta(days=day, hours=hour, minutes=minute)
        ip = ip or f"203.0.113.{list(CITIES).index(city) * 20 + rng.randint(1, 19)}"
        rows.append([time.isoformat(), user, ip, city, *CITIES[city]])

    for day in range(5):
        for user, city in HOME.items():
            for hour in (13, 17, 21):
                if (user, day) != ("elena", 3):
                    add(day, hour, rng.randint(0, 20), user, city)

    # Impossible: these three should be flagged.
    add(1, 17, 50, "amara", "Tokyo")
    add(2, 13, 55, "chloe", "Lagos")
    add(4, 22, 40, "farid", "Sao Paulo")

    # Fine: a real flight, a nearby city, and the company VPN.
    add(3, 9, 0, "elena", "London")
    add(0, 17, 30, "amara", "Newark")
    add(2, 17, 40, "diego", "London", VPN)

    rows.sort()
    for path in ("data/logins.csv", "docs/logins.csv"):
        with open(path, "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f, lineterminator="\n")
            writer.writerow(["time", "user", "ip", "city", "lat", "lon"])
            writer.writerows(rows)


if __name__ == "__main__":
    main()
