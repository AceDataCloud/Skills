"""No connected accounts or outbound calls."""

import importlib.util
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import MagicMock, patch

import yaml

ROOT = Path(__file__).parents[1] / "skills"


def script(slug, name="distribute"):
    spec = importlib.util.spec_from_file_location(
        slug, ROOT / slug / "scripts" / (name + ".py")
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class DistributionTests(unittest.TestCase):
    def test_browser_methods(self):
        for slug, provider, origin in [
            ("weibo", "weibo/weibo", "https://weibo.com"),
            (
                "wechat-official-account",
                "wechat/official-account",
                "https://mp.weixin.qq.com",
            ),
            ("douyin", "douyin/douyin", "https://creator.douyin.com"),
        ]:
            text = (ROOT / slug / "SKILL.md").read_text()
            data = yaml.safe_load(text.split("---\n")[1])
            settings = data["execution"]["browser"]
            self.assertEqual(settings["provider"], provider)
            self.assertEqual(settings["origins"], [origin])
            self.assertIn("browser.upload", data["allowed_tools"])
            if slug == "douyin":
                self.assertNotIn("Bash", data["allowed_tools"])
            else:
                self.assertIn("Bash", data["allowed_tools"])
                self.assertEqual(data["name"], slug)
                self.assertTrue((ROOT / slug / "scripts/distribute.py").exists())
                self.assertIn("browser.upload.resources", settings["instructions"])
                self.assertIn("prepare_distribution", text)
                self.assertTrue(
                    all(
                        "Bash" not in op["allowed_tools"]
                        for op in settings["operations"].values()
                    )
                )
            self.assertIn("MP4", text)
            for op in settings["operations"].values():
                if "browser.click" in op["allowed_tools"]:
                    self.assertEqual(op["minimum_action_class"], "protected.publish")

    def test_facebook_album(self):
        s = MagicMock()
        s.request.return_value.json.side_effect = [
            {"id": "1", "category": "Page"},
            {"id": "11"},
            {"id": "22"},
            {"id": "1_9"},
            {"is_published": True, "permalink_url": "https://www.facebook.com/posts/9"},
        ]
        plan = {
            "media": [{"url": "a"}, {"url": "b"}],
            "caption": "text",
            "format": "image",
        }
        r = script("facebook").publish(plan, s, "test", "1")
        self.assertEqual(r["status"], "published")
        self.assertEqual(
            s.request.call_args_list[1].kwargs["data"]["published"], "false"
        )
        self.assertIn(
            "22", s.request.call_args_list[3].kwargs["data"]["attached_media[1]"]
        )

    def test_reel_stops_on_untrusted_transfer(self):
        s = MagicMock()
        s.request.return_value.json.side_effect = [
            {"id": "1", "category": "Page"},
            {"upload_url": "https://example.org/video", "video_id": "9"},
        ]
        with self.assertRaises(ValueError):
            script("facebook").publish(
                {"format": "reel", "caption": "body", "media": []}, s, "test"
            )
        s.post.assert_not_called()

    def test_facebook_pending_reel_not_delivered(self):
        s = MagicMock()
        s.request.return_value.json.side_effect = [
            {"id": "1", "category": "Page"},
            {"upload_url": "https://rupload.facebook.com/video", "video_id": "9"},
            {"success": True},
            *([{"status": {"video_status": "processing"}}] * 5),
        ]
        s.post.return_value.json.return_value = {"success": True}
        plan = {
            "media": [{"url": "clip"}],
            "title": "title",
            "format": "reel",
            "caption": "body",
        }
        self.assertEqual(
            script("facebook").publish(plan, s, "test", delay=lambda _: None)["status"],
            "pending",
        )
        self.assertEqual(s.post.call_count, 1)

    def test_weibo_oauth_and_no_cookie_fallback(self):
        s = MagicMock()
        with (
            tempfile.NamedTemporaryFile() as m,
            patch.dict(os.environ, WEIBO_ACCESS_TOKEN="test"),
        ):
            plan = {
                "media": [{"path": m.name, "mime": "image/jpeg"}],
                "format": "image",
                "caption": "body",
            }
            s.post.return_value.json.return_value = {"id": 3}
            s.get.return_value.json.return_value = {
                "id": 3,
                "original_pic": "p",
                "user": {"id": 2},
                "mblogid": "x",
            }
            self.assertEqual(
                script("weibo").publish(plan, s)["url"], "https://weibo.com/2/x"
            )
            self.assertEqual(s.post.call_args.kwargs["data"]["access_token"], "test")
            plan["format"] = "video"
            self.assertEqual(script("weibo").publish(plan, s)["status"], "failed")
            self.assertEqual(s.post.call_count, 1)

    def test_wechat_no_broadcast(self):
        s = MagicMock()
        s.post.return_value.json.side_effect = [
            {"access_token": "test"},
            {"media_id": "cover"},
            {"url": "photo"},
            {"media_id": "draft"},
            {"publish_id": "job"},
            {"publish_status": 1},
            {
                "publish_status": 0,
                "article_detail": {
                    "item": [{"article_url": "https://mp.weixin.qq.com/s/article"}]
                },
            },
        ]
        with (
            tempfile.NamedTemporaryFile() as m,
            patch.dict(os.environ, WECHAT_APP_ID="app", WECHAT_APP_SECRET="test"),
        ):
            plan = {
                "media": [{"path": m.name, "mime": "image/jpeg"}],
                "title": "test",
                "caption": "<data>",
            }
            r = script("wechat-official-account").publish(plan, s, delay=lambda _: None)
            self.assertEqual(r["status"], "published")
            self.assertIn(b"&lt;data&gt;", s.post.call_args_list[3].kwargs["data"])
            self.assertFalse(
                any("mass/" in call.args[0] for call in s.post.call_args_list)
            )

    def test_oauth_cli_preview_never_reads_cookies_or_posts(self):
        import sys
        import io
        from contextlib import redirect_stdout

        module = script("weibo", "weibo")
        module.ARGV = ["post", "--content", "hello"]
        module.CONFIRM = False
        requests = MagicMock()
        with (
            patch.dict(sys.modules, requests=requests),
            patch.dict(os.environ, WEIBO_ACCESS_TOKEN="test"),
        ):
            with redirect_stdout(io.StringIO()) as output:
                module.main()
            self.assertIn("dry_run", output.getvalue())
            requests.post.assert_not_called()
            requests.get.assert_not_called()

    def test_x_multiple_assets_are_uploaded_in_order(self):
        import sys
        import asyncio
        from unittest.mock import AsyncMock

        cli = MagicMock()
        cli._upload_media = AsyncMock(return_value=["1", "2"])
        post = MagicMock(id="3", media=["1", "2"])
        client = cli.make_client.return_value
        client.create_tweet = AsyncMock(return_value=post)
        client.get_tweets_by_ids = AsyncMock(return_value=[post])
        cli.fmt_tweet.return_value = {"url": "https://x.com/author/status/3"}
        plan = {"caption": "hello", "media": [{"path": "/1"}, {"path": "/2"}]}
        with patch.dict(sys.modules, x=cli):
            result = asyncio.run(script("x").publish(plan))
        cli._upload_media.assert_awaited_once_with(client, "/1,/2")
        client.create_tweet.assert_awaited_once_with(text="hello", media_ids=["1", "2"])
        self.assertEqual(result["status"], "published")
