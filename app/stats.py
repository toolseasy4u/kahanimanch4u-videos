"""Read-only channel report: channel totals, per-video views/likes for everything in state.json,
and (if the token allows it) watch hours from the YouTube Analytics API.
Writes stats/stats.json and a Hinglish summary to the GitHub job summary. Uploads nothing, changes nothing.
Used by the Admin agent's daily morning report."""

import datetime as dt
import json
import os
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))

from google.auth.transport.requests import Request  # noqa: E402
from google.oauth2.credentials import Credentials  # noqa: E402
from googleapiclient.discovery import build  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "stats"
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))


def creds():
    c = Credentials(None, refresh_token=os.environ["YT_REFRESH_TOKEN"],
                    token_uri="https://oauth2.googleapis.com/token",
                    client_id=os.environ["YT_CLIENT_ID"], client_secret=os.environ["YT_CLIENT_SECRET"])
    c.refresh(Request())
    return c


def video_stats(yt, ids):
    out = {}
    ids = [i for i in ids if i]
    for i in range(0, len(ids), 50):
        r = yt.videos().list(part="statistics,status,contentDetails", id=",".join(ids[i:i + 50])).execute()
        for v in r.get("items", []):
            s = v.get("statistics", {})
            out[v["id"]] = {"views": int(s.get("viewCount", 0)), "likes": int(s.get("likeCount", 0)),
                            "comments": int(s.get("commentCount", 0)),
                            "privacy": v.get("status", {}).get("privacyStatus"),
                            "upload_status": v.get("status", {}).get("uploadStatus"),
                            "duration": v.get("contentDetails", {}).get("duration")}
    return out


def analytics(c, today):
    """Watch hours need the yt-analytics.readonly scope. If the token lacks it, say so and carry on."""
    try:
        ya = build("youtubeAnalytics", "v2", credentials=c, cache_discovery=False)
        res = {}
        for label, start in (("last_28_days", today - dt.timedelta(days=28)),
                             ("last_365_days", today - dt.timedelta(days=365)),
                             ("yesterday", today - dt.timedelta(days=1))):
            r = ya.reports().query(ids="channel==MINE", startDate=start.isoformat(),
                                   endDate=today.isoformat(),
                                   metrics="views,estimatedMinutesWatched,subscribersGained").execute()
            row = (r.get("rows") or [[0, 0, 0]])[0]
            res[label] = {"views": int(row[0]), "watch_hours": round(row[1] / 60, 1), "subs_gained": int(row[2])}
        return res, None
    except Exception as e:  # noqa: BLE001
        return None, str(e)[:300]


def main():
    state = json.loads((ROOT / "state.json").read_text(encoding="utf-8"))
    c = creds()
    yt = build("youtube", "v3", credentials=c, cache_discovery=False)
    today = dt.datetime.now(IST).date()

    ch = yt.channels().list(part="statistics,snippet", mine=True).execute()["items"][0]
    cs = ch["statistics"]
    channel = {"title": ch["snippet"]["title"], "subscribers": int(cs.get("subscriberCount", 0)),
               "views": int(cs.get("viewCount", 0)), "videos": int(cs.get("videoCount", 0))}

    done = state.get("done", {})
    comps = state.get("compilations", [])
    ids = [r.get("video_id") for r in done.values()] + [r.get("short_id") for r in done.values()] \
        + [x.get("video_id") for x in comps]
    vs = video_stats(yt, ids)

    stories = []
    for sid, r in done.items():
        v = vs.get(r.get("video_id"), {})
        s = vs.get(r.get("short_id"), {})
        is_d = r.get("category") == "D"
        stories.append({"id": sid, "title": r.get("title"), "made": r.get("made"), "category": r.get("category"),
                        "video_id": r.get("video_id"), "video_privacy": v.get("privacy") or r.get("privacy"),
                        "video_views": v.get("views"), "video_likes": v.get("likes"),
                        "thumb_ok": r.get("thumb_ok"), "playlists_ok": r.get("playlists_ok"),
                        "short_expected": not is_d, "short_id": r.get("short_id"),
                        "short_views": s.get("views"), "short_privacy": s.get("privacy")})
    compilations = [{"made": x.get("made"), "ids": x.get("ids"), "minutes": x.get("minutes"),
                     "video_id": x.get("video_id"), "privacy": vs.get(x.get("video_id"), {}).get("privacy"),
                     "views": vs.get(x.get("video_id"), {}).get("views")} for x in comps]

    watch, watch_error = analytics(c, today)
    report = {"generated_ist": dt.datetime.now(IST).isoformat(timespec="minutes"), "channel": channel,
              "watch": watch, "watch_error": watch_error, "last_success": state.get("last_success"),
              "last_compile": state.get("last_compile"), "stories": stories, "compilations": compilations}

    OUT.mkdir(exist_ok=True)
    (OUT / "stats.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    y = (today - dt.timedelta(days=1)).isoformat()
    made_y = [s for s in stories if s["made"] == y]
    lines = [f"## 📺 {channel['title']} — {today}",
             f"Subscribers **{channel['subscribers']}** · Total views **{channel['views']}** · Videos **{channel['videos']}**"]
    if watch:
        w = watch["last_28_days"]
        lines.append(f"Watch hours (28 din): **{w['watch_hours']}** · Views (28 din): {w['views']} · "
                     f"Kal: {watch['yesterday']['views']} views, {watch['yesterday']['watch_hours']} hrs · "
                     f"Saal bhar: {watch['last_365_days']['watch_hours']} hrs (YPP ko 4000 chahiye)")
    else:
        lines.append(f"Watch hours: token mein Analytics permission nahi — {watch_error}")
    lines.append(f"\n### Kal ({y}) bane: {len(made_y)}")
    for s in made_y:
        short = "—" if not s["short_expected"] else ("✅" if s["short_id"] else "❌ Short nahi bana")
        lines.append(f"- {s['title']} · video {s['video_privacy']} · views {s['video_views']} · "
                     f"thumb {'✅' if s['thumb_ok'] else '❌'} · short {short}")
    if compilations:
        c0 = compilations[-1]
        lines.append(f"\n### Last weekly compilation: {c0['made']} · {c0['minutes']} min · {c0['privacy']} · views {c0['views']}")
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    text = "\n".join(lines)
    print(text)
    if summary:
        with open(summary, "a", encoding="utf-8") as f:
            f.write(text + "\n")


if __name__ == "__main__":
    main()
