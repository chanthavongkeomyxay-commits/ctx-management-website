"""Write updates/<product-id>.json from a published GitHub release.

Tag format: <product-id>-v<version>, e.g. my-money-reset-v2.8
The first .apk / .exe / .msi / .zip / .dmg asset becomes the download.
"""
import hashlib, json, os, re, sys, urllib.request

event = json.load(open(os.environ["GITHUB_EVENT_PATH"], encoding="utf-8"))
rel = event["release"]
m = re.match(r"^(?P<id>[a-z0-9][a-z0-9-]*)-v(?P<ver>\d[\w.\-]*)$", rel["tag_name"])
if not m:
    print(f"Tag {rel['tag_name']!r} is not <product-id>-v<version>; skipping")
    sys.exit(0)
pid, ver = m["id"], m["ver"]
assets = [a for a in rel.get("assets", []) if re.search(r"\.(apk|exe|msi|zip|dmg|aab)$", a["name"], re.I)]
if not assets:
    print("Release has no installer asset; skipping")
    sys.exit(0)
a = assets[0]

h, size = hashlib.sha256(), 0
with urllib.request.urlopen(a["browser_download_url"]) as r:
    while chunk := r.read(1 << 20):
        h.update(chunk); size += len(chunk)

path = f"updates/{pid}.json"
old = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}
entry = {
    "version": ver,
    "url": a["browser_download_url"],
    "size": f"{size / 1048576:.1f} MB",
    "sha256": h.hexdigest(),
    "date": rel.get("published_at") or rel.get("created_at"),
    "notes": (rel.get("body") or "").strip(),
}
history = [entry] + [x for x in old.get("history", []) if x.get("version") != ver]
os.makedirs("updates", exist_ok=True)
json.dump({"id": pid, **entry, "history": history[:30]}, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"Updated {path} -> v{ver}")
