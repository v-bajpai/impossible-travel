# GeoGuard

An impossible travel detector. It flags logins that are too far apart to be the same person, like New York and then Tokyo thirty minutes later.

![The project page, showing a flagged login from New York to Tokyo](docs/cover.jpg)

**[Open the live page](https://v-bajpai.github.io/impossible-travel/)** to:

- watch a week of logins play out on a 3D globe
- race a login against a plane between any two of 14 cities
- check your own log, which is read in your browser and never uploaded

## Run it

It only needs Python 3.11 or newer.

```bash
python3 detect.py data/logins.csv --trusted-ip 198.51.100.10
```

```text
amara: New York to Tokyo
  10,852 km in 33 min (19,730 km/h)
```

Your own log needs these columns: `time` (ISO 8601), `user`, `ip`, `city`, `lat`, `lon`. The tool doesn't look up IP addresses, so the log has to include locations already.

| Option | What it does | Default |
| --- | --- | --- |
| `--max-speed` | Fastest believable trip, in km/h | 1000 |
| `--min-distance` | Ignore moves shorter than this, in km | 100 |
| `--trusted-ip` | Leave out an address such as a company VPN. Repeat it for more. | none |
| `--json` | Also save the results to a file | off |

## How it works

1. Group the logins by user and sort them by time.
2. Use the haversine formula to get the distance between each login and the one before it.
3. Divide by the time between them. If the speed is above the limit, raise an alert.

`detector.py` has the logic and `detect.py` is the command line. The page has its own copy of the rules in `docs/detector.js`, and a test checks that both find the same alerts. That test is skipped if Node.js isn't installed.

The globe in `docs/globe.js` is drawn on a canvas without any libraries. Its land outlines come from [Natural Earth](https://www.naturalearthdata.com/), which is public domain.

## The sample log

`make_sample.py` writes a made-up week of logins with three planted attacks. It also includes three things that should not be flagged: a real flight to London, a trip to a nearby city, and a login through a VPN.

```bash
python3 -m unittest discover -s tests
```

## What it can't tell you

An alert is a reason to look, not proof. Personal VPNs, mobile networks, and wrong IP locations can all cause false alarms. It also misses an attacker who is close to the real user, or who waits long enough between logins.
