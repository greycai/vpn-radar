"""Check public directory pages, not proxy nodes. No tokens or paid APIs."""
import concurrent.futures
import datetime as dt
import hashlib
import json
import pathlib
import urllib.parse
import urllib.request
from urllib.error import HTTPError, URLError

ROOT = pathlib.Path(__file__).resolve().parents[1]
CATALOG = ROOT / "dist/catalog.json"
OUTPUT = ROOT / "dist/source-status.json"
MAX_BYTES = 512 * 1024
TIMEOUT = 12

def check(source):
    url = source["url"]
    result = {"name": source["name"], "url": url}
    if urllib.parse.urlsplit(url).scheme != "https":
        return {**result, "status": "skipped"}
    try:
        request = urllib.request.Request(url, headers={"User-Agent": "VPNRadar/0.1 (public directory status check)"})
        with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
            content = response.read(MAX_BYTES)
            return {**result, "status": "reachable", "http": response.status,
                    "fingerprint": hashlib.sha256(content).hexdigest()}
    except HTTPError as exc:
        return {**result, "status": "http_error", "http": exc.code}
    except (URLError, TimeoutError, OSError, ValueError):
        return {**result, "status": "unavailable"}

def main():
    sources = json.loads(CATALOG.read_text())["directories"]
    prior = {}
    if OUTPUT.exists():
        prior = {r["url"]: r for r in json.loads(OUTPUT.read_text())["sources"]}
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        results = list(pool.map(check, sources))
    for item in results:
        old = prior.get(item["url"], {})
        fingerprint = item.get("fingerprint")
        item["content_changed"] = bool(fingerprint and old.get("fingerprint") and fingerprint != old["fingerprint"])
    snapshot = {"checkedAt": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), "sources": results,
                "scope": "Public directory website checks only; not provider reliability or node health."}
    temp = OUTPUT.with_suffix(".tmp")
    temp.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2)+"\n")
    temp.replace(OUTPUT)
    print(f"Checked {len(results)} directory URLs")

if __name__ == "__main__":
    main()
