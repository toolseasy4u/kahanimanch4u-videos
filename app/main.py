"""Kids Cartoon Studio (cloud, free).

  python app/main.py run            -> make + upload the next video if one is due (used by the daily GitHub Action)
  python app/main.py run --force    -> make + upload now
  python app/main.py run --count 15 -> queue 15 videos; each run makes as many as Cloudflare's free limit allows
  python app/main.py preview s005   -> make one story's video without uploading
  python app/main.py check          -> show progress and which scripts are ready
  python app/main.py doctor         -> test the secrets (Cloudflare + YouTube + Meta) and tell what is wrong
  python app/main.py oldreels [n]   -> post n older Shorts as Instagram + Facebook Reels
"""
import json
import os
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import imagegen  # noqa: E402
import scriptgen  # noqa: E402
import tts  # noqa: E402
import video  # noqa: E402
from common import (OUTPUT, SCRIPTS, QuotaExceeded, get_logger, load_cast, load_config, load_state, load_stories,  # noqa: E402
                    save_state)

log = get_logger()


def make_video(story, cfg):
    cast = load_cast()
    if story.get("category") == "D" and cast.get("art_style_dharmik"):
        cast = dict(cast, art_style=cast["art_style_dharmik"])  # gods as grown-ups, not cute toddlers (21 Dec)
    if story.get("series") and cast.get(f"art_style_{story['series']}"):
        cast = dict(cast, art_style=cast[f"art_style_{story['series']}"])  # e.g. Dadu Budhiram (humans, village)
    folder = OUTPUT / story["id"]
    folder.mkdir(exist_ok=True)
    log.info(f"📖 {story['id']}: {story['title']}")
    script = scriptgen.get_script(story, cfg, cast, log)
    branding = cfg.get("branding", True)
    if branding:
        import brand
        script["scenes"][-1]["narration"] = brand.split_goodbye(script["scenes"][-1]["narration"])
    (folder / "script.json").write_text(json.dumps(script, ensure_ascii=False, indent=2), encoding="utf-8")
    log.info(f"  {len(script['scenes'])} scenes, {script['word_count']} शब्द")
    refs = imagegen.ensure_character_refs(story, cfg, cast, folder, log)
    clips, durs, n = [], [], len(script["scenes"])
    auds = [folder / f"scene{i:02d}.mp3" for i in range(1, n + 1)]
    for scene, aud in zip(script["scenes"], auds):
        tts.narrate(scene["narration"], aud, cfg, log, cast=cast,
                    ids=scene.get("characters") or story["characters"])
    from common import media_duration
    per_video = cfg.get("images_dharmik", 18) if story.get("category") == "D" else cfg["images_per_video"]
    shots = video.shots_per_scene([media_duration(a) for a in auds], per_video)  # fewer, but all checked
    log.info(f"  {sum(shots)} तस्वीरें ({n} scenes)")
    for i, (scene, aud, k) in enumerate(zip(script["scenes"], auds, shots), 1):
        log.info(f"  🎨 scene {i}/{n} ({k} shots)")
        imgs = [folder / (f"scene{i:02d}.png" if j == 0 else f"scene{i:02d}_{j}.png") for j in range(k)]
        for j, img in enumerate(imgs):
            imagegen.scene_image(scene, img, story, cfg, cast, refs, log, shot=j)
        clip = folder / f"scene{i:02d}.mp4"
        durs.append(video.scene_clip(i - 1, imgs, aud, clip))
        clips.append(clip)
    srt_scenes, srt_durs, all_clips = list(script["scenes"]), list(durs), list(clips)
    if branding:
        intro = brand.intro(log)
        q_text = (script.get("question") or brand.DEFAULT_QUESTION).strip()
        q_clip, q_d = brand.question(folder, q_text, folder / f"scene{n:02d}.png", cfg, log)
        o_clip, o_d = brand.outro(cfg, log)
        i_d = media_duration(intro)
        all_clips = [intro] + clips + [q_clip, o_clip]
        srt_scenes = [{"narration": ""}] + srt_scenes + [{"narration": "बच्चों, अब एक सवाल! " + q_text},
                                                         {"narration": brand.OUTRO_LINE}]
        srt_durs = [i_d] + srt_durs + [q_d, o_d]
        script["_intro_s"], script["_outro_s"] = round(i_d, 3), round(o_d, 3)
        (folder / "script.json").write_text(json.dumps(script, ensure_ascii=False, indent=2), encoding="utf-8")
    final = folder / "final.mp4"
    if not final.exists():
        log.info("  🎬 वीडियो जोड़ रहे हैं…")
        video.assemble(all_clips, final, cfg, log, story)
    video.write_srt(srt_scenes, srt_durs, folder / "captions.srt")
    thumb = imagegen.thumbnail(script, story, folder, cfg, cast, refs, log)
    total = sum(durs)
    log.info(f"  ✅ वीडियो तैयार ({int(total // 60)}:{int(total % 60):02d} मिनट)")
    return folder, script, thumb


try:
    from youtube import UploadLimit
except Exception:  # google libs missing in mock tests
    class UploadLimit(Exception):
        pass


def publish(story, folder, script, thumb, cfg, state, log, stored=False):
    """Upload a finished video (+ its Short) and return the state record. Raises youtube.UploadLimit."""
    folder = Path(folder)
    record = {"title": script["yt_title"], "made": time.strftime("%Y-%m-%d"), "category": story.get("category", "")}
    if script.get("_intro_s"):
        record.update({"intro_s": script["_intro_s"], "outro_s": script["_outro_s"]})
    if cfg["mock_mode"]:
        return record
    from youtube import playlist_titles, upload
    srt = folder / "captions.srt"
    vid, privacy, pl_ok = upload(folder / "final.mp4", thumb if thumb and Path(thumb).exists() else None,
                                 srt if srt.exists() else None, script, cfg, state, log, playlist_titles(story, cfg),
                                 cfg["dharmik_privacy"] if story.get("category") == "D" else None)
    record.update({"video_id": vid, "privacy": privacy, "playlists_ok": pl_ok,
                   "thumb_ok": state.pop("_last_thumb_ok", False), "stored": stored})
    if cfg.get("shorts") and (story.get("category") != "D" or privacy == "public"):
        try:
            import shorts
            if list(folder.glob("scene[0-9][0-9].mp4")):
                short = shorts.make_short(folder, script, story, cfg, log)
            else:
                short = shorts.make_short_from_final(folder / "final.mp4", thumb, script["title"], folder, log)
            if short:
                sid, _, _ = upload(short, None, None, shorts.short_meta(script, vid), cfg, state, log)
                state.pop("_last_thumb_ok", None)
                record["short_id"] = sid
                import meta
                record.update(meta.share(short, script, vid, cfg, log, story.get("moral")))
        except Exception as e:
            log.info(f"  Short नहीं बना/अपलोड हुआ (बाद में अपने-आप बनेगा): {str(e)[:200]}")
    return record


def run(force=False, count=0):
    cfg, state, stories = load_config(), load_state(), load_stories()
    if not cfg["mock_mode"] and not (cfg["cf_account_id"] and cfg["cf_api_token"]):
        log.info("❌ CF_ACCOUNT_ID / CF_API_TOKEN secrets नहीं मिले")
        return 1
    if not cfg["mock_mode"] and not (cfg["yt_client_id"] and cfg["yt_client_secret"] and cfg["yt_refresh_token"]):
        log.info("❌ YouTube secrets (YT_CLIENT_ID / YT_CLIENT_SECRET / YT_REFRESH_TOKEN) GitHub में नहीं डले — "
                 "वीडियो नहीं बनाया ताकि Cloudflare की फ्री limit बचे। README का step 2-4 पूरा करो।")
        return 1
    if state.get("playlist_id"):
        state.setdefault("playlists", {}).setdefault(cfg["playlist_title"], state.pop("playlist_id"))
    if count:
        state["backlog"] = count
        log.info(f"📦 {count} वीडियो की लाइन लगाई — रोज़ Cloudflare की फ्री limit तक बनेंगे")
    if not cfg["mock_mode"]:
        from youtube import sync_playlists, sync_thumbnails
        for fn in (sync_playlists, sync_thumbnails):
            try:
                fn(cfg, state, stories, log)
            except Exception as e:
                log.info(f"  {fn.__name__} नहीं हुआ: {str(e)[:200]}")
        save_state(state)
    ist_hour = time.gmtime(time.time() + 5.5 * 3600).tm_hour
    # Before evening nothing new is made, even on a manual/forced run: a morning batch uses up the same
    # Cloudflare day (it resets 05:30 IST) and the evening batch then gets no pictures (17 Dec 2026).
    if not os.environ.get("KCS_TODAY") and not os.environ.get("KCS_EARLY") and ist_hour < cfg.get("start_hour_ist", 17):
        log.info(f"⏸  रोज़ के वीडियो सिर्फ़ शाम {cfg.get('start_hour_ist', 17)} बजे (IST) के बाद बनते हैं — "
                 "तब Cloudflare और YouTube की कल वाली limit खुल चुकी होती है। अभी कुछ नहीं किया।")
        return 0
    today = os.environ.get("KCS_TODAY") or time.strftime("%Y-%m-%d", time.gmtime(time.time() + 5.5 * 3600))  # IST
    day = state.get("day") or {}
    done_today = day.get("n", 0) if day.get("date") == today else 0
    backlog = state.get("backlog", 0)
    if backlog:
        want = min(backlog, cfg["max_per_run"])
    elif force:
        want = 1
    elif done_today < cfg["max_per_run"]:
        want = cfg["max_per_run"] - done_today
        log.info(f"आज ({today}) के वीडियो: {done_today} बने, {want} और बनाने हैं")
    else:
        log.info(f"आज ({today}) के {done_today} वीडियो बन चुके — कल फिर।")
        return 0
    made, stop = 0, False
    by_id = {s["id"]: s for s in stories}
    pending = state.setdefault("pending_upload", [])

    def finish(story, record):
        nonlocal made
        state["done"][story["id"]] = record
        state["last_success"] = time.time()
        if not force and not backlog:
            state["day"] = {"date": today, "n": done_today + made + 1}
        if state.get("backlog"):
            state["backlog"] -= 1
        save_state(state)
        made += 1

    # 1) videos made earlier whose upload YouTube blocked (daily upload limit): upload them first, no new pictures
    for sid in list(pending):
        if made >= want:
            break
        story = by_id.get(sid)
        if not story or sid in state["done"]:
            pending.remove(sid)
            continue
        import store
        folder = OUTPUT / sid
        log.info(f"📤 पहले बना वीडियो अपलोड कर रहे हैं: {sid} {story['title']}")
        if not store.fetch_bundle(sid, folder, log):
            log.info(f"  {sid} का सेव किया वीडियो नहीं मिला — इसे फिर से बनाया जाएगा")
            pending.remove(sid)
            save_state(state)
            continue
        sc = folder / "script.json"
        script = json.loads(sc.read_text(encoding="utf-8")) if sc.exists() else \
            json.loads((SCRIPTS / f"{sid}.json").read_text(encoding="utf-8"))
        try:
            kept = store.save_bundle(sid, folder, log)  # it may have come from a run artifact (gone in 7 days)
            record = publish(story, folder, script, folder / "thumbnail.jpg", cfg, state, log, stored=kept)
        except UploadLimit as e:
            log.info(f"⏸  YouTube की upload limit अभी भी पूरी है — बाद में फिर कोशिश होगी ({str(e)[:120]})")
            stop = True
            break
        pending.remove(sid)
        finish(story, record)

    # 2) new videos
    skip = set()
    while not stop and made < want:
        # daily mix (settings "daily_mix", e.g. "SPD"): S = Hariyali Van, P = Pari Nagri series, D = dharmik, B = Dadu Budhiram
        # a festival story goes first when its festival is 0..festival_lead_days away (IST)
        lead = cfg.get("festival_lead_days", 2)
        open_ids = {s["id"] for s in stories if s["id"] not in state["done"] and s["id"] not in pending
                    and s["id"] not in skip}
        fest = [s for s in stories if s.get("festival_date") and s["id"] in open_ids
                and 0 <= (time.mktime(time.strptime(s["festival_date"], "%Y-%m-%d"))
                          - time.mktime(time.strptime(today, "%Y-%m-%d"))) / 86400 <= lead]
        regular = [s for s in stories if not s.get("festival_date")]
        regular = [s for s in regular if not s.get("sample")]  # owner-review samples never go out by themselves
        group = {"S": [s for s in regular if s.get("category") != "D" and not s.get("series")],
                 "P": [s for s in regular if s.get("series") == "pari"],
                 "D": [s for s in regular if s.get("category") == "D"],
                 "B": [s for s in regular if s.get("series") == "dadu"],  # Dadu Budhiram (owner 26 Dec: daily)
                 "T": [s for s in regular if s.get("series") == "tenali"],  # Tenali Rama (owner 28 Dec)
                 "N": [s for s in regular if s.get("series") == "panch"]}  # Panchatantra (owner 28 Dec)
        mix = cfg.get("daily_mix") or "S"
        if "R" in mix:  # owner 28 Dec: one slot rotates day by day between Tenali / Panchatantra / Dadu
            import datetime as _dt
            rot = cfg.get("rotate", "TNB")
            mix = mix.replace("R", rot[_dt.date.fromisoformat(today[:10]).toordinal() % len(rot)])
        # pick the first group in the mix that is still short today. Counting by position alone let a
        # dharmik video left over from yesterday (pending upload) take the Pari slot: 25 Dec made 3 dharmik, 0 Pari.
        def _grp(s):
            return {"pari": "P", "dadu": "B", "tenali": "T", "panch": "N"}.get(s.get("series")) or ("D" if s.get("category") == "D" else "S")
        have = {}
        for sid, rec in state["done"].items():
            if sid in by_id and not by_id[sid].get("festival_date") and str(rec.get("made") or "").startswith(today):
                have[_grp(by_id[sid])] = have.get(_grp(by_id[sid]), 0) + 1
        first = next((k for k in dict.fromkeys(mix) if have.get(k, 0) < mix.count(k)),
                     mix[(done_today + made) % len(mix)])
        pools = [group.get(first, [])] + [group[k] for k in "SPDBTN" if k != first and k in mix]  # others in the mix
        story = fest[0] if fest else next((s for pool in pools for s in pool if s["id"] in open_ids), None)
        if fest:
            log.info(f"🎉 त्योहार की कहानी: {story.get('festival')} ({story['festival_date']})")
        if not story:
            log.info("🎉 सारी कहानियाँ पूरी! data/stories.json में नई जोड़ो।")
            state["backlog"] = 0
            break
        try:
            folder, script, thumb = make_video(story, cfg)
        except QuotaExceeded as e:
            log.info("⏸  Cloudflare की फ्री limit खत्म — बाकी वीडियो अगले शाम वाले run में बनेंगे।")
            log.info(f"   Cloudflare ने कहा: {str(e)[:300]}")
            break
        except Exception as e:  # one broken video (voice/picture service) must not stop the whole day
            import traceback
            log.info(f"❌ {story['id']} नहीं बना: {str(e)[:300]}")
            log.info(traceback.format_exc()[-800:])
            skip.add(story["id"])  # try it again in the next run, go on with the next story now
            if len(skip) >= 2:
                log.info("   दो वीडियो फेल — आज यहीं रोक रहे हैं ताकि Cloudflare की limit बर्बाद न हो।")
                break
            continue
        stored = False
        if not cfg["mock_mode"]:
            import store
            stored = store.save_bundle(story["id"], folder, log)
        try:
            record = publish(story, folder, script, thumb, cfg, state, log, stored=stored)
        except UploadLimit as e:
            log.info("⏸  YouTube की आज की upload limit पूरी — वीडियो सेव है, अगले run में बिना दोबारा बनाए अपलोड होगा।")
            log.info(f"   YouTube ने कहा: {str(e)[:150]}")
            if stored:
                pending.append(story["id"])
            save_state(state)
            break
        finish(story, record)
    compiled_today = False
    if made and state.get("last_compile") != today:  # one long video a day, whichever group has 5 ready
        try:
            import compile as comp
            if comp.ready_group(state, stories) and comp.make(cfg, state, stories, log):
                state["last_compile"] = today
                compiled_today = True
        except Exception as e:
            log.info(f"  Compilation नहीं बना: {str(e)[:200]}")
        save_state(state)
    ist_day = time.gmtime(time.time() + 5.5 * 3600).tm_wday
    if ist_day in cfg.get("quiz_days", [2, 6]) and state.get("last_quiz") != today \
            and not cfg["mock_mode"]:   # 'प्रोफ़ेसर बताओ' quiz (owner 25 Dec: daily, in Hariyali Van's place)
        try:
            make_quiz(cfg, state, "public")
        except UploadLimit:
            log.info("⏸  upload limit — quiz अगले quiz-दिन")
        except Exception as e:
            log.info(f"  Quiz नहीं बना: {str(e)[:200]}")
        save_state(state)
    if made and cfg.get("shorts") and not cfg["mock_mode"]:
        try:  # Shorts still missing for older videos; fewer on a compilation day (YouTube ~10 uploads/day)
            import shorts
            shorts.backfill_shorts(cfg, state, stories, log, limit=1 if compiled_today else 2)
        except Exception as e:
            log.info(f"  पुराने Shorts नहीं बने: {str(e)[:200]}")
        try:  # Instagram/Facebook Reels for videos made before Meta was connected: 2 a day
            import shorts
            shorts.backfill_reels(cfg, state, stories, log, limit=cfg.get("old_reels_per_day", 2))
        except Exception as e:
            log.info(f"  पुरानी Reels नहीं गईं: {str(e)[:200]}")
        save_state(state)
    left = len(stories) - len(state["done"])
    ready = len([s for s in stories if s["id"] not in state["done"] and (SCRIPTS / f"{s['id']}.json").exists()])
    log.info(f"आज बने: {made}  •  लाइन में बाकी: {state.get('backlog', 0)}  •  बाकी कहानियाँ: {left}  •  "
             f"तैयार scripts: {ready}")
    return 0


def make_quiz(cfg, state, privacy, qid=None):
    """Next 'प्रोफ़ेसर बताओ' quiz from data/quiz/ (or qid): make, upload, playlist, record."""
    import quiz
    from youtube import upload
    qid = qid or quiz.next_id(state)
    if not qid:
        log.info("  (data/quiz/ में नया quiz नहीं है)")
        return None
    made = state.setdefault("quizzes", {})
    prev = max(made, key=lambda k: made[k].get("made", ""), default=None) if made else None
    out, thumb, q = quiz.make(qid, cfg, log, prev_id=prev if prev != qid else None)
    pls = (cfg.get("quiz_playlist", "प्रोफ़ेसर बताओ | बच्चों का Quiz | KahaniManch4U"),) if privacy == "public" else ()
    vid = upload(out, thumb, None, q, cfg, state, log, pls, privacy_status=privacy)[0]
    made[qid] = {"video_id": vid, "privacy": privacy, "title": q["yt_title"],
                 "made": time.strftime("%Y-%m-%d %H:%M", time.gmtime(time.time() + 5.5 * 3600))}
    state["last_quiz"] = time.strftime("%Y-%m-%d", time.gmtime(time.time() + 5.5 * 3600))
    save_state(state)
    return vid


def preview(story_id):
    if story_id.startswith("quiz:"):  # 'प्रोफ़ेसर बताओ' sample: made and uploaded PRIVATE
        cfg, state = load_config(), load_state()
        make_quiz(cfg, state, "private", story_id[5:] or None)
        return 0
    if story_id.startswith("anim:"):  # sample with 2.5D animation (owner 24 Dec), not uploaded
        story_id = story_id[5:]
        os.environ["KCS_ANIMATE"] = "1"
    if story_id.startswith("delete:"):  # owner asked to remove a PRIVATE sample; public videos are never touched
        from youtube import service
        vid = story_id[7:]
        yt = service(load_config())
        items = yt.videos().list(part="status,snippet", id=vid).execute().get("items", [])
        if not items or items[0]["status"]["privacyStatus"] != "private":
            log.info(f"❌ {vid}: नहीं मिला या private नहीं है — कुछ नहीं हटाया")
            return 1
        yt.videos().delete(id=vid).execute()
        log.info(f"🗑  हटाया: {vid} ({items[0]['snippet']['title']})")
        return 0
    to_youtube = story_id.startswith("sample:")  # owner review: upload PRIVATE, no playlist (artifacts can be full)
    if to_youtube:
        story_id = story_id[7:]
    cfg = load_config()
    story = next(s for s in load_stories() if s["id"] == story_id)
    folder, script, thumb = make_video(story, cfg)
    if to_youtube:
        from youtube import upload
        state = load_state()
        srt = folder / "captions.srt"
        vid = upload(folder / "final.mp4", thumb, srt if srt.exists() else None, script, cfg, state, log, (),
                     privacy_status="private")[0]
        log.info(f"🔒 Sample (private): https://youtu.be/{vid}")
    return 0


def check():
    state, stories = load_state(), load_stories()
    pending = [s for s in stories if s["id"] not in state["done"]]
    ready = [s["id"] for s in pending if (SCRIPTS / f"{s['id']}.json").exists()]
    print(f"Done: {len(state['done'])}/{len(stories)}  Next: {pending[0]['id'] if pending else '-'}  "
          f"Scripts ready ahead: {len(ready)} {ready[:8]}")
    for name, test in (("Hariyali Van", lambda s: s.get("category") != "D" and not s.get("series")),
                       ("Pari Nagri (series=pari)", lambda s: s.get("series") == "pari"),
                       ("Dharmik", lambda s: s.get("category") == "D")):
        grp = [s for s in pending if test(s) and not s.get("festival_date")]
        rd = [s["id"] for s in grp if (SCRIPTS / f"{s['id']}.json").exists()]
        nxt = [s["id"] for s in grp if s["id"] not in rd][:3]
        print(f"  {name}: {len(rd)} scripts ready {rd[:6]}, next without script: {nxt}, stories left: {len(grp)}")
    today = time.strftime("%Y-%m-%d", time.gmtime(time.time() + 5.5 * 3600))
    soon = [s for s in pending if s.get("festival_date") and today <= s["festival_date"] <= time.strftime(
        "%Y-%m-%d", time.gmtime(time.time() + 5.5 * 3600 + 10 * 86400))]
    for s in soon:
        print(f"Festival soon: {s['id']} {s['festival']} {s['festival_date']} — script "
              f"{'ready' if (SCRIPTS / (s['id'] + '.json')).exists() else 'MISSING'}")
    return 0


def doctor():
    """Check every secret and say clearly, in Hindi, what to fix. Uses almost no free quota."""
    import requests
    from common import cf_token_ok
    cfg, bad = load_config(), 0
    try:
        import tempfile
        import tts
        cast = load_cast()
        with tempfile.TemporaryDirectory() as d:
            tts.narrate('गोलू बोला, "नमस्ते बच्चों!" मीठू ने कहा, "टें-टें!"', Path(d) / "v.mp3", cfg, log,
                        cast=cast, ids=["golu", "mithu"])
        print("✅ character voices (अलग-अलग आवाज़ें) काम कर रही हैं")
    except Exception as e:
        print(f"⚠️  character voice test नहीं चला: {str(e)[:150]}")
    import shorts
    print("✅ Hindi लिखावट (Shorts/thumbnail) ठीक बनेगी" if shorts.can_shape_hindi()
          else "⚠️  Hindi text shaping (libraqm) नहीं मिली — Shorts पर लिखावट नहीं आएगी")
    if not cfg["cf_account_id"]:
        print("❌ CF_ACCOUNT_ID secret खाली है"); bad += 1
    elif len(cfg["cf_account_id"]) != 32:
        print("⚠️  CF_ACCOUNT_ID 32 अक्षर का नहीं लगता — Cloudflare dashboard से Account ID दोबारा कॉपी करें")
    if not cfg["cf_api_token"]:
        print("❌ CF_API_TOKEN secret खाली है"); bad += 1
    else:
        ok = cf_token_ok(cfg["cf_api_token"], cfg["cf_account_id"])
        print({True: "✅ Cloudflare token active है", False: "❌ Cloudflare token गलत/expired है — नया token बनाएँ "
               "(template: Workers AI) और CF_API_TOKEN secret में सिर्फ़ वही पेस्ट करें",
               None: "⚠️  Cloudflare से token जाँच नहीं पाए (network)"}[ok])
        bad += ok is False
        if ok and cfg["cf_account_id"]:
            try:
                r = requests.post(f"https://api.cloudflare.com/client/v4/accounts/{cfg['cf_account_id']}/ai/run/"
                                  f"{cfg['text_model']}", headers={"Authorization": f"Bearer {cfg['cf_api_token']}"},
                                  json={"messages": [{"role": "user", "content": "Say OK"}], "max_tokens": 3},
                                  timeout=60)
                if r.status_code == 200:
                    print("✅ Workers AI चल रहा है (Account ID + token सही)")
                else:
                    print(f"❌ Workers AI ने मना किया ({r.status_code}): {r.text[:200]} — token में 'Workers AI' "
                          "permission और सही Account ID चाहिए"); bad += 1
            except Exception as e:
                print(f"⚠️  Workers AI जाँच नहीं पाए: {e}")
    if not (cfg["yt_client_id"] and cfg["yt_client_secret"] and cfg["yt_refresh_token"]):
        print("❌ YouTube secrets (YT_CLIENT_ID / YT_CLIENT_SECRET / YT_REFRESH_TOKEN) में से कोई खाली है"); bad += 1
    else:
        r = requests.post("https://oauth2.googleapis.com/token", timeout=30, data={
            "client_id": cfg["yt_client_id"], "client_secret": cfg["yt_client_secret"],
            "refresh_token": cfg["yt_refresh_token"], "grant_type": "refresh_token"})
        if r.status_code == 200:
            print("✅ YouTube login (refresh token) सही है")
        else:
            err = r.json().get("error", r.status_code) if r.headers.get("content-type", "").startswith(
                "application/json") else r.status_code
            print(f"❌ YouTube login नहीं हुआ ({err}). invalid_grant = refresh token expire/रद्द (OAuth app 'Testing' "
                  "में हो तो 7 दिन में expire होता है — 'In production' करें और नया token बनाएँ); "
                  "invalid_client = Client ID/Secret गलत"); bad += 1
    import meta
    bad += meta.doctor()
    print("सब ठीक ✅" if not bad else f"{bad} चीज़ें ठीक करनी हैं")
    return 1 if bad else 0


if __name__ == "__main__":
    a = sys.argv[1:]
    cmd = a[0] if a else "run"
    if cmd == "run":
        n = int(a[a.index("--count") + 1]) if "--count" in a else 0
        sys.exit(run(force="--force" in a, count=n))
    if cmd == "preview":
        sys.exit(preview(a[1]))
    if cmd == "oldshorts":
        import shorts
        cfg, state, stories = load_config(), load_state(), load_stories()
        shorts.backfill_shorts(cfg, state, stories, log)
        save_state(state)
        sys.exit(0)
    if cmd == "remake":  # python app/main.py remake s155 s156 [private]  — make these stories again and upload
        import store
        cfg, state, stories = load_config(), load_state(), load_stories()
        by_id = {s["id"]: s for s in stories}
        if "private" in a[1:]:
            cfg["dharmik_privacy"] = "private"
        for sid in [x for x in a[1:] if x in by_id]:
            story = by_id[sid]
            old = state["done"].pop(sid, None)
            if old:
                state.setdefault("replaced", {})[sid] = old
            log.info(f"🔁 दोबारा बना रहे हैं: {sid} {story['title']}")
            try:
                folder, script, thumb = make_video(story, cfg)
            except Exception as e:
                log.info(f"❌ {sid} नहीं बना: {str(e)[:300]}")
                if old:
                    state["done"][sid] = old
                save_state(state)
                continue
            stored = store.save_bundle(sid, folder, log) if not cfg["mock_mode"] else False
            try:
                state["done"][sid] = publish(story, folder, script, thumb, cfg, state, log, stored=stored)
            except UploadLimit as e:  # saved; the next daily run uploads it first
                log.info(f"⏸  YouTube upload limit — {sid} अगले run में अपलोड होगा ({str(e)[:100]})")
                if stored and sid not in state.setdefault("pending_upload", []):
                    state["pending_upload"].append(sid)
            save_state(state)
        sys.exit(0)
    if cmd == "oldreels":
        import shorts
        cfg, state, stories = load_config(), load_state(), load_stories()
        n = int(a[1]) if len(a) > 1 else 5
        shorts.backfill_reels(cfg, state, stories, log, limit=n)
        save_state(state)
        sys.exit(0)
    if cmd == "compile":
        import compile as comp
        cfg, state, stories = load_config(), load_state(), load_stories()
        try:
            if comp.make(cfg, state, stories, log):
                state["last_compile"] = time.strftime("%Y-%m-%d", time.gmtime(time.time() + 5.5 * 3600))
        except UploadLimit as e:
            log.info(f"⏸  YouTube की आज की upload limit पूरी है — compilation बाद में बनेगा ({str(e)[:120]})")
        save_state(state)
        sys.exit(0)
    if cmd == "channel":
        from youtube import set_channel_seo
        set_channel_seo(load_config(), log)
        sys.exit(0)
    if cmd == "check":
        sys.exit(check())
    if cmd == "doctor":
        sys.exit(doctor())
    print(__doc__)
