"""Command line: python3 detect.py data/logins.csv --trusted-ip 198.51.100.10"""

import argparse
import json
import sys
from math import isinf

from detector import MAX_SPEED_KMH, MIN_DISTANCE_KM, detect, read_logins


def as_dict(alert):
    def place(login):
        return {"time": login.time.isoformat(), "city": login.city, "ip": login.ip}

    return {
        "user": alert.user,
        "from": place(alert.first),
        "to": place(alert.second),
        "distance_km": round(alert.distance_km),
        "minutes": round(alert.minutes),
        "speed_kmh": None if isinf(alert.speed_kmh) else round(alert.speed_kmh),
    }


def main(argv=None):
    p = argparse.ArgumentParser(description="Find impossible travel in a login log.")
    p.add_argument("log", help="CSV with time, user, ip, city, lat, lon")
    p.add_argument("--max-speed", type=float, default=MAX_SPEED_KMH, help="km/h")
    p.add_argument("--min-distance", type=float, default=MIN_DISTANCE_KM, help="km")
    p.add_argument("--trusted-ip", action="append", default=[], help="repeatable")
    p.add_argument("--json", metavar="FILE", help="also save the results as JSON")
    args = p.parse_args(argv)

    try:
        logins = read_logins(args.log)
    except (OSError, ValueError) as error:
        sys.exit(f"Could not read the log: {error}")

    alerts = detect(
        logins,
        args.trusted_ip,
        max_speed=args.max_speed,
        min_distance=args.min_distance,
    )
    users = len({l.user for l in logins})
    print(f"{len(logins)} logins, {users} users, {len(alerts)} alerts\n")
    for a in map(as_dict, alerts):
        speed = f"{a['speed_kmh']:,} km/h" if a["speed_kmh"] else "same moment"
        print(f"{a['user']}: {a['from']['city']} to {a['to']['city']}")
        print(f"  {a['distance_km']:,} km in {a['minutes']} min ({speed})")
        print(f"  {a['from']['time']} from {a['from']['ip']}")
        print(f"  {a['to']['time']} from {a['to']['ip']}\n")

    if args.json:
        result = {
            "logins": len(logins),
            "users": users,
            "max_speed_kmh": args.max_speed,
            "min_distance_km": args.min_distance,
            "alerts": [as_dict(a) for a in alerts],
        }
        with open(args.json, "w", encoding="utf-8") as f:
            json.dump(result, f, indent=2)
            f.write("\n")


if __name__ == "__main__":
    main()
