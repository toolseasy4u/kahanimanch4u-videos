"""Keep every finished video in the repo's GitHub release "videos" (free, no size quota) so weekly
compilations can be made later without new pictures. Uses the `gh` CLI with GH_TOKEN (set in the workflow).
This repo is PUBLIC (28 Dec 2026): every file in the release is ENCRYPTED (<name>.enc, key SCRIPT_KEY),
so nobody can download the videos, scripts or captions from it. No run artifacts are kept.
"""
import os
import subprocess
from pathlib import Path

TAG = "videos"


def _gh(*args, check=True):
    return subprocess.run(["gh", *args], check=check, capture_output=True, text=True)


def available():
    return bool(os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")) and \
        subprocess.run(["which", "gh"], capture_output=True).returncode == 0


def _lock(path):
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
    import kcrypt as crypt
    enc = Path(str(path) + ".enc")
    enc.write_bytes(crypt.encrypt_bytes(Path(path).read_bytes()))
    return str(enc)


def _unlock_dir(d):
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
    import kcrypt as crypt
    for e in Path(d).glob("*.enc"):
        e.with_suffix("").write_bytes(crypt.decrypt_bytes(e.read_bytes()))


def _ensure_release():
    if _gh("release", "view", TAG, check=False).returncode != 0:
        _gh("release", "create", TAG, "--title", "Saved videos (for compilations)",
            "--notes", "Har kahani ka final video aur thumbnail. Weekly compilation inhi se banta hai. Delete mat karna.",
            "--latest=false", check=False)


def save(story_id, video, thumb, log):
    """Upload final.mp4 + thumbnail as final-<id>.mp4 / thumb-<id>.jpg. Returns True on success."""
    if not available():
        return False
    try:
        _ensure_release()
        files = []
        for src, name in ((video, f"final-{story_id}.mp4"), (thumb, f"thumb-{story_id}.jpg")):
            if src and Path(src).exists():
                dst = Path(src).with_name(name)
                if dst != Path(src):
                    dst.write_bytes(Path(src).read_bytes())
                files.append(_lock(dst))
        _gh("release", "upload", TAG, *files, "--clobber")
        log.info(f"  💾 वीडियो सेव (compilation के लिए, encrypted): {story_id}")
        return True
    except subprocess.CalledProcessError as e:
        log.info(f"  वीडियो सेव नहीं हुआ: {(e.stderr or str(e))[:200]}")
        return False


def fetch(story_id, folder):
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    _gh("release", "download", TAG, "-p", f"final-{story_id}.mp4.enc", "-p", f"thumb-{story_id}.jpg.enc",
        "-D", str(folder), "--clobber")
    _unlock_dir(folder)
    return folder / f"final-{story_id}.mp4", folder / f"thumb-{story_id}.jpg"


def backfill(state, log):
    """Old helper (copied run artifacts into the release). The public repo keeps no artifacts, so nothing to do."""
    return 0


def save_bundle(story_id, folder, log):
    """Before uploading: keep final video, thumbnail, captions and script so an upload blocked by YouTube's
    daily limit can be retried later without making the video again."""
    folder = Path(folder)
    if not available():
        return False
    try:
        _ensure_release()
        files = []
        for src, name in ((folder / "final.mp4", f"final-{story_id}.mp4"), (folder / "thumbnail.jpg", f"thumb-{story_id}.jpg"),
                          (folder / "captions.srt", f"captions-{story_id}.srt"),
                          (folder / "script.json", f"script-{story_id}.json")):
            if src.exists():
                dst = folder / name
                dst.write_bytes(src.read_bytes())
                files.append(_lock(dst))
        _gh("release", "upload", TAG, *files, "--clobber")
        log.info(f"  💾 वीडियो सेव (encrypted): {story_id}")
        return True
    except subprocess.CalledProcessError as e:
        log.info(f"  वीडियो सेव नहीं हुआ: {(e.stderr or str(e))[:200]}")
        return False


def fetch_bundle(story_id, folder, log):
    """Get a saved video back into folder/ as final.mp4, thumbnail.jpg, captions.srt, script.json.
    Looks in the release first, then in recent run artifacts. Returns True if final.mp4 is there."""
    import json
    import os
    import shutil
    import tempfile
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    names = {f"final-{story_id}.mp4": "final.mp4", f"thumb-{story_id}.jpg": "thumbnail.jpg",
             f"captions-{story_id}.srt": "captions.srt", f"script-{story_id}.json": "script.json"}
    with tempfile.TemporaryDirectory() as d:
        _gh("release", "download", TAG, *sum((["-p", n + ".enc"] for n in names), []), "-D", d, "--clobber",
            check=False)
        _unlock_dir(d)
        for n, dst in names.items():
            if (Path(d) / n).exists():
                shutil.copy(Path(d) / n, folder / dst)
    return (folder / "final.mp4").exists()
