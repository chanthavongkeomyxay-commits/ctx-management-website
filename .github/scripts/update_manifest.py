"""Write updates/<product-id>.json from a published GitHub release.

Tag: <product-id>-v<version>  (e.g. my-money-reset-v2.8).
If the tag has no version (e.g. "inventory-v"), the version is taken from the
release title or the file name (e.g. MANGKHANG-4.8.2-win-x64.zip -> 4.8.2).
Every installer file is listed; the main download prefers x64 / .apk / .exe.
"""
import hashlib, io, json, os, re, sys, tempfile, urllib.request, zipfile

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
if not assets:
    print("No installer file found; skipping"); sys.exit(0)

def rank(a):
    n = a["name"].lower()
    return (0 if re.search(r"x64|amd64|\.apk$|setup.*\.exe$", n) else 1 if "arm" not in n else 2, n)
assets.sort(key=rank)

ICON_DIR = "updates/icons"
icon_path = None

def save_icon(data):
    """Save PNG/ICO bytes as updates/icons/<pid>.png (largest frame)."""
    global icon_path
    from PIL import Image
    im = Image.open(io.BytesIO(data))
    if im.format == "ICO":
        im.size = max(im.info.get("sizes", [im.size])); im.load()
    os.makedirs(ICON_DIR, exist_ok=True)
    out = f"{ICON_DIR}/{pid}.png"
    im.convert("RGBA").save(out)
    icon_path = out

def icon_from_apk(z):
    names = [n for n in z.namelist() if re.match(r"res/mipmap[^/]*/ic_launcher(_round)?\.png$", n)]
    if not names:
        names = [n for n in z.namelist() if re.match(r"res/(mipmap|drawable)[^/]*/.*(launcher|icon)[^/]*\.png$", n) and "foreground" not in n and "background" not in n]
    if names:
        best = max(names, key=lambda n: z.getinfo(n).file_size)
        save_icon(z.read(best))

def icon_from_exe(path):
    from icoextract import IconExtractor
    with tempfile.TemporaryDirectory() as d:
        ico = os.path.join(d, "icon.ico")
        IconExtractor(path).export_icon(ico)
        save_icon(open(ico, "rb").read())

def try_icon(path, name):
    if icon_path: return
    try:
        n = name.lower()
        if n.endswith((".apk", ".aab")):
            icon_from_apk(zipfile.ZipFile(path))
        elif n.endswith(".exe"):
            icon_from_exe(path)
        elif n.endswith(".zip"):
            z = zipfile.ZipFile(path)
            exes = [i for i in z.infolist() if i.filename.lower().endswith(".exe") and "uninstall" not in i.filename.lower()]
            if exes:
                exe = max(exes, key=lambda i: i.file_size)
                with tempfile.NamedTemporaryFile(suffix=".exe", delete=False) as t:
                    t.write(z.read(exe)); tp = t.name
                icon_from_exe(tp); os.unlink(tp)
    except Exception as e:
        print(f"Icon not extracted from {name}: {e}")

files = []
for a in assets:
    h, size = hashlib.sha256(), 0
    with tempfile.NamedTemporaryFile(delete=False) as tmp, urllib.request.urlopen(a["browser_download_url"]) as r:
        while chunk := r.read(1 << 20):
            h.update(chunk); size += len(chunk); tmp.write(chunk)
    try_icon(tmp.name, a["name"])
    if not ver and a["name"].lower().endswith(".apk"):
        try:
            from pyaxmlparser import APK
            ver = APK(tmp.name).version_name
        except Exception as e:
            print(f"Could not read APK version: {e}")
    os.unlink(tmp.name)
    files.append({"name": a["name"], "url": a["browser_download_url"], "size": f"{size / 1048576:.1f} MB", "sha256": h.hexdigest()})

if not ver:
    ver = (rel.get("published_at") or rel.get("created_at") or "")[:10].replace("-", ".") or "1.0"
    print(f"No version in tag/title/file; using date {ver}")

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
extra = {"icon": icon_path} if icon_path else ({"icon": old["icon"]} if old.get("icon") else {})
json.dump({"id": pid, "releaseName": rel.get("name") or "", **entry, **extra, "history": history[:30]},
          open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"Updated {path} -> v{ver} ({len(files)} file(s))")
