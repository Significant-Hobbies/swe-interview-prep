"""Send one content-free aggregate from the trusted main Actions workflow."""
import json
import os
import re
import tomllib
from datetime import datetime, timedelta, timezone
from http.client import HTTPSConnection
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit
from uuid import UUID

DESTINATION = "https://health.sassmaker.com/v1/fleet/daily-actions"
IST = timezone(timedelta(hours=5, minutes=30))
CAP = 5000
# Bound the source before filtering. The user lookup is by primary key.
# Deleting an account can remove its history. Count retained sessions, not people.
SQL = f"""
WITH recent AS MATERIALIZED (
  SELECT user_id, status, ended_at FROM learning_sessions
  ORDER BY rowid DESC LIMIT {CAP + 1}
), completed AS (
  SELECT julianday(r.ended_at) AS ended
  FROM recent r CROSS JOIN users u ON u.id = r.user_id
  WHERE r.status = 'completed'
    AND lower(r.user_id) NOT GLOB 'demo-*'
    AND lower(r.user_id) NOT GLOB 'qa-*'
    AND lower(r.user_id) NOT GLOB 'test-*'
    AND lower(u.email) NOT GLOB '*@*.test'
    AND lower(u.email) NOT GLOB '*@*.invalid'
    AND lower(u.email) NOT GLOB '*@example.com'
    AND lower(u.email) NOT GLOB '*@example.org'
    AND lower(u.email) NOT GLOB '*@example.net'
)
SELECT CASE WHEN (SELECT count(*) FROM recent) <= {CAP}
    AND count(*) = count(ended)
  THEN count(CASE WHEN ended >= julianday(?1) AND ended < julianday(?2) THEN 1 END)
END AS total FROM completed
"""


def exchange(url, token, body=None):
    # No redirects, retries, HTTP debug output or response logging.
    target = urlsplit(url)
    connection = HTTPSConnection(target.hostname, timeout=20)
    try:
        connection.request(
            "GET" if body is None else "POST",
            target.path + ("?" + target.query if target.query else ""),
            None if body is None else json.dumps(body),
            {"Authorization": "Bearer " + token, "Content-Type": "application/json"},
        )
        response = connection.getresponse()
        if not 200 <= response.status < 300:
            raise ValueError()
        if url != DESTINATION:
            return json.loads(response.read(65536))
    finally:
        connection.close()


def identity_url(raw):
    target = urlsplit(raw)
    if target.scheme != "https" or not re.fullmatch(
        r"[a-z0-9.-]+\.actions\.githubusercontent\.com", target.netloc
    ):
        raise ValueError()
    params = parse_qsl(target.query, keep_blank_values=True)
    if any(key == "audience" for key, _ in params):
        raise ValueError()
    return target._replace(query=urlencode(params + [("audience", DESTINATION)])).geturl()


def report(now, env, bindings, send=exchange):
    account = env["CLOUDFLARE_ACCOUNT_ID"]
    if not re.fullmatch("[a-fA-F0-9]{32}", account):
        raise ValueError()
    database, = [UUID(row["database_id"]) for row in bindings if row["binding"] == "DB"]
    end = now.astimezone(IST).replace(hour=0, minute=0, second=0, microsecond=0)
    start = end - timedelta(days=1)
    response = send(
        f"https://api.cloudflare.com/client/v4/accounts/{account}/d1/database/{database}/query",
        env["CLOUDFLARE_API_TOKEN"],
        {"sql": SQL, "params": [start.isoformat(), end.isoformat()]},
    )
    result, = response["result"]
    row, = result["results"]
    count = row["total"]
    if response["success"] is not True or result["success"] is not True:
        raise ValueError()
    if type(count) is not int or not 0 <= count <= CAP:
        raise ValueError()
    identity = send(identity_url(env["ACTIONS_ID_TOKEN_REQUEST_URL"]),
                    env["ACTIONS_ID_TOKEN_REQUEST_TOKEN"])
    send(DESTINATION, identity["value"], {"date": start.date().isoformat(), "count": count})


if __name__ == "__main__":
    try:
        with Path("wrangler.toml").open("rb") as config:
            report(datetime.now(IST), os.environ, tomllib.load(config)["d1_databases"])
    except Exception:
        raise SystemExit("Daily completion reporting unavailable.") from None
