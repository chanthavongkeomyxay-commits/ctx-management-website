"""Write updates/<product-id>.json from a published GitHub release.

Tag: <product-id>-v<version>  (e.g. my-money-reset-v2.8).
If the tag has no version (e.g. "inventory-v"), the version is taken from the
release title or the file name (e.g. MANGKHANG-4.8.2-win-x64.zip -> 4.8.2).
Every installer file is listed; the main download prefers x64 / .apk / .exe.
"""
import hashlib, json, os, re, sys, urllib.request

def api(path):
    req = urllib.request.Request(f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/{path}",
                                 headers={"Authorization": f"Bearer {os.environ['GH_TOKEN']}", "Accept": "application/vnd.github+json"})
    return json.load(urllib.request.urlopen(req))

tag = os.environ.get("TAG", "").strip()
rel = api(f"releases/tags/{tag}") if tag else json.load(open(os.environ["GITHUB_EVENT_PATH"]))["release"]
if rel.get("draft"):
    print("Draft release; skipping"); sys.exit(0)
tag = rel["tag_name"]

m = re.match(r"^(?P<id>[a-z0-9][a-z0-9-]*?)-v(?P<ver>\d[\w.\-]*)?$", tag, re.I)
if not m:
    print(f"Tag {tag!r} should look like <product-id>-v<version>; skipping"); sys.exit(0)
pid = m["id"].lower()
VER = re.compile(r"\d+(?:\.\d+)+")
ver = m["ver"]
assets = [a for a in rel.get("assets", []) if re.search(r"\.(apk|aab|exe|msi|zip|dmg|7z)$", a["name"], re.I)]
if not ver:
    for text in [rel.get("name") or ""] + [a["name"] for a in assets]:
        if (v := VER.search(text)):
            ver = v.group(0); break
if not ver or not assets:
    print("No version or no installer file found; skipping"); sys.exit(0)

def rank(a):
    n = a["name"].lower()
    return (0 if re.search(r"x64|amd64|\.apk$|setup.*\.exe$", n) else 1 if "arm" not in n else 2, n)
assets.sort(key=rank)

files = []
for a in assets:
    h, size = hashlib.sha256(), 0
    with urllib.request.urlopen(a["browser_download_url"]) as r:
        while chunk := r.read(1 << 20):
            h.update(chunk); size += len(chunk)
    files.append({"name": a["name"], "url": a["browser_download_url"], "size": f"{size / 1048576:.1f} MB", "sha256": h.hexdigest()})

path = f"updates/{pid}.json"
old = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}
entry = {
    "version": ver,
    "url": files[0]["url"],
    "size": files[0]["size"],
    "sha256": files[0]["sha256"],
    "files": files,
    "date": rel.get("published_at") or rel.get("created_at"),
    "notes": (rel.get("body") or "").strip(),
}
history = [entry] + [x for x in old.get("history", []) if x.get("version") != ver]
os.makedirs("updates", exist_ok=True)
json.dump({"id": pid, "releaseName": rel.get("name") or "", **entry, "history": history[:30]},
          open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"Updated {path} -> v{ver} ({len(files)} file(s))")
