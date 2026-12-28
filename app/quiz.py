"""'प्रोफ़ेसर बताओ' quiz videos (owner idea, 25 Dec): a friendly professor asks maths and GK questions,
the children get 5 seconds to answer (countdown with ticks), then the answer is shown and explained.
It ends with a bonus question to answer in the comments.

    python app/main.py preview quiz:q1      -> makes data/quiz/q1.json and uploads it PRIVATE
"""
import json
import math
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import brand
import imagegen
import tts
import video
from common import OUTPUT, ROOT, media_duration, run_ffmpeg

W, H, FPS = 1920, 1080, 25
QUIZ = ROOT / "data" / "quiz"
VOICE = ("hi-IN-MadhurNeural", "-4%", "-6Hz")     # warm grown-up man's voice
LETTERS = ["A", "B", "C"]
SAY_LETTER = ["ए", "बी", "सी"]
OPT_COL = [(231, 76, 60), (52, 140, 219), (243, 156, 18)]
GREEN, GREY = (39, 174, 96), (115, 120, 118)
BOARD = (30, 78, 58)
CHALK = (250, 250, 240)
LEVELS = {1: ("आसान", "3 से 5 साल", 5, (46, 204, 113)), 2: ("थोड़ा मुश्किल", "6 से 8 साल", 7, (243, 156, 18)),
          3: ("मुश्किल", "9 साल और बड़े", 10, (231, 76, 60))}   # name, age, seconds to think, colour
LEVEL_SAY = {1: "पहले कुछ आसान सवाल, छोटे बच्चों के लिए!",
             2: "अब आते हैं थोड़े मुश्किल सवाल! अब आपको सात सेकंड मिलेंगे।",
             3: "और अब सबसे मुश्किल सवाल, बड़े बच्चों के लिए! सोचने के लिए दस सेकंड। छोटे बच्चे भी कोशिश करो!"}
PRAISE = ["शाबाश!", "बहुत बढ़िया!", "वाह, कमाल कर दिया!", "बिलकुल सही!", "एकदम सही, शाबाश!"]

PROF = ("Professor Batao: a kind cheerful old Indian professor, round golden glasses, fluffy white hair and a white "
        "moustache, warm smile, brown waistcoat over a cream kurta, red bow tie, holding a piece of chalk")
POSES = {
    "ask": "full body, standing, pointing one finger up as if asking a question, curious happy face",
    "think": "full body, standing, one hand on his chin, thinking pose, playful look",
    "happy": "full body, standing, both thumbs up, big proud happy smile",
}


# ---------------------------------------------------------------- pictures
def _style(cast):
    return cast.get("art_style", "Original bright 2D children's cartoon, clean outlines, no text")


def pictures(folder, cfg, cast, log):
    folder.mkdir(parents=True, exist_ok=True)
    ref = folder / "prof_ref.png"
    if not ref.exists():
        imagegen.generate(cfg, f"{_style(cast)}\nCharacter sheet portrait, plain white background. {PROF}.",
                          ref, w=1024, h=1024, log=log)
    for k, pose in POSES.items():
        p = folder / f"prof_{k}.png"
        if not p.exists():
            imagegen.generate(cfg, f"{_style(cast)}\nOne character only, plain pure white background, no floor, "
                              f"no shadow. {PROF}. {pose}.", p, refs=[ref], w=1024, h=1024, log=log)
    bg = folder / "classroom.png"
    if not bg.exists():
        imagegen.generate(cfg, f"{_style(cast)}\nA bright cheerful empty kids classroom: colourful alphabet and "
                          "number charts on the walls (no readable text), a globe, pencils, a window with sunshine "
                          "and green trees, potted plants. No people.", bg, log=log)
    cut = {}
    for k in POSES:
        cut[k] = _cutout(folder / f"prof_{k}.png", folder / f"prof_{k}_cut.png")
    return Image.open(bg).convert("RGB"), cut


def _cutout(src, dst):
    if not dst.exists():
        try:
            import animate
            from rembg import remove
            im = Image.open(src).convert("RGB")
            m = remove(im, session=animate._session(), only_mask=True)
            rgba = im.copy()
            rgba.putalpha(m)
            box = m.point(lambda v: 255 if v > 40 else 0).getbbox()
            (rgba.crop(box) if box else rgba).save(dst)
        except Exception:      # no cut-out possible: use the whole picture in a rounded frame
            im = Image.open(src).convert("RGBA")
            mask = Image.new("L", im.size, 0)
            ImageDraw.Draw(mask).rounded_rectangle((0, 0, *im.size), radius=80, fill=255)
            im.putalpha(mask)
            im.save(dst)
    return Image.open(dst).convert("RGBA")


# ---------------------------------------------------------------- drawing
def _cairo(w, h):
    try:
        import cairocffi as cairo
    except ImportError:  # only the quiz needs it
        import subprocess
        import sys
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "cairocffi"], check=True)
        import cairocffi as cairo
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h)
    c = cairo.Context(surf)
    c.set_source_rgb(*[v / 255 for v in BOARD])
    c.paint()
    return surf, c


def _to_pil(surf):
    w, h = surf.get_width(), surf.get_height()
    a = np.ndarray((h, surf.get_stride() // 4, 4), np.uint8, surf.get_data())[:, :w]
    return Image.fromarray(a[:, :, [2, 1, 0]].copy())


def _apple(c, x, y, r):
    c.set_source_rgb(0.85, 0.15, 0.15); c.arc(x, y, r, 0, 2 * math.pi); c.fill()
    c.set_source_rgba(1, 1, 1, 0.35); c.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, 2 * math.pi); c.fill()
    c.set_source_rgb(0.4, 0.25, 0.1); c.set_line_width(r * 0.14)
    c.move_to(x, y - r * 0.8); c.line_to(x + r * 0.1, y - r * 1.25); c.stroke()
    c.set_source_rgb(0.2, 0.7, 0.25); c.save(); c.translate(x + r * 0.35, y - r * 1.1); c.scale(r * 0.38, r * 0.18)
    c.arc(0, 0, 1, 0, 2 * math.pi); c.restore(); c.fill()


def _balloon(c, x, y, r, col):
    c.set_source_rgb(0.95, 0.95, 0.9); c.set_line_width(3)
    c.move_to(x, y + r * 1.2); c.curve_to(x - 15, y + r * 1.8, x + 15, y + r * 2.2, x, y + r * 2.7); c.stroke()
    c.set_source_rgb(*col); c.save(); c.translate(x, y); c.scale(r * 0.85, r * 1.15)
    c.arc(0, 0, 1, 0, 2 * math.pi); c.restore(); c.fill()
    c.set_source_rgba(1, 1, 1, 0.35); c.arc(x - r * 0.3, y - r * 0.45, r * 0.2, 0, 2 * math.pi); c.fill()


def _candy(c, x, y, r, col, crossed=False):
    c.set_source_rgb(*col)
    for s in (-1, 1):
        c.move_to(x + s * r * 0.8, y); c.line_to(x + s * r * 1.6, y - r * 0.55); c.line_to(x + s * r * 1.6, y + r * 0.55)
        c.close_path(); c.fill()
    c.arc(x, y, r * 0.85, 0, 2 * math.pi); c.fill()
    c.set_source_rgba(1, 1, 1, 0.4); c.arc(x - r * 0.25, y - r * 0.3, r * 0.2, 0, 2 * math.pi); c.fill()
    if crossed:
        c.set_source_rgb(1, 1, 1); c.set_line_width(9)
        for s in (-1, 1):
            c.move_to(x - r * 1.2, y - s * r * 1.0); c.line_to(x + r * 1.2, y + s * r * 1.0)
        c.stroke()


def _star(c, x, y, r):
    c.set_source_rgb(1, 0.85, 0.2)
    for k in range(10):
        a = -math.pi / 2 + k * math.pi / 5
        rr = r if k % 2 == 0 else r * 0.45
        (c.move_to if k == 0 else c.line_to)(x + rr * math.cos(a), y + rr * math.sin(a))
    c.close_path(); c.fill()


def _visual(v, w=1000, h=360):
    surf, c = _cairo(w, h)
    kind = v.get("kind")
    cols = [(0.95, 0.3, 0.3), (0.3, 0.6, 0.95), (0.98, 0.75, 0.2), (0.6, 0.85, 0.3), (0.85, 0.45, 0.9)]
    if kind == "count":
        n = v["n"]
        step = min(190, (w - 160) / max(n - 1, 1))
        for i in range(n):
            x = w / 2 + (i - (n - 1) / 2) * step
            if v.get("item") == "star":
                _star(c, x, h / 2, min(70, step * 0.45))
            else:
                _apple(c, x, h / 2 + 25, min(70, step * 0.4))
    elif kind == "add":
        a, b = v["a"], v["b"]
        st = min(135, (w - 120 - 150) / max(a + b - 1, 1))
        x0 = (w - ((a + b - 1) * st + 150)) / 2
        xs = [x0 + i * st for i in range(a)] + [x0 + (a - 1) * st + 150 + i * st for i in range(b)]
        for i, x in enumerate(xs):
            _balloon(c, x, 110, min(55, st * 0.42), cols[i % len(cols)])
        px = x0 + (a - 1) * st + 75
        c.set_source_rgb(1, 1, 1); c.set_line_width(14)
        c.move_to(px - 30, 150); c.line_to(px + 30, 150); c.move_to(px, 120); c.line_to(px, 180); c.stroke()
    elif kind == "sub":
        a, b = v["a"], v["b"]
        for i in range(a):
            _candy(c, 70 + (i % 5) * 200, 100 + (i // 5) * 160, 42, cols[i % len(cols)], crossed=i >= a - b)
    elif kind == "groups":   # a groups of b (multiplication): boxes with dots
        a, b = v["a"], v["b"]
        bw = min(280, (w - 40 * (a + 1)) / a)
        for g in range(a):
            x0 = 40 + g * (bw + 40) + (w - (a * bw + (a + 1) * 40)) / 2 + 20
            c.set_source_rgb(1, 1, 1); c.set_line_width(5)
            c.rectangle(x0, 60, bw, 240); c.stroke()
            cols_n = b if b <= 2 else (2 if b <= 4 else 3)
            rows = -(-b // cols_n)
            cw, ch = bw / cols_n, 240 / rows
            for k in range(b):
                cx = x0 + cw * (k % cols_n + 0.5)
                cy = 60 + ch * (k // cols_n + 0.5)
                _apple(c, cx, cy + 8, min(34, cw * 0.33, ch * 0.33))
    elif kind == "shape":
        c.set_source_rgb(0.98, 0.82, 0.2)
        c.move_to(w / 2, 20); c.line_to(w / 2 + 200, h - 20); c.line_to(w / 2 - 200, h - 20); c.close_path()
        c.fill_preserve(); c.set_source_rgb(1, 1, 1); c.set_line_width(10); c.stroke()
    else:
        return None
    return _to_pil(surf)


def _fonts():
    return {"q": brand._font("Mukta-ExtraBold.ttf", 66), "opt": brand._font("Baloo2.ttf", 72, 800),
            "chip": brand._font("Baloo2.ttf", 52, 800), "big": brand._font("Baloo2.ttf", 150, 800),
            "num": brand._font("Baloo2.ttf", 200, 800), "title": brand._font("Baloo2.ttf", 110, 800)}


def _base(bg, prof, title_chip=None):
    im = bg.resize((W, H)).filter(ImageFilter.GaussianBlur(3))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((730, 60, 1870, 1020), radius=36, fill=(120, 75, 40))
    d.rounded_rectangle((752, 82, 1848, 998), radius=24, fill=BOARD)
    ph = 900
    p = prof.resize((int(prof.width * ph / prof.height), ph))
    if p.width > 700:
        p = prof.resize((700, int(prof.height * 700 / prof.width)))
    im.paste(p, (365 - p.width // 2, H - p.height), p)
    if title_chip:
        f = _fonts()["chip"]
        tw = d.textlength(title_chip, font=f)
        d.rounded_rectangle((790, 30, 790 + tw + 60, 112), radius=40, fill=(255, 205, 40))
        d.text((820, 34), title_chip, font=f, fill=(70, 30, 20))
    return im


def _centered(d, text, font, y, width=1040, fill=CHALK, gap=88, cx=1300):
    for line in brand._wrap(d, text, font, width):
        w = d.textlength(line, font=font)
        d.text((cx - w / 2, y), line, font=font, fill=fill)
        y += gap
    return y


def question_frame(bg, prof, n, total, qd, state="ask", count=None):
    """state: ask | count (with the seconds left) | answer"""
    f = _fonts()
    lv = qd.get("level")
    im = _base(bg, prof, f"सवाल {n}/{total}" + (f"  •  {LEVELS[lv][0]}" if lv else ""))
    d = ImageDraw.Draw(im)
    y = _centered(d, qd["q"], f["q"], 140, width=860, cx=1240)   # room for the timer on the right
    vis = _visual(qd.get("visual") or {})
    if vis is not None:
        im.paste(vis, (800, max(y + 10, 330)))
    elif (qd.get("visual") or {}).get("kind") == "numbers":
        nums = qd["visual"]["nums"]
        for i, v in enumerate(nums):
            t = str(v)
            w = d.textlength(t, font=f["num"])
            d.text((1300 + (i - 1) * 300 - w / 2, 360), t, font=f["num"], fill=(255, 225, 120))
    for i, opt in enumerate(qd["opts"]):
        x0, y0 = 790 + i * 360, 790
        col = OPT_COL[i]
        if state == "answer":
            col = GREEN if i == qd["a"] else GREY
        d.rounded_rectangle((x0, y0, x0 + 330, y0 + 160), radius=40, fill=col, outline=(255, 255, 255), width=5)
        d.ellipse((x0 + 18, y0 + 40, x0 + 98, y0 + 120), fill=(255, 255, 255))
        lw = d.textlength(LETTERS[i], font=f["chip"])
        d.text((x0 + 58 - lw / 2, y0 + 44), LETTERS[i], font=f["chip"], fill=col)
        fo, size = f["opt"], 72
        while d.textlength(opt, font=fo) > 210 and size > 40:
            size -= 4
            fo = brand._font("Baloo2.ttf", size, 800)
        ow = d.textlength(opt, font=fo)
        d.text((x0 + 215 - ow / 2, y0 + 22 + (72 - size) * 0.6), opt, font=fo, fill=(255, 255, 255))
        if state == "answer" and i == qd["a"]:
            d.line([(x0 + 255, y0 - 10), (x0 + 285, y0 + 25), (x0 + 345, y0 - 50)], fill=(255, 255, 255), width=18,
                   joint="curve")
    if state == "count":
        cx, cy, r = 1765, 175, 72
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 205, 40), outline=(255, 255, 255), width=6)
        t = str(count)
        fb = f["big"] if len(t) == 1 else brand._font("Baloo2.ttf", 105, 800)
        w = d.textlength(t, font=fb)
        d.text((cx - w / 2, cy - (118 if len(t) == 1 else 82)), t, font=fb, fill=(70, 30, 20))
    return im


def text_frame(bg, prof, chip, lines, big=None):
    f = _fonts()
    im = _base(bg, prof, chip)
    d = ImageDraw.Draw(im)
    y = 180
    if big:
        y = _centered(d, big, f["title"], 170, fill=(255, 215, 60), gap=130) + 40
    for line in lines:
        y = _centered(d, line, f["q"], y) + 30
    return im


def level_frame(bg, prof, lv):
    name, age, secs, col = LEVELS[lv]
    f = _fonts()
    im = _base(bg, prof, f"स्तर {lv}")
    d = ImageDraw.Draw(im)
    for k in range(3):   # filled stars = level
        cx, cy, r = 1300 + (k - 1) * 170, 300, 70
        pts = [(cx + (r if j % 2 == 0 else r * 0.45) * math.cos(-math.pi / 2 + j * math.pi / 5),
                cy + (r if j % 2 == 0 else r * 0.45) * math.sin(-math.pi / 2 + j * math.pi / 5)) for j in range(10)]
        d.polygon(pts, fill=(255, 210, 40) if k < lv else (70, 110, 90))
    _centered(d, name, f["title"], 420, fill=col, gap=130)
    _centered(d, age + " के बच्चों के लिए", f["q"], 600)
    _centered(d, f"सोचने के लिए {secs} सेकंड", f["q"], 720, fill=(255, 225, 120))
    return im


def thumbnail(bg, prof, path):
    im = bg.resize((1280, 720)).filter(ImageFilter.GaussianBlur(2))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((40, 150, 800, 680), radius=30, fill=(120, 75, 40))
    d.rounded_rectangle((58, 168, 782, 662), radius=20, fill=BOARD)
    p = prof.resize((int(prof.width * 690 / prof.height), 690))
    im.paste(p, (1280 - p.width - 10, 720 - p.height), p)
    ft = brand._font("Baloo2.ttf", 96, 800)
    d.text((50, 20), "प्रोफ़ेसर बताओ", font=ft, fill=(255, 215, 40), stroke_width=7, stroke_fill=(60, 20, 60))
    fb = brand._font("Baloo2.ttf", 120, 800)
    d.text((110, 200), "2 + 3 = ?", font=fb, fill=CHALK)
    fm = brand._font("Mukta-ExtraBold.ttf", 66)
    d.text((95, 420), "10 मज़ेदार सवाल!", font=fm, fill=(255, 225, 120))
    d.text((95, 520), "कितने सही होंगे?", font=fm, fill=CHALK)
    im.save(path, quality=92)


# ---------------------------------------------------------------- sound + clips
def _ticks(path, secs=5):  # noqa: E302
    sr = 44100
    t = np.arange(int(secs * sr)) / sr
    y = np.zeros_like(t)
    for k in range(secs):
        tt = np.clip(t - k, 0, None)
        f = 1400 if k < secs - 1 else 1800
        y += (t >= k) * np.exp(-tt / 0.035) * np.sin(2 * np.pi * f * tt) * 0.5
    st = (np.stack([y, y], 1) * 32767 * 0.6).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(st.tobytes())


def _say(text, path, cfg, log):
    if not Path(path).exists():
        tts._say(tts.speakable(text), *VOICE, path, cfg, log)


def still(img, audio, out, pad=0.6, fade_in=False, fade_out=False):
    dur = media_duration(audio) + pad + 0.25
    vf = ["format=yuv420p"]
    if fade_in:
        vf.insert(0, "fade=t=in:st=0:d=0.35")
    if fade_out:
        vf.insert(0, f"fade=t=out:st={dur - 0.35:.2f}:d=0.35")
    run_ffmpeg(["-loop", "1", "-i", img, "-i", audio, "-filter_complex",
                f"[0:v]{','.join(vf)}[v];[1:a]adelay=250|250,apad,atrim=0:{dur:.2f},aresample=44100,"
                f"aformat=channel_layouts=stereo[a]", "-map", "[v]", "-map", "[a]", "-t", f"{dur:.2f}",
                *brand.ENC, out])
    return out


def countdown(frames, ticks, out):
    lst = Path(out).with_suffix(".txt")
    lst.write_text("".join(f"file '{Path(f).as_posix()}'\nduration 1\n" for f in frames) +
                   f"file '{Path(frames[-1]).as_posix()}'\n", encoding="utf-8")
    run_ffmpeg(["-f", "concat", "-safe", "0", "-i", lst, "-i", ticks, "-vf", f"fps={FPS},format=yuv420p",
                "-map", "0:v", "-map", "1:a", "-t", str(len(frames)), *brand.ENC, out])
    return out


def load(quiz_id):
    return json.loads((QUIZ / f"{quiz_id}.json").read_text(encoding="utf-8"))


def all_ids():
    return sorted((p.stem for p in QUIZ.glob("q*.json")), key=lambda x: int(x[1:]) if x[1:].isdigit() else 999)


def next_id(state):
    made = state.get("quizzes", {})
    return next((q for q in all_ids() if q not in made), None)


def make(quiz_id, cfg, log, prev_id=None):
    from common import load_cast
    q = load(quiz_id)
    folder = OUTPUT / f"quiz_{quiz_id}"
    bg, prof = pictures(folder, cfg, load_cast(), log)
    clips = [brand.intro(log)]
    n = len(q["questions"])

    img, aud = folder / "intro.png", folder / "intro.mp3"
    text_frame(bg, prof["happy"], "KahaniManch4U", [f"आज के {n} मज़ेदार सवाल!",
               "आसान से मुश्किल तक!" if q["questions"][0].get("level") else "5 सेकंड में जवाब दो!"],
               big="प्रोफ़ेसर बताओ").save(img)
    intro_text = q["intro"]
    if prev_id and (QUIZ / f"{prev_id}.json").exists() and load(prev_id).get("bonus_answer"):
        p = load(prev_id)   # answer last time's bonus question first: children come back for it
        intro_text += f" लेकिन पहले, पिछली बार के बोनस सवाल का जवाब! सवाल था: {p['bonus']} सही जवाब है, " \
                      f"{p['bonus_answer']} जिन्होंने कमेंट में सही लिखा, उन सबको बहुत-बहुत शाबाशी!"
    _say(intro_text, aud, cfg, log)
    clips.append(still(img, aud, folder / "intro.mp4", fade_in=True))

    tick_files = {}
    level_seen = None
    for i, qd in enumerate(q["questions"], 1):
        lv = qd.get("level")
        secs = LEVELS[lv][2] if lv else 5
        if secs not in tick_files:
            tick_files[secs] = folder / f"ticks{secs}.wav"
            _ticks(tick_files[secs], secs)
        ticks = tick_files[secs]
        if lv and lv != level_seen:
            level_seen = lv
            l_img, l_aud = folder / f"level{lv}.png", folder / f"level{lv}.mp3"
            level_frame(bg, prof["happy"], lv).save(l_img)
            _say(LEVEL_SAY[lv], l_aud, cfg, log)
            clips.append(still(l_img, l_aud, folder / f"level{lv}.mp4", pad=0.8))
        log.info(f"  ❓ सवाल {i}/{n}: {qd['q'][:40]}")
        opts = ", ".join(f"{SAY_LETTER[k]}, {o}" for k, o in enumerate(qd["opts"][:-1]))
        ask = f"सवाल नंबर {i}! {qd['q']} {opts}, या {SAY_LETTER[2]}, {qd['opts'][2]}?"
        a_img, a_aud = folder / f"q{i:02d}_ask.png", folder / f"q{i:02d}_ask.mp3"
        question_frame(bg, prof["ask"], i, n, qd).save(a_img)
        _say(ask, a_aud, cfg, log)
        clips.append(still(a_img, a_aud, folder / f"q{i:02d}_ask.mp4", pad=0.3))
        frames = []
        for s in range(secs, 0, -1):
            fp = folder / f"q{i:02d}_c{s}.png"
            question_frame(bg, prof["think"], i, n, qd, "count", s).save(fp)
            frames.append(fp)
        clips.append(countdown(frames, ticks, folder / f"q{i:02d}_count.mp4"))
        k = qd["a"]
        r_img, r_aud = folder / f"q{i:02d}_ans.png", folder / f"q{i:02d}_ans.mp3"
        question_frame(bg, prof["happy"], i, n, qd, "answer").save(r_img)
        _say(f"सही जवाब है {SAY_LETTER[k]}, {qd['opts'][k]}! {qd['explain']} {PRAISE[i % len(PRAISE)]}",
             r_aud, cfg, log)
        clips.append(still(r_img, r_aud, folder / f"q{i:02d}_ans.mp4", pad=0.8))

    e_img, e_aud = folder / "end.png", folder / "end.mp3"
    text_frame(bg, prof["happy"], "शाबाश!", ["कमेंट में बताओ:", f"आपके कितने जवाब सही हुए? ({n} में से)"],
               big="वाह बच्चों!").save(e_img)
    _say(q["ending"], e_aud, cfg, log)
    clips.append(still(e_img, e_aud, folder / "end.mp4"))
    b_img, b_aud = folder / "bonus.png", folder / "bonus.mp3"
    text_frame(bg, prof["think"], "बोनस सवाल", [q["bonus"], "👇 जवाब कमेंट में लिखो!".replace("👇 ", "")]).save(b_img)
    _say(f"बोनस सवाल! {q['bonus']} {q['bonus_after']}", b_aud, cfg, log)
    clips.append(still(b_img, b_aud, folder / "bonus.mp4", pad=2.5, fade_out=True))
    clips.append(brand.outro(cfg, log)[0])

    out = folder / "final.mp4"
    video.assemble(clips, out, cfg, log, story={"id": f"quiz_{quiz_id}"})
    thumb = folder / "thumbnail.jpg"
    thumbnail(bg, prof["happy"], thumb)
    log.info(f"  ✅ quiz वीडियो तैयार ({media_duration(out) / 60:.1f} मिनट)")
    return out, thumb, q
