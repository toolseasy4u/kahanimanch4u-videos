"""Record an uploaded explainer in explainers/uploaded.json: python explainers/record.py <project> <outdir>"""
import json
import sys
import time
from pathlib import Path

H = Path(__file__).resolve().parent
proj, out = sys.argv[1], Path(sys.argv[2])
f = H / "uploaded.json"
done = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
url = (out / "uploaded.txt").read_text().strip()
done[proj] = {"video": url.rsplit("/", 1)[-1], "date": time.strftime("%Y-%m-%d"),
              "privacy": (out / "privacy.txt").read_text().strip() if (out / "privacy.txt").exists() else "private"}
f.write_text(json.dumps(done, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("recorded", proj, done[proj])
