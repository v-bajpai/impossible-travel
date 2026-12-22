"""The page has its own copy of the rules, so check that both agree."""

import json
import shutil
import subprocess
import unittest
from pathlib import Path

from detector import detect, read_logins

ROOT = Path(__file__).parent.parent
TRUSTED = ["198.51.100.10"]
SCRIPT = """
const { readFileSync } = await import("node:fs");
const code = readFileSync("docs/detector.js").toString("base64");
const { parse, review } = await import("data:text/javascript;base64," + code);
const found = review(parse(readFileSync("data/logins.csv", "utf8")), %s).filter((s) => s.trip?.flagged);
console.log(JSON.stringify(found.map((s) => [s.login.user, s.trip.first.city, s.login.city, Math.round(s.trip.speed)])));
"""


class BrowserTest(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "needs Node.js")
    def test_page_finds_the_same_alerts(self):
        out = subprocess.run(
            ["node", "--input-type=module", "-e", SCRIPT % json.dumps(TRUSTED)],
            cwd=ROOT, capture_output=True, text=True, check=True, timeout=30,
        ).stdout
        python = [
            [a.user, a.first.city, a.second.city, round(a.speed_kmh)]
            for a in detect(read_logins(ROOT / "data/logins.csv"), TRUSTED)
        ]
        self.assertEqual(json.loads(out), python)
        self.assertEqual(len(python), 5)
