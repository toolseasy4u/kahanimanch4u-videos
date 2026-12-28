"""Encrypt / decrypt the private files of this PUBLIC repo (owner 28 Dec 2026: "sab chiz encrypted karna").

Story scripts, the story list, characters, quizzes, character reference pictures and the 3D explainer
scripts are committed only as <file>.enc (AES-256, key = secret SCRIPT_KEY). The plain files are in
.gitignore, so they can never be committed by mistake.

  python tools/kcrypt.py unlock   # every *.enc -> plain file next to it (workflows do this first)
  python tools/kcrypt.py lock     # every private plain file -> <file>.enc (only if new or changed)
  python tools/kcrypt.py check    # fail if a private plain file is tracked by git (safety check)

Needs env SCRIPT_KEY and the `openssl` command.
"""
import fnmatch
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ["scripts/*.json", "data/**", "refs/**", "explainers/*/project.json", "explainers/ideas.json"]
SKIP_DIRS = {".git", "output", "node_modules", "__pycache__"}


def _key():
    k = os.environ.get("SCRIPT_KEY", "")
    if not k:
        sys.exit("❌ SCRIPT_KEY नहीं मिला — GitHub secret SCRIPT_KEY डालो")
    return k


def _ssl(args, data):
    r = subprocess.run(["openssl", "enc", "-aes-256-cbc", "-pbkdf2", "-salt", "-pass", "env:SCRIPT_KEY", *args],
                       input=data, capture_output=True, env={**os.environ, "SCRIPT_KEY": _key()})
    if r.returncode != 0:
        raise RuntimeError(r.stderr.decode()[:200])
    return r.stdout


def encrypt_bytes(data):
    return _ssl([], data)


def decrypt_bytes(data):
    return _ssl(["-d"], data)


def is_private(rel):
    rel = rel.replace(os.sep, "/")
    return not rel.endswith(".enc") and any(fnmatch.fnmatch(rel, p) for p in PRIVATE)


def _files():
    for p in ROOT.rglob("*"):
        if p.is_file() and not (set(p.relative_to(ROOT).parts) & SKIP_DIRS):
            yield p


def unlock():
    n = 0
    for p in _files():
        if p.suffix == ".enc":
            p.with_suffix("").write_bytes(decrypt_bytes(p.read_bytes()))
            n += 1
    print(f"🔓 {n} files unlocked")


def lock():
    n = 0
    for p in _files():
        rel = str(p.relative_to(ROOT))
        if not is_private(rel):
            continue
        enc = p.with_name(p.name + ".enc")
        plain = p.read_bytes()
        if enc.exists():
            try:
                if decrypt_bytes(enc.read_bytes()) == plain:
                    continue
            except RuntimeError:
                pass
        enc.write_bytes(encrypt_bytes(plain))
        n += 1
    print(f"🔒 {n} files locked")


def check():
    tracked = subprocess.run(["git", "ls-files"], cwd=ROOT, capture_output=True, text=True).stdout.split()
    bad = [f for f in tracked if is_private(f)]
    if bad:
        sys.exit("❌ ये private files बिना ताले के git में हैं: " + ", ".join(bad[:10]))
    print("✅ कोई private file बिना ताले के नहीं")


if __name__ == "__main__":
    {"unlock": unlock, "lock": lock, "check": check}[sys.argv[1]]()
