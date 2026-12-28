"""Upload a finished explainer video to YouTube as PRIVATE (owner checks it, then makes it public).
python explainers/upload.py output/explainer_fan
Uses the same YouTube secrets as the story workflow; does not touch state.json.
"""
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "app"))
import youtube  # noqa: E402

PLAYLIST = "Knowledge for Kids"


def main(out):
    out = Path(out)
    meta = json.loads((out / "meta.json").read_text(encoding="utf-8"))
    cfg = {"yt_client_id": os.environ.get("YT_CLIENT_ID", ""), "yt_client_secret": os.environ.get("YT_CLIENT_SECRET", ""),
           "yt_refresh_token": os.environ.get("YT_REFRESH_TOKEN", "")}
    from googleapiclient.http import MediaFileUpload
    yt = youtube.service(cfg)
    body = {"snippet": {"title": meta["yt_title"][:100], "description": meta["yt_description"][:4900],
                        "tags": meta.get("yt_tags", [])[:20], "categoryId": "27",
                        "defaultLanguage": "hi", "defaultAudioLanguage": "hi"},
            "status": {"privacyStatus": "private", "selfDeclaredMadeForKids": True, "embeddable": True}}
    req = yt.videos().insert(part="snippet,status", body=body,
                             media_body=MediaFileUpload(str(out / "final.mp4"), chunksize=8 * 1024 * 1024,
                                                        resumable=True, mimetype="video/mp4"))
    resp = None
    while resp is None:
        status, resp = req.next_chunk()
        if status:
            print(f"upload {int(status.progress() * 100)}%")
    vid = resp["id"]
    print(f"UPLOADED (private): https://youtu.be/{vid}")
    for what, fn in [
        ("thumbnail", lambda: yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(
            str(out / "thumbnail.jpg"), mimetype="image/jpeg")).execute()),
        ("captions", lambda: yt.captions().insert(part="snippet", body={"snippet": {
            "videoId": vid, "language": "hi", "name": "हिंदी"}}, media_body=MediaFileUpload(
            str(out / "captions.srt"), mimetype="application/octet-stream")).execute()),
    ]:
        try:
            fn()
            print(f"{what} ok")
        except Exception as e:  # noqa: BLE001
            print(f"{what} failed: {str(e)[:200]}")
    try:
        pid = None
        for page in [yt.playlists().list(part="snippet", mine=True, maxResults=50).execute()]:
            for p in page.get("items", []):
                if p["snippet"]["title"] == PLAYLIST:
                    pid = p["id"]
        if not pid:
            pid = yt.playlists().insert(part="snippet,status", body={"snippet": {"title": PLAYLIST, "defaultLanguage": "hi",
                "description": "Knowledge for Kids — बच्चों के लिए 3D में आसान विज्ञान: चीज़ें कैसे काम करती हैं। KahaniManch4U"},
                "status": {"privacyStatus": "public"}}).execute()["id"]
            import time
            time.sleep(8)
        yt.playlistItems().insert(part="snippet", body={"snippet": {"playlistId": pid, "resourceId": {
            "kind": "youtube#video", "videoId": vid}}}).execute()
        print("playlist ok")
    except Exception as e:  # noqa: BLE001
        print(f"playlist failed: {str(e)[:200]}")
    (out / "uploaded.txt").write_text(f"https://youtu.be/{vid}\n")
    if os.environ.get("MAKE_PUBLIC") == "true":
        (out / "privacy.txt").write_text(publish(vid) or "private")




def publish(video_id):
    """Make an uploaded explainer PUBLIC and make sure it is in the playlist."""
    cfg = {"yt_client_id": os.environ.get("YT_CLIENT_ID", ""), "yt_client_secret": os.environ.get("YT_CLIENT_SECRET", ""),
           "yt_refresh_token": os.environ.get("YT_REFRESH_TOKEN", "")}
    yt = youtube.service(cfg)
    v = yt.videos().list(part="status", id=video_id).execute()["items"][0]
    st = v["status"]
    st["privacyStatus"] = "public"
    r = yt.videos().update(part="status", body={"id": video_id, "status": {
        "privacyStatus": "public", "selfDeclaredMadeForKids": True, "embeddable": True,
        "license": st.get("license", "youtube")}}).execute()
    print("privacy now:", r["status"]["privacyStatus"])
    return r["status"]["privacyStatus"]
    pid = None
    for p in yt.playlists().list(part="snippet", mine=True, maxResults=50).execute().get("items", []):
        if p["snippet"]["title"] == PLAYLIST:
            pid = p["id"]
    if not pid:
        print("playlist not found")
        return r["status"]["privacyStatus"]
    items = yt.playlistItems().list(part="snippet", playlistId=pid, maxResults=50).execute().get("items", [])
    if any(i["snippet"]["resourceId"].get("videoId") == video_id for i in items):
        print("already in playlist", PLAYLIST)
    else:
        import time
        time.sleep(3)
        yt.playlistItems().insert(part="snippet", body={"snippet": {"playlistId": pid, "resourceId": {
            "kind": "youtube#video", "videoId": video_id}}}).execute()
        print("added to playlist", PLAYLIST)
    return r["status"]["privacyStatus"]


if __name__ == "__main__":
    if sys.argv[1] == "--publish":
        publish(sys.argv[2])
    else:
        main(sys.argv[1])
