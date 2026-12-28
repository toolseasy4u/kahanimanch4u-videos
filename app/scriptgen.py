"""Episode scripts. Primary source: scripts/<story id>.json written ahead of time by Claude.
Fallback: generate with a free Cloudflare Workers AI text model."""
import json
import re

import requests

from common import SCRIPTS, QuotaExceeded, is_cf_quota_error, retry

SCHEMA_HELP = """JSON shape:
{"title": "...", "scenes": [{"narration": "...", "image_prompt": "...", "characters": ["golu"]}],
 "yt_title": "...", "yt_description": "...", "yt_tags": ["..."], "thumbnail_prompt": "..."}"""

SYSTEM = ("You write warm, simple, joyful stories for children aged 3-8 in natural spoken Hindi (Devanagari). "
          "Child-safe, no violence, no brands, no existing characters. Return ONLY valid JSON.")


def build_prompt(story, cast, cfg):
    lines = [f"- {cid}: {cast['characters'][cid]['name']} ({cast['characters'][cid]['hindi']}), "
             f"{cast['characters'][cid]['voice_note']}" for cid in story["characters"]]
    guest = f"\nGuest character (id 'guest'): {story['guest']}" if story.get("guest") else ""
    dharmik = story.get("category") == "D"
    ending = ("the last scene is a warm narrator telling the moral and saying goodbye; this is a respectful "
              "devotional (dharmik) story — tell it with love and devotion, gentle and never scary"
              if dharmik else "the last scene is Nani Pari telling the moral and saying goodbye"
              if story.get("series") == "pari" else "the last scene is Dadu Budhiram telling the moral and asking the "
              "children a question" if story.get("series") == "dadu" else "the last scene is a warm narrator telling the moral" if story.get("series") in ("tenali", "panch") else "the last scene is Dadi Kachhua telling the moral and saying goodbye")
    return (f"Write the episode \"{story['title']}\" for the kids channel \"{cfg['channel_name']}\".\n"
            f"World: {story.get('world') or cast['world']}\nCast:\n" + "\n".join(lines) + guest +
            f"\nOutline: {story['plot']}\nMoral: {story['moral']}\n\n"
            f"{cfg['scenes_min']}-{cfg['scenes_max']} scenes, 480-650 Hindi words in total, 30-60 words of narration per "
            "scene with lively dialogue. Scene 1 greets the children (\"नमस्ते बच्चों!\"); " + ending + ". image_prompt is English, one illustration, no text in image. "
            "characters lists the cast ids visible in that scene. yt_title in Hindi, max 90 chars, ending with "
            "\"| हिंदी कहानी\". yt_description: 3 short Hindi paragraphs (story, moral, channel) + 6-10 hashtags. "
            "yt_tags: 12-18 Hindi/English tags.\n" + SCHEMA_HELP)


def _parse_json(text):
    if isinstance(text, dict):
        return text
    try:
        return json.loads(text)
    except Exception:
        m = re.search(r"\{.*\}", text, re.S)
        if not m:
            raise ValueError("No JSON in model output")
        return json.loads(m.group(0))


def validate(script, story):
    allowed = set(story["characters"]) | ({"guest"} if story.get("guest") else set())
    scenes = script.get("scenes") or []
    if len(scenes) < 6:
        raise ValueError(f"Too few scenes: {len(scenes)}")
    words = 0
    for s in scenes:
        if not s.get("narration") or not s.get("image_prompt"):
            raise ValueError("Scene missing narration/image_prompt")
        s["characters"] = [c for c in s.get("characters", []) if c in allowed]
        words += len(s["narration"].split())
    if words < 250:
        raise ValueError(f"Script too short ({words} words)")
    for k in ("yt_title", "yt_description"):
        if not script.get(k):
            raise ValueError(f"Missing {k}")
    script["yt_title"] = script["yt_title"][:100]
    script["yt_tags"] = [t[:60] for t in script.get("yt_tags", [])][:20]
    script["word_count"] = words
    return script


def get_script(story, cfg, cast, log):
    ready = SCRIPTS / f"{story['id']}.json"
    if ready.exists():
        log.info("  ✍ Claude की लिखी script मिली")
        return validate(json.loads(ready.read_text(encoding="utf-8")), story)
    if cfg["mock_mode"]:
        return mock_script(story)
    log.info("  ✍ तैयार script नहीं मिली, Cloudflare AI से लिखवा रहे हैं (fallback)")
    url = (f"https://api.cloudflare.com/client/v4/accounts/{cfg['cf_account_id']}/ai/run/{cfg['text_model']}")

    def call():
        r = requests.post(url, headers={"Authorization": f"Bearer {cfg['cf_api_token']}"}, timeout=180, json={
            "messages": [{"role": "system", "content": SYSTEM},
                         {"role": "user", "content": build_prompt(story, cast, cfg)}],
            "max_tokens": 6000, "temperature": 0.8})
        if r.status_code != 200:
            if is_cf_quota_error(r.text):
                raise QuotaExceeded(r.text[:200])
            raise RuntimeError(f"text {r.status_code}: {r.text[:300]}")
        return validate(_parse_json(r.json()["result"]["response"]), story)

    return retry(call, log=log, what="script")


def mock_script(story):
    base = ["नमस्ते बच्चों! आज हम हरियाली वन चलते हैं।", story["plot"], "फिर क्या हुआ? चलो देखते हैं।",
            "सब दोस्त मिलकर सोचने लगे।", "और फिर एक अच्छा विचार आया!", f"दादी ने कहा, \"{story['moral']}\""]
    scenes = [{"narration": base[i % 6] + " हम सब दोस्त खुश थे। " * 5, "image_prompt": story["plot"],
               "characters": story["characters"][:2]} for i in range(10)]
    return validate({"title": story["title"], "scenes": scenes, "yt_title": story["title"] + " | हिंदी कहानी",
                     "yt_description": story["plot"], "yt_tags": ["hindi kahani"],
                     "thumbnail_prompt": story["plot"]}, story)
