"""Flag pairs of logins that are too far apart to be the same person travelling."""

import csv
from dataclasses import dataclass
from datetime import datetime, timezone
from itertools import groupby
from math import asin, cos, inf, radians, sin, sqrt

EARTH_RADIUS_KM = 6371.0
MAX_SPEED_KMH = 1000.0  # a little faster than an airliner's cruising speed
MIN_DISTANCE_KM = 100.0  # IP locations are often wrong by tens of kilometres


@dataclass(frozen=True)
class Login:
    time: datetime
    user: str
    ip: str
    city: str
    lat: float
    lon: float


@dataclass(frozen=True)
class Alert:
    user: str
    first: Login
    second: Login
    distance_km: float
    minutes: float
    speed_kmh: float  # inf when both logins happened at the same moment


def distance_km(lat1, lon1, lat2, lon2):
    """Great-circle distance between two points (haversine formula)."""
    lat1, lon1, lat2, lon2 = map(radians, (lat1, lon1, lat2, lon2))
    h = (
        sin((lat2 - lat1) / 2) ** 2
        + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2
    )
    return 2 * EARTH_RADIUS_KM * asin(sqrt(min(1.0, h)))


def compare(first, second, max_speed=MAX_SPEED_KMH, min_distance=MIN_DISTANCE_KM):
    """Return an Alert if nobody could make this trip in time, otherwise None."""
    km = distance_km(first.lat, first.lon, second.lat, second.lon)
    if km < min_distance:
        return None
    hours = (second.time - first.time).total_seconds() / 3600
    speed = km / hours if hours > 0 else inf
    if speed <= max_speed:
        return None
    return Alert(first.user, first, second, km, hours * 60, speed)


def detect(logins, trusted_ips=(), **limits):
    """Compare each login with the same user's previous one, oldest first.

    Logins from trusted_ips (such as a company VPN) are left out, because the
    address shows where the VPN is and not where the person is.
    """
    trusted = set(trusted_ips)
    usable = sorted(
        (l for l in logins if l.ip not in trusted), key=lambda l: (l.user, l.time)
    )
    alerts = []
    for _, group in groupby(usable, key=lambda l: l.user):
        history = list(group)
        for first, second in zip(history, history[1:]):
            alert = compare(first, second, **limits)
            if alert:
                alerts.append(alert)
    return sorted(alerts, key=lambda a: a.second.time)


def parse_time(text):
    """Read an ISO 8601 time. A time with no zone is treated as UTC."""
    time = datetime.fromisoformat(text)
    return time if time.tzinfo else time.replace(tzinfo=timezone.utc)


def read_logins(path):
    logins = []
    with open(path, newline="", encoding="utf-8") as f:
        for number, row in enumerate(csv.DictReader(f), start=2):
            try:
                lat, lon = float(row["lat"]), float(row["lon"])
                if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                    raise ValueError("coordinates out of range")
                logins.append(
                    Login(
                        parse_time(row["time"]),
                        row["user"].strip().lower(),
                        row["ip"].strip(),
                        row["city"].strip(),
                        lat,
                        lon,
                    )
                )
            except (KeyError, TypeError, ValueError, AttributeError) as error:
                raise ValueError(f"{path}, line {number}: {error}") from error
    return logins
