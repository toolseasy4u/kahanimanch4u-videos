"""Print the next explainer in explainers/queue.json that is ready (project.json + scene.js) and not uploaded yet."""
import json
from pathlib import Path

H = Path(__file__).resolve().parent
queue = json.loads((H / "queue.json").read_text(encoding="utf-8"))
done = json.loads((H / "uploaded.json").read_text(encoding="utf-8")) if (H / "uploaded.json").exists() else {}
for p in queue:
    if p not in done and (H / p / "project.json").exists() and (H / p / "scene.js").exists():
        print(p)
        break
