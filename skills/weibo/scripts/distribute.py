"""Single-photo posts for authorized Weibo apps. Album/video use the separate browser method."""

import json
import os
import sys


def publish(plan, session):
    if plan["format"] != "image" or len(plan["media"]) != 1:
        return {"status": "failed", "reason": "unavailable"}
    token = os.environ["WEIBO_ACCESS_TOKEN"]
    media = plan["media"][0]
    with open(media["path"], "rb") as stream:
        response = session.post(
            "https://api.weibo.com/2/statuses/upload.json",
            data={"access_token": token, "status": plan["caption"]},
            files={"pic": (os.path.basename(stream.name), stream, media["mime"])},
            timeout=30,
            allow_redirects=False,
        )
    item = response.json()
    if item.get("error_code") and response.status_code < 500:
        return {"status": "failed", "reason": "rejected"}
    post_id = str(item["id"])
    try:
        read = session.get(
            "https://api.weibo.com/2/statuses/show.json",
            params={"access_token": token, "id": post_id},
            timeout=12,
            allow_redirects=False,
        ).json()
        if (
            str(read["id"]) == post_id
            and read.get("original_pic")
            and read.get("mblogid")
        ):
            return {
                "status": "published",
                "id": post_id,
                "url": "https://weibo.com/%s/%s"
                % (read["user"]["id"], read["mblogid"]),
            }
    except Exception:
        pass
    return {"status": "unknown", "id": post_id}


if __name__ == "__main__":
    import requests

    if sys.argv[1:] != ["--confirm"]:
        raise SystemExit("Explicit confirmation required")
    print(json.dumps(publish(json.load(sys.stdin), requests.Session())))
