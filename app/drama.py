"""Sample "family drama" video for a separate (grown-up) channel — never uploaded to KahaniManch4U.

    python app/drama.py data/drama/sample1.json

Same machinery as the kids videos (Cloudflare pictures + edge-tts voices + ffmpeg), but photo-real
pictures, a grown-up cast and no KahaniManch4U branding. Output: output/<id>/final.mp4, thumbnail.jpg,
captions.srt (kept as the workflow's "video" artifact).
"""
import json
import sys
from pathlib import Path

import imagegen
import tts
import video
from common import OUTPUT, get_logger, load_config, media_duration

log = get_logger()


def main(path):
    spec = json.loads(Path(path).read_text(encoding="utf-8"))
    cfg = load_config()
    cfg["images_per_video"] = spec.get("images", 20)
    cfg["music_volume"] = min(cfg.get("music_volume", 0.5), 0.35)
    cast = {"art_style": spec["art_style"], "world": spec["world"], "characters": spec["cast"]}
    story = {"id": spec["id"], "title": spec["title"], "characters": spec["characters"], "world": spec["world"],
             "plot": spec["title"], "category": "DRAMA"}
    script = spec["script"]
    folder = OUTPUT / spec["id"]
    folder.mkdir(parents=True, exist_ok=True)
    log.info(f"🎭 {spec['id']}: {spec['title']}")
    refs = imagegen.ensure_character_refs(story, cfg, cast, folder, log)
    n = len(script["scenes"])
    auds = [folder / f"scene{i:02d}.mp3" for i in range(1, n + 1)]
    for scene, aud in zip(script["scenes"], auds):
        tts.narrate(scene["narration"], aud, cfg, log, cast=cast, ids=scene["characters"])
    shots = video.shots_per_scene([media_duration(a) for a in auds], cfg["images_per_video"])
    clips, durs = [], []
    for i, (scene, aud, k) in enumerate(zip(script["scenes"], auds, shots), 1):
        log.info(f"  🎨 scene {i}/{n} ({k} shots)")
        imgs = [folder / (f"scene{i:02d}.png" if j == 0 else f"scene{i:02d}_{j}.png") for j in range(k)]
        for j, img in enumerate(imgs):
            imagegen.scene_image(scene, img, story, cfg, cast, refs, log, shot=j)
        clip = folder / f"scene{i:02d}.mp4"
        durs.append(video.scene_clip(i - 1, imgs, aud, clip))
        clips.append(clip)
    final = folder / "final.mp4"
    from common import MUSIC
    calm = MUSIC / "sukoon.mp3"  # the happy kids track does not fit an emotional drama
    if calm.exists():
        video.pick_music = lambda _story: calm
    video.assemble(clips, final, cfg, log, story)
    video.write_srt(script["scenes"], durs, folder / "captions.srt")
    png, jpg = folder / "thumbnail.png", folder / "thumbnail.jpg"
    ids = spec["characters"][:3]
    if cfg["mock_mode"]:
        imagegen.mock(png, 1280, 720)
    else:
        imagegen.generate(cfg, f"{spec['art_style']}\nYouTube thumbnail, very dramatic, high contrast, empty space at the "
                               f"top for a title. Idea: {script['thumbnail_prompt']}\nKeep each character exactly like its "
                               f"reference image. Characters: {imagegen.describe(ids, cast, None)}.",
                          png, refs=[refs[c] for c in ids if c in refs], log=log)
    from PIL import Image
    im = Image.open(png).convert("RGB")
    imagegen._title(im, script["title"])
    im.save(jpg, quality=88)
    total = sum(durs)
    log.info(f"✅ Drama sample तैयार: {final} ({int(total // 60)}:{int(total % 60):02d} मिनट, {sum(shots)} तस्वीरें)")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "data/drama/sample1.json")
