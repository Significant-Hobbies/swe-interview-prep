"""Synthetic fixtures only. Never load the production binding or credentials."""
import runpy
import sqlite3
import unittest
from datetime import datetime
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

module = runpy.run_path(str(Path(__file__).with_name("daily_actions.py")))
report = module["report"]
endpoint = "https://health.sassmaker.com/v1/fleet/daily-actions"
clock = datetime.fromisoformat("2026-12-27T18:30:00Z")


class DailyActionsTest(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.executescript("""
          CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL);
          CREATE TABLE learning_sessions (user_id TEXT, status TEXT, ended_at TEXT);
          INSERT INTO users VALUES ('learner','a@study.example.edu'),
            ('QA-account','qa@study.example.edu'), ('fixture','agent@EXAMPLE.ORG'),
            ('reserved','bot@private.test');
        """)
        self.env = {
            "CLOUDFLARE_ACCOUNT_ID": "a" * 32,
            "CLOUDFLARE_API_TOKEN": "query-only",
            "ACTIONS_ID_TOKEN_REQUEST_URL": "https://pipelines.actions.githubusercontent.com/token?v=2",
            "ACTIONS_ID_TOKEN_REQUEST_TOKEN": "id-only",
        }
        self.bindings = [{"binding": "DB", "database_id": "b" * 32}]
        self.calls = []

    def send(self, url, token, body=None):
        self.calls.append((url, token, body))
        if len(self.calls) == 1:
            self.assertEqual(urlsplit(url).hostname, "api.cloudflare.com")
            self.assertEqual(token, "query-only")
            rows = self.db.execute(body["sql"], body["params"]).fetchall()
            self.assertEqual(len(rows), 1)
            return {"success": True, "result": [
                {"success": True, "results": [{"total": rows[0][0]}]}
            ]}
        if len(self.calls) == 2:
            self.assertEqual(token, "id-only")
            self.assertEqual(parse_qs(urlsplit(url).query), {"v": ["2"], "audience": [endpoint]})
            self.assertIsNone(body)
            return {"value": "receiver-only"}
        self.assertEqual(url, endpoint)
        self.assertEqual(token, "receiver-only")

    def run_report(self):
        report(clock, self.env, self.bindings, self.send)

    def test_day_boundaries_and_actor_filter(self):
        self.db.executescript("""
          INSERT INTO learning_sessions VALUES
          ('learner','completed','2026-12-26T18:29:59.999Z'),
          ('learner','completed','2026-12-26T18:30:00.000Z'),
          ('learner','completed','2026-12-27T18:29:59.999Z'),
          ('learner','completed','2026-12-27T18:30:00.000Z'),
          ('learner','active',NULL),
          ('QA-account','completed','2026-12-27T03:00:00Z'),
          ('fixture','completed','2026-12-27T03:00:00Z'),
          ('reserved','completed','2026-12-27T03:00:00Z'),
          ('unknown','completed','2026-12-27T03:00:00Z');
        """)
        self.run_report()
        self.assertEqual(len(self.calls), 3)
        self.assertEqual(self.calls[-1][2], {"date": "2026-12-27", "count": 2})

    def test_overflow_never_reports_partial_or_zero(self):
        self.db.executemany("INSERT INTO learning_sessions VALUES ('learner','active',?)",
                            [(None,)] * 5000)
        self.run_report()
        self.assertEqual(self.calls[-1][2]["count"], 0)
        self.calls.clear()
        self.db.execute("INSERT INTO learning_sessions VALUES ('learner','active',NULL)")
        with self.assertRaises(ValueError):
            self.run_report()
        self.assertEqual(len(self.calls), 1)

    def test_undated_is_unknown(self):
        self.db.execute("INSERT INTO learning_sessions VALUES ('learner','completed',NULL)")
        with self.assertRaises(ValueError):
            self.run_report()
        self.assertEqual(len(self.calls), 1)

    def test_wrong_identity_host_is_rejected(self):
        self.env["ACTIONS_ID_TOKEN_REQUEST_URL"] = "https://actions.githubusercontent.com.invalid"
        with self.assertRaises(ValueError):
            self.run_report()
        self.assertEqual(len(self.calls), 1)


if __name__ == "__main__":
    unittest.main()
