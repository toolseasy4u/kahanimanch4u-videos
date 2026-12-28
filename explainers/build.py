"""Build a 3D explainer video: Hindi voice (edge-tts) -> timeline -> 3D render (three.js) -> mix -> final.mp4.

python explainers/build.py explainers/fan            # full build (needs internet for the voice)
python explainers/build.py explainers/fan --no-tts   # silent test build with estimated timings
Output: output/explainer_<id>/final.mp4, thumbnail.jpg, captions.srt, meta.json
"""
import argparse
import asyncio
import json
import re
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
LEAD, TAIL = 0.45, 0.6
SR = 24000


def run(cmd):
    subprocess.run(cmd, check=True)


def probe_len(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                          "-of", "csv=p=0", str(f)]).decode().strip())


async def _tts(text, voice, rate, mp3):
    import edge_tts
    words = []
    with open(mp3, "wb") as fh:
        async for ch in edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary").stream():
            if ch["type"] == "audio":
                fh.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append((ch["offset"] / 1e7, ch["text"]))
    return words


def tts(text, voice, rate, mp3):
    for attempt in range(5):
        try:
            w = asyncio.run(_tts(text, voice, rate, mp3))
            if Path(mp3).stat().st_size > 2000:
                return w
        except Exception as e:  # noqa: BLE001
            print("  voice retry:", str(e)[:120])
        import time
        time.sleep(10 * (attempt + 1))
    raise RuntimeError("voice failed")


def norm(s):
    return re.sub(r"[^\w\u0900-\u097F]", "", s)


def cue_time(word, words, text, alen, after=0.0):
    parts = [norm(p) for p in word.split()]
    if words:
        for i, (t, w) in enumerate(words):
            if t + LEAD < after:
                continue
            ok = all(i + j < len(words) and norm(words[i + j][1]).startswith(p[:max(2, len(p) - 1)])
                     for j, p in enumerate(parts))
            if ok:
                return round(LEAD + t, 3)
    k = text.find(word)
    if k < 0:
        return None
    return round(LEAD + alen * k / max(1, len(text)), 3)


def sentence_times(text, words, alen):
    sents = [s.strip() for s in re.split(r"(?<=[।!?])\s+", text) if s.strip()]
    out, chars = [], 0
    total = len(norm(text))
    cum = []
    c = 0
    for t, w in words:
        cum.append((c, t))
        c += len(norm(w))
    for s in sents:
        if cum:
            st = next((t for cc, t in cum if cc >= chars), cum[-1][1])
        else:
            st = alen * chars / max(1, total)
        out.append([s, LEAD + st])
        chars += len(norm(s))
    for i in range(len(out)):
        out[i].append(out[i + 1][1] if i + 1 < len(out) else LEAD + alen)
    return out


def music(total):
    t = np.arange(int(total * SR)) / SR
    mus = np.zeros_like(t)
    notes = [0, 4, 7, 4, 9, 7, 4, 2, 0, 4, 7, 12, 9, 7, 4, 7]
    beat, base = 0.6, 261.63
    i, tt = 0, 0.0
    while tt < total - 0.5:
        n = notes[i % len(notes)]
        fr = base * 2 ** (n / 12)
        st = int(tt * SR)
        seg = np.arange(min(int(SR * 1.2), len(t) - st)) / SR
        env = np.exp(-seg * 3.0) * np.minimum(1, seg * 60)
        mus[st:st + len(seg)] += env * (np.sin(2 * np.pi * fr * seg) + .25 * np.sin(4 * np.pi * fr * seg))
        if i % 4 == 0:
            bf = base / 2 * 2 ** ([0, 5, 7, 5][(i // 4) % 4] / 12)
            seg2 = np.arange(min(int(SR * beat * 4), len(t) - st)) / SR
            mus[st:st + len(seg2)] += .6 * np.exp(-seg2 * .9) * np.sin(2 * np.pi * bf * seg2)
        i += 1
        tt += beat
    mus /= max(1e-6, np.abs(mus).max())
    fade = np.minimum(1, t / 1.5) * np.minimum(1, (total - t) / 2.0)
    return mus * fade


def read_wav(f):
    with wave.open(str(f)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def srt_time(x):
    ms = int(round(x * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--no-tts", action="store_true")
    ap.add_argument("--voice", default="")
    ap.add_argument("--plan", action="store_true", help="only write timeline.json")
    a = ap.parse_args()
    proj = json.loads((Path(a.project) / "project.json").read_text(encoding="utf-8"))
    out = Path("output") / f"explainer_{proj['id']}"
    out.mkdir(parents=True, exist_ok=True)
    voice = a.voice or proj.get("voice", "hi-IN-MadhurNeural")
    tl = {"topic": Path(a.project).name, "question": proj.get("question", ""), "title": proj.get("title", ""), "thumb_text": proj.get("thumb_text", ""), "scenes": []}
    captions, narr = [], []
    offset = 0.0
    for i, sc in enumerate(proj["scenes"]):
        text = sc["narration"]
        mp3 = out / f"voice_{i:02d}.mp3"
        if a.no_tts:
            words, alen = [], len(text.split()) / 2.3
        else:
            words = tts(text, voice, proj.get("rate", "+0%"), mp3)
            alen = probe_len(mp3)
        dur = round(LEAD + alen + TAIL, 3)
        cues = {}
        for k, w in (sc.get("cues") or {}).items():
            t = cue_time(w, words, text, alen)
            if t is not None:
                cues[k] = t
        labels = []
        for L in sc.get("labels") or []:
            t0 = cue_time(L["cue"], words, text, alen)
            if t0 is None:
                print(f"  ! label cue not found: {L['cue']}")
                continue
            t1 = cue_time(L["until"], words, text, alen, after=t0 + .1) if L.get("until") else None
            labels.append({**{k: v for k, v in L.items() if k not in ("cue", "until")}, "t0": t0, "t1": t1 or dur})
        # one label per anchor at a time: end the earlier one when the next starts
        labels.sort(key=lambda x: x["t0"])
        for x in labels:
            for y in labels:
                if y is not x and y["anchor"] == x["anchor"] and y["t0"] > x["t0"] and y["t0"] < x["t1"]:
                    x["t1"] = y["t0"]
        tl["scenes"].append({"shot": sc["shot"], "dur": dur, "cues": cues, "labels": labels, "chapter": sc.get("chapter", "")})
        for s, st, en in sentence_times(text, words, alen):
            captions.append((offset + st, offset + en, s))
        # narration piece, exactly dur long
        wav = out / f"voice_{i:02d}.wav"
        if a.no_tts:
            run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", str(dur), str(wav)])
        else:
            run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), "-af",
                 f"adelay={int(LEAD * 1000)},apad,atrim=0:{dur}", "-ar", str(SR), "-ac", "1", str(wav)])
        narr.append(wav)
        offset += dur
        print(f"scene {i} {sc['shot']}: {dur:.1f}s cues={cues}")
    (out / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False, indent=1), encoding="utf-8")
    total = offset
    print(f"total {total:.1f}s")
    if a.plan:
        return

    # render
    run(["node", str(HERE / "render.js"), str(out / "timeline.json"), str(out)])
    subprocess.run(["node", str(HERE / "render.js"), str(out / "timeline.json"), str(out)], check=True,
                   env={**__import__("os").environ, "THUMB": "1"})
    names = sorted(out.glob("scene_[0-9][0-9].mp4"))
    (out / "list.txt").write_text("".join(f"file '{p.name}'\n" for p in names))
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(out / "list.txt"), "-c", "copy", str(out / "video.mp4")])

    # audio: voice + soft music
    voice_track = np.concatenate([read_wav(w) for w in narr])
    m = music(len(voice_track) / SR)[:len(voice_track)]
    mix = voice_track * 1.0 + m * 0.06
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    with wave.open(str(out / "audio.wav"), "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(out / "video.mp4"), "-i", str(out / "audio.wav"),
         "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest", str(out / "final.mp4")])
    with open(out / "captions.srt", "w", encoding="utf-8") as f:
        for n, (st, en, s) in enumerate(captions, 1):
            f.write(f"{n}\n{srt_time(st)} --> {srt_time(en)}\n{s}\n\n")
    meta = {k: proj[k] for k in ("yt_title", "yt_description", "yt_tags") if k in proj}
    (out / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    print("DONE", out / "final.mp4", f"{probe_len(out / 'final.mp4'):.1f}s")


if __name__ == "__main__":
    sys.exit(main())
