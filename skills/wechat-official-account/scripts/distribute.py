"""Create and publish one article without sending a subscriber broadcast."""

import html
import json
import os
import sys
import time
from contextlib import ExitStack


def publish(plan, session, delay=time.sleep):
    def api(path, **kwargs):
        res = session.post(
            "https://api.weixin.qq.com/cgi-bin/" + path,
            timeout=15,
            allow_redirects=False,
            **kwargs,
        )
        res.raise_for_status()
        body = res.json()
        if body.get("errcode"):
            raise ValueError("WeChat rejected the operation")
        return body

    token = api(
        "stable_token",
        json={
            "grant_type": "client_credential",
            "appid": os.environ["WECHAT_APP_ID"],
            "secret": os.environ["WECHAT_APP_SECRET"],
            "force_refresh": False,
        },
    )["access_token"]
    params = {"access_token": token}
    with ExitStack() as stack:

        def file(m):
            return {
                "media": (
                    os.path.basename(m["path"]),
                    stack.enter_context(open(m["path"], "rb")),
                    m["mime"],
                )
            }

        thumb = api(
            "material/add_material",
            params={**params, "type": "image"},
            files=file(plan["media"][0]),
        )["media_id"]
        images = [
            api("media/uploadimg", params=params, files=file(m))["url"]
            for m in plan["media"]
        ]
    content = "<p>" + html.escape(plan["caption"]).replace("\n", "<br>") + "</p>"
    content += "".join(
        '<p><img src="' + html.escape(url, quote=True) + '"></p>' for url in images
    )
    article = {
        "article_type": "news",
        "title": plan["title"],
        "content": content,
        "thumb_media_id": thumb,
    }
    draft = api(
        "draft/add",
        params=params,
        data=json.dumps({"articles": [article]}, ensure_ascii=False).encode(),
    )["media_id"]
    publish_id = api("freepublish/submit", params=params, json={"media_id": draft})[
        "publish_id"
    ]
    try:
        for _ in range(7):
            delay(3)
            result = api(
                "freepublish/get", params=params, json={"publish_id": publish_id}
            )
            if result["publish_status"] == 0:
                return {
                    "status": "published",
                    "id": publish_id,
                    "url": result["article_detail"]["item"][0]["article_url"],
                }
            if result["publish_status"] != 1:
                return {"status": "failed", "reason": "rejected", "id": publish_id}
    except Exception:
        return {"status": "unknown", "id": publish_id}
    return {"status": "pending", "id": publish_id}


if __name__ == "__main__":
    import requests

    if sys.argv[1:] != ["--confirm"]:
        raise SystemExit("Explicit confirmation required")
    print(json.dumps(publish(json.load(sys.stdin), requests.Session())))
