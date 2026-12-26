"""Run the existing X client with local copies of the approved assets."""

import asyncio
import json
import sys


async def publish(plan):
    import x

    client = x.make_client()
    ids = await x._upload_media(
        client, ",".join(item["path"] for item in plan["media"])
    )
    result = await client.create_tweet(text=plan["caption"], media_ids=ids)
    tid = str(result.id)
    try:
        observed = (await client.get_tweets_by_ids([tid]))[0]
        post = x.fmt_tweet(observed)
        if (
            str(observed.id) == tid
            and post["url"]
            and len(observed.media or []) == len(ids)
        ):
            return {"status": "published", "url": post["url"], "id": tid}
    except Exception:
        pass
    return {"status": "unknown", "id": tid}


if __name__ == "__main__":
    if sys.argv[1:] != ["--confirm"]:
        raise SystemExit("Explicit confirmation required")
    print(json.dumps(asyncio.run(publish(json.load(sys.stdin)))))
