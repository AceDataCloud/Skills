"""Publish one confirmed Page post. The Studio executor supplies validated CDN snapshots."""

import json
import os
import sys
import time
from urllib.parse import urlsplit

GRAPH = "https://graph.facebook.com/v24.0"


def publish(plan, session, token, page_id=None, delay=time.sleep):
    def call(path, data=None, params=None):
        r = session.request(
            "GET" if data is None else "POST",
            GRAPH + "/" + path,
            headers={"Authorization": "Bearer " + token},
            params=params,
            data=data,
            timeout=20,
            allow_redirects=False,
        )
        r.raise_for_status()
        body = r.json()
        if body.get("error"):
            raise ValueError("Graph rejected the operation")
        return body

    # A user token, ambiguous managed Page or superseded binding must not publish.
    page = call("me", params={"fields": "id,name,category"})
    if (
        not page.get("category")
        or not page["id"].isdigit()
        or (page_id and page_id != page["id"])
    ):
        return {"status": "failed", "reason": "account_changed"}
    prefix = page["id"] + "/"
    media = plan["media"]
    caption = plan["caption"]
    if plan["format"] == "image":
        data = {"message": caption}
        for index, source in enumerate(media):
            photo = call(
                prefix + "photos", {"published": "false", "url": source["url"]}
            )
            data[f"attached_media[{index}]"] = json.dumps({"media_fbid": photo["id"]})
        result = call(prefix + "feed", data)
        post_id = result["id"]
    elif plan["format"] == "reel":
        transfer = call(prefix + "video_reels", {"upload_phase": "start"})
        endpoint = urlsplit(transfer["upload_url"])
        if endpoint.scheme != "https" or endpoint.netloc != "rupload.facebook.com":
            raise ValueError("Unexpected upload origin")
        post_id = transfer["video_id"]
        response = session.post(
            transfer["upload_url"],
            headers={"Authorization": "OAuth " + token, "file_url": media[0]["url"]},
            allow_redirects=False,
            timeout=30,
        )
        response.raise_for_status()
        if not response.json().get("success"):
            return {"status": "failed", "reason": "media_error"}
        finish = call(
            prefix + "video_reels",
            {
                "upload_phase": "finish",
                "video_state": "PUBLISHED",
                "video_id": post_id,
                "description": caption,
                "title": plan["title"],
            },
        )
        if not finish.get("success"):
            return {"status": "unknown", "id": post_id}
    else:
        post_id = call(
            prefix + "videos",
            {
                "file_url": media[0]["url"],
                "title": plan["title"],
                "description": caption,
                "published": "true",
            },
        )["id"]
    video = plan["format"] != "image"
    try:
        for attempt in range(5):
            if attempt:
                delay(3)
            read = call(
                str(post_id),
                params={
                    "fields": "permalink_url,status"
                    if video
                    else "permalink_url,is_published"
                },
            )
            status = read.get("status", {})
            if status.get("video_status") == "error":
                return {"status": "failed", "reason": "rejected", "id": post_id}
            url = read.get("permalink_url")
            published = (
                (
                    status.get("video_status") == "ready"
                    and status.get("publishing_phase", {}).get("status") == "complete"
                )
                if video
                else read.get("is_published")
            )
            if published and url:
                return {
                    "status": "published",
                    "url": "https://www.facebook.com" + url
                    if url.startswith("/")
                    else url,
                    "id": post_id,
                }
    except Exception:
        return {"status": "unknown", "id": post_id}
    return {"status": "pending", "id": post_id}


if __name__ == "__main__":
    import requests

    if sys.argv[1:] != ["--confirm"]:
        raise SystemExit("Explicit confirmation required")
    print(
        json.dumps(
            publish(
                json.load(sys.stdin),
                requests.Session(),
                os.environ["FACEBOOK_ACCESS_TOKEN"],
                os.environ.get("FACEBOOK_PAGE_ID"),
            )
        )
    )
