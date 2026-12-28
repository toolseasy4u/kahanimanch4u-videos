"""Compilation: 5 earlier stories joined — dharmik ones separately, all other kids stories together — into one long video (~25 min) with chapters.

Long videos bring watch hours (YouTube Partner Program needs 4,000). No new pictures are made: the saved
final videos come from the GitHub release (see store.py).
"""
import json
import time
from pathlib import Path

import store
from common import OUTPUT, ROOT, media_duration, run_ffmpeg

PER_VIDEO = 5
FONTS = ROOT / "assets" / "fonts"


GROUPS = {  # owner 21 Dec: dharmik compilations separate, all other stories (Hariyali Van + Pari Nagri) together
    "K": ("बच्चों की", "🌳🧚", lambda st: st.get("category") != "D",
          "#moralstories #जंगलकीकहानी #परीकीकहानी", None),
    "D": ("धार्मिक", "🙏", lambda st: st.get("category") == "D",
          "#धार्मिककहानी #bhaktikahani", "धार्मिक कहानियाँ | KahaniManch4U"),
}


def candidates(state, stories=None, group="K"):
    """Saved, public, not yet compiled uploads of one group, oldest first (made date, then id)."""
    by_id = {s["id"]: s for s in (stories or [])}
    test = GROUPS[group][2]
    out = []
    for sid, r in sorted(state.get("done", {}).items(), key=lambda kv: (kv[1].get("made", ""), kv[0])):
        st = by_id.get(sid) or {"category": r.get("category")}
        if r.get("video_id") and r.get("stored") and not r.get("compiled") and r.get("privacy") == "public" \
                and test(st):
            out.append(sid)
    return out


def ready_group(state, stories, order="DK"):
    """First group (in `order`) that has enough stories for a compilation, else None."""
    for g in order:
        if len(candidates(state, stories, g)) >= PER_VIDEO:
            return g
    return None


def _hms(t):
    t = int(t)
    return f"{t // 3600}:{t % 3600 // 60:02d}:{t % 60:02d}" if t >= 3600 else f"{t // 60:02d}:{t % 60:02d}"


def collage(thumbs, path, label):
    from PIL import Image, ImageDraw, ImageFont, features
    W, H = 1280, 720
    im = Image.new("RGB", (W, H), (30, 20, 60))
    cells = [(0, 0), (640, 0), (0, 360), (640, 360)]
    for (x, y), t in zip(cells, thumbs[:4]):
        im.paste(Image.open(t).convert("RGB").resize((640, 360)), (x, y))
    if features.check("raqm"):
        d = ImageDraw.Draw(im)
        f = ImageFont.truetype(str(FONTS / "Baloo2.ttf"), 96, layout_engine=ImageFont.Layout.RAQM)
        f.set_variation_by_axes([800])
        w = d.textlength(label, font=f)
        d.rounded_rectangle(((W - w) / 2 - 40, 290, (W + w) / 2 + 40, 430), radius=40, fill=(220, 40, 60))
        d.text(((W - w) / 2, 296), label, font=f, fill=(255, 255, 255), stroke_width=4, stroke_fill=(90, 10, 20))
    im.save(path, quality=92)


def make(cfg, state, stories, log, group=None):
    group = group or ready_group(state, stories) or "K"
    gname, emoji, _, tags, extra_pl = GROUPS[group]
    if len(candidates(state, stories, group)) < PER_VIDEO and not cfg["mock_mode"]:
        try:
            store.backfill(state, log)
        except Exception as e:
            log.info(f"  पुराने वीडियो नहीं मिले: {str(getattr(e, 'stderr', '') or e)[:200]}")
    ids = candidates(state, stories, group)[:PER_VIDEO]
    if len(ids) < PER_VIDEO:
        log.info(f"Compilation के लिए अभी {len(ids)} कहानियाँ हैं, {PER_VIDEO} चाहिए।")
        return None
    n = len(state.get("compilations", [])) + 1
    folder = OUTPUT / f"compilation{n:02d}"
    folder.mkdir(parents=True, exist_ok=True)
    log.info(f"🎞  Compilation {n} ({gname}): {', '.join(ids)}")
    vids, thumbs = [], []
    for sid in ids:
        v, t = store.fetch(sid, folder)
        vids.append(v.resolve())
        thumbs.append(t)
    lst = folder / "list.txt"
    lines = []
    for i, (sid, v) in enumerate(zip(ids, vids)):  # one intro at the start and one outro at the end only
        r = state["done"][sid]
        lines.append(f"file '{v.as_posix()}'")
        if i > 0 and r.get("intro_s"):
            lines.append(f"inpoint {r['intro_s']}")
        if i < len(ids) - 1 and r.get("outro_s"):
            lines.append(f"outpoint {media_duration(v) - r['outro_s']:.3f}")
    lst.write_text("\n".join(lines) + "\n", encoding="utf-8")
    out = folder / "compilation.mp4"
    run_ffmpeg(["-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart", out])
    by_id = {s["id"]: s for s in stories}
    titles = [state["done"][sid]["title"].split("|")[0].strip() for sid in ids]
    chapters, t = [], 0.0
    for i, (sid, v, ttl) in enumerate(zip(ids, vids, titles)):
        r = state["done"][sid]
        chapters.append(f"{_hms(t)} {ttl}")
        t += media_duration(v) - (r.get("intro_s", 0) if i > 0 else 0) - \
            (r.get("outro_s", 0) if i < len(ids) - 1 else 0)
    minutes = int(round(t / 60))
    thumb = folder / "thumbnail.jpg"
    collage(thumbs, thumb, f"{PER_VIDEO} कहानियाँ • {minutes} मिनट")
    short_titles = ", ".join(x.split()[0] if len(x) > 18 else x for x in titles[:2])
    tail = "धार्मिक कहानी" if group == "D" else "हिंदी कहानी"
    yt_title = f"{gname} {PER_VIDEO} कहानियाँ {emoji} {short_titles} और भी | {minutes} मिनट | {tail}"[:100]
    morals = [by_id[sid]["moral"] for sid in ids if sid in by_id]
    desc = (f"एक साथ देखिए {gname} {PER_VIDEO} प्यारी कहानियाँ — हर कहानी में एक नई सीख! {emoji}📖\n\n"
            + "\n".join(chapters) + "\n\n"
            + "इन कहानियों की सीख:\n" + "\n".join(f"• {m}" for m in morals) + "\n\n"
            + "KahaniManch4U पर रोज़ नई कहानी आती है। Subscribe करें ताकि कोई कहानी छूटे नहीं!\n\n"
            + f"#हिंदीकहानी #बच्चोंकीकहानी {tags} #hindikahani #kidsstory #KahaniManch4U")
    meta = {"yt_title": yt_title, "yt_description": desc, "title": yt_title,
            "yt_tags": ["हिंदी कहानी", "बच्चों की कहानी", "hindi kahani", "moral stories in hindi", "kids stories hindi",
                        "bedtime stories hindi", "cartoon kahani", "हिंदी कार्टून", "lambi kahani", "kahaniyan",
                        "जंगल की कहानी", "KahaniManch4U"]}
    log.info(f"  {minutes} मिनट का वीडियो तैयार, chapters: {len(chapters)}")
    rec = {"ids": ids, "made": time.strftime("%Y-%m-%d"), "minutes": minutes, "group": group}
    if not cfg["mock_mode"]:
        from youtube import upload
        vid, privacy, _ = upload(out, thumb, None, meta, cfg, state, log,
                                 [f"कहानियों का गुलदस्ता (लंबी वीडियो) | {cfg['channel_name']}"] + ([extra_pl] if extra_pl else []))
        state.pop("_last_thumb_ok", None)
        rec.update({"video_id": vid, "privacy": privacy})
    state.setdefault("compilations", []).append(rec)
    for sid in ids:
        state["done"][sid]["compiled"] = True
    (folder / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    return out
