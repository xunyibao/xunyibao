# -*- coding: utf-8 -*-
"""逐文件核验 12-19~12-21 交付集远端 blob SHA 与本地 manifest 全等。"""
import os, json, subprocess, urllib.request, urllib.error

WS = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25"
BASE = "https://api.github.com/repos/xunyibao/xunyibao"
manifest = json.load(open(os.path.join(WS, "gh_staging_manifest_1221.json"), encoding="utf-8"))
p = subprocess.run(["git", "credential", "fill"], input="protocol=https\nhost=github.com\n\n",
                   capture_output=True, text=True)
token = next(l.split("=", 1)[1] for l in p.stdout.splitlines() if l.startswith("password="))
hdr = {"Accept": "application/vnd.github+json", "User-Agent": "wb-gh-sync",
       "Authorization": "token " + token}

def get(path):
    req = urllib.request.Request(BASE + path, headers=hdr)
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.loads(r.read())

c = get("/commits/main")
head = c["sha"]
tree = get("/git/trees/" + c["commit"]["tree"]["sha"] + "?recursive=1")
remote = {e["path"]: e["sha"] for e in tree["tree"] if e["type"] == "blob"}
bad = [x["path"] for x in manifest if remote.get(x["path"]) != x["git_sha"]]
print("HEAD", head)
print("REMOTE_BLOBS", len(remote))
print("MANIFEST", len(manifest))
print("MATCH", len(manifest) - len(bad), "MISMATCH", len(bad))
for pth in bad[:20]:
    print("  BAD", pth, remote.get(pth), [x["git_sha"] for x in manifest if x["path"] == pth][:1])
for pth in ["runtime-web/index.html", "runtime-web/advisor.html", "relay-server/server.js",
            "relay-server/package.json", "model-server/server.js"]:
    print("KEY", pth, remote.get(pth))
print("VERIFY_OK" if not bad else "VERIFY_FAILED")
