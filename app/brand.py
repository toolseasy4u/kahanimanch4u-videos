"""Channel branding around every story: a 3-second logo intro, a question card for the children,
and a closing 'फिर मिलेंगे… Subscribe' card. All clips use the same encoding as the scene clips,
so they join without re-encoding."""
import re
import wave
from pathlib import Path

import numpy as np

from common import OUTPUT, ROOT, media_duration, run_ffmpeg

W, H, FPS = 1920, 1080, 25
BRAND = OUTPUT / "_brand"
ASSETS = ROOT / "assets"
GOODBYE = re.compile(r"\s*फिर मिलेंगे[^।!]*[।!]?\s*(बाय[-\s]?बाय!?)?\s*$")
DEFAULT_QUESTION = "बच्चों, बताओ, इस कहानी में आपको सबसे अच्छा कौन लगा, और क्यों? सोचकर मम्मी-पापा को ज़रूर बताना!"
OUTRO_LINE = "फिर मिलेंगे अगली कहानी में। KahaniManch4U को subscribe करना मत भूलना। बाय-बाय!"
ENC = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", str(FPS),
       "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-ac", "2"]


def split_goodbye(narration):
    """Last scene: keep the moral, move the goodbye to the closing card."""
    return GOODBYE.sub("", narration).strip() or narration


def _chime(path, secs=3.0):
    sr = 44100
    t = np.arange(int(secs * sr)) / sr
    y = np.zeros_like(t)
    for k, f in enumerate([523.25, 659.25, 783.99, 1046.5]):  # C E G C, a soft rising bell
        start = 0.15 + k * 0.28
        tt = np.clip(t - start, 0, None)
        env = (t >= start) * np.exp(-tt / 0.9)
        y += env * (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2.76 * f * tt) * np.exp(-tt / 0.3))
    y = y / np.max(np.abs(y)) * 0.35
    y *= np.clip((secs - t) / 0.6, 0, 1)
    st = (np.stack([y, y], 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(st.tobytes())


def _font(name, size, weight=None):
    from PIL import ImageFont
    f = ImageFont.truetype(str(ASSETS / "fonts" / name), size, layout_engine=ImageFont.Layout.RAQM)
    if weight:
        f.set_variation_by_axes([weight])
    return f


def _hindi_ok():
    try:
        from PIL import features
        return bool(features.check("raqm"))
    except Exception:
        return False


def _cover(img_path, blur=0, darken=0.0):
    from PIL import Image, ImageFilter
    im = Image.open(img_path).convert("RGB")
    s = max(W / im.width, H / im.height)
    im = im.resize((int(im.width * s) + 1, int(im.height * s) + 1))
    left, top = (im.width - W) // 2, (im.height - H) // 2
    im = im.crop((left, top, left + W, top + H))
    if blur:
        im = im.filter(ImageFilter.GaussianBlur(blur))
    if darken:
        im = Image.blend(im, Image.new("RGB", (W, H), (20, 12, 40)), darken)
    return im


def _wrap(d, text, font, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if d.textlength(trial, font=font) <= width or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    return lines + ([cur] if cur else [])


def intro(log):
    """3 s: the channel banner gently zooms in, with a soft chime. Made once per run."""
    BRAND.mkdir(parents=True, exist_ok=True)
    out = BRAND / "intro.mp4"
    if out.exists():
        return out
    frame = BRAND / "intro.png"
    src = ASSETS / "banner.png"
    if src.exists():
        _cover(src).save(frame)
    else:
        from PIL import Image
        Image.new("RGB", (W, H), (40, 24, 80)).save(frame)
    chime = BRAND / "chime.wav"
    _chime(chime)
    frames = 3 * FPS
    run_ffmpeg(["-loop", "1", "-i", frame, "-i", chime, "-filter_complex",
                f"[0:v]scale=2400:1350,zoompan=z='1+0.06*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
                f":d={frames}:s={W}x{H}:fps={FPS},fade=t=in:st=0:d=0.4,fade=t=out:st=2.6:d=0.4[v]",
                "-map", "[v]", "-map", "1:a", "-frames:v", frames, *ENC, "-shortest", out])
    return out


def _card_clip(img, audio, out, pad=1.2):
    dur = media_duration(audio) + pad
    run_ffmpeg(["-loop", "1", "-i", img, "-i", audio, "-filter_complex",
                f"[0:v]fade=t=in:st=0:d=0.4,fade=t=out:st={dur - 0.4:.2f}:d=0.4[v];"
                f"[1:a]adelay=400|400,apad,atrim=0:{dur:.2f},aresample=44100,aformat=channel_layouts=stereo[a]",
                "-map", "[v]", "-map", "[a]", "-t", f"{dur:.2f}", *ENC, out])
    return dur


def question(folder, text, bg, cfg, log):
    """Question card: blurred story picture, a yellow 'सवाल' badge and the question, read by the narrator."""
    import tts
    folder = Path(folder)
    img, aud, out = folder / "question.png", folder / "question.mp3", folder / "question.mp4"
    if out.exists():
        return out, media_duration(out)
    im = _cover(bg, blur=28, darken=0.5)
    if _hindi_ok():
        from PIL import ImageDraw
        d = ImageDraw.Draw(im)
        fb = _font("Baloo2.ttf", 96, 800)
        badge = "सवाल ?"
        bw = d.textlength(badge, font=fb)
        d.rounded_rectangle(((W - bw) / 2 - 50, 150, (W + bw) / 2 + 50, 290), radius=70, fill=(255, 200, 40))
        d.text(((W - bw) / 2, 160), badge, font=fb, fill=(70, 30, 90))
        fq = _font("Mukta-ExtraBold.ttf", 72)
        lines = _wrap(d, text, fq, W - 300)[:4]
        y = 380 + (4 - len(lines)) * 50
        for line in lines:
            w = d.textlength(line, font=fq)
            d.text(((W - w) / 2, y), line, font=fq, fill=(255, 255, 255), stroke_width=4, stroke_fill=(30, 15, 50))
            y += 110
    im.save(img)
    tts.narrate("बच्चों, अब एक सवाल! " + text, aud, cfg, log)
    dur = _card_clip(img, aud, out, pad=2.0)
    return out, dur


def outro(cfg, log):
    """Closing card: logo + 'अगली कहानी के लिए Subscribe करें!', narrator says goodbye. Made once per run."""
    import tts
    BRAND.mkdir(parents=True, exist_ok=True)
    out = BRAND / "outro.mp4"
    if out.exists():
        return out, media_duration(out)
    img, aud = BRAND / "outro.png", BRAND / "outro.mp3"
    from PIL import Image, ImageDraw
    im = _cover(ASSETS / "banner.png", blur=22, darken=0.45) if (ASSETS / "banner.png").exists() else \
        Image.new("RGB", (W, H), (40, 24, 80))
    logo = ASSETS / "watermark.png"
    if logo.exists():
        lg = Image.open(logo).convert("RGBA").resize((440, 440))
        im.paste(lg, ((W - 440) // 2, 150), lg)
    if _hindi_ok():
        d = ImageDraw.Draw(im)
        f = _font("Baloo2.ttf", 100, 800)
        for i, line in enumerate(["फिर मिलेंगे अगली कहानी में!", "Subscribe करें"]):
            w = d.textlength(line, font=f)
            d.text(((W - w) / 2, 640 + i * 130), line, font=f, fill=(255, 214, 40) if i == 0 else (255, 255, 255),
                   stroke_width=5, stroke_fill=(40, 20, 70))
    im.save(img)
    tts.narrate(OUTRO_LINE, aud, cfg, log)
    dur = _card_clip(img, aud, out, pad=1.5)
    return out, dur
