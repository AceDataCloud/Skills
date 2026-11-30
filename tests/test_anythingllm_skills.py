"""Exercise independently installed AnythingLLM native skills."""

import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlsplit


ROOT = Path(__file__).resolve().parents[1] / "platforms" / "anythingllm"
SKILLS = ROOT / "skills"


class AnythingLLMSkillTests(unittest.TestCase):
    def test_native_manifests_use_separate_identities_and_password_settings(self):
        expected = {
            "acedatacloud-google-search": "Google Search",
            "acedatacloud-suno": "Suno",
            "acedatacloud-gpt-image": "GPT Image",
            "acedatacloud-ace-music": "ACE Music",
            "acedatacloud-nano-banana": "Nano Banana",
            "acedatacloud-seedance": "Seedance",
            "acedatacloud-veo": "Veo",
            "acedatacloud-happyhorse": "HappyHorse",
            "acedatacloud-seedream": "Seedream",
            "acedatacloud-wan": "Wan",
        }
        self.assertEqual({folder.name for folder in SKILLS.iterdir()}, set(expected))
        for name, title in expected.items():
            with self.subTest(skill=name):
                folder = SKILLS / name
                manifest = json.loads((folder / "plugin.json").read_text())
                self.assertEqual(manifest["hubId"], name)
                self.assertEqual(manifest["name"], title)
                self.assertEqual(manifest["schema"], "skill-1.0.0")
                self.assertEqual(manifest["license"], "Apache-2.0")
                self.assertFalse(manifest["active"])
                self.assertTrue(manifest["imported"])
                setup = manifest["setup_args"]["ACEDATACLOUD_API_TOKEN"]
                self.assertTrue(setup["required"])
                self.assertEqual(setup["input"]["type"], "password")
                self.assertNotIn("value", setup)
                self.assertEqual(manifest["entrypoint"]["file"], "handler.js")
                params = manifest["entrypoint"]["params"]
                for example in manifest["examples"]:
                    self.assertLessEqual(json.loads(example["call"]).keys(), params.keys())
                self.assertEqual({p.name for p in folder.iterdir()}, {"handler.js", "plugin.json", "README.md", "LICENSE.txt"})

    def test_hub_and_github_acquisition_links_use_separate_attribution(self):
        docs = [(ROOT / "README.md", "github")]
        docs.extend((path, "anythingllm") for path in SKILLS.glob("*/README.md"))
        for doc, source in docs:
            with self.subTest(file=doc):
                text = doc.read_text()
                urls = re.findall(r"https://platform\.acedata\.cloud/[^)\s]+", text)
                self.assertTrue(urls)
                for url in urls:
                    query = parse_qs(urlsplit(url).query)
                    self.assertEqual(query["utm_source"], [source])
                    self.assertEqual(query["utm_medium"], ["referral"])
                    self.assertEqual(query["utm_campaign"], ["evergreen"])
                    self.assertNotIn("token", query)
                if source == "anythingllm":
                    self.assertRegex(text, r"!\[[^\]]+\]\(https://[^)]+\.(?:png|jpe?g)\)")

    def test_media_bundles_match_author_sources(self):
        build = ROOT.parent.parent / "scripts" / "build_anythingllm_media.py"
        subprocess.run([sys.executable, str(build), "--check"], check=True, timeout=15)

    @unittest.skipUnless(shutil.which("node"), "Node.js is required to exercise the JavaScript handlers")
    def test_handlers_use_one_scoped_request_and_preserve_task_state(self):
        with tempfile.TemporaryDirectory() as temp:
            temp = Path(temp)
            for path in SKILLS.glob("*/handler.js"):
                shutil.copyfile(path, temp / f"{path.parent.name}.cjs")
            subprocess.run(["node", "-e", NODE_CASES], cwd=temp, check=True, timeout=30)
            subprocess.run(["node", "-e", MEDIA_CASES], cwd=temp, check=True, timeout=30)


NODE_CASES = r"""
const assert = require('node:assert/strict');
const google = require('./acedatacloud-google-search.cjs').runtime.handler;
const suno = require('./acedatacloud-suno.cjs').runtime.handler;
const context = {runtimeArgs: {ACEDATACLOUD_API_TOKEN: 'offline-fixture'}};
const taskId = '00000000-0000-4000-8000-000000000001';
const requests = [];
let data, status = 200;
global.fetch = async (url, options) => {
  requests.push([url, JSON.parse(options.body), options]);
  return new Response(JSON.stringify(data), {status});
};

async function run() {
  assert.ok(JSON.parse(await google.call(context, {query: ' '})).error);
  assert.ok(JSON.parse(await google.call({}, {query: 'anything'})).error);
  assert.ok(JSON.parse(await suno.call(context, {task_id: 'not-an-id'})).error);
  assert.equal(requests.length, 0);
  data = {organic: [
    {title: 'Official guide', link: 'https://example.test/guide', snippet: 'Guide'},
    {title: 'Bad scheme', link: 'javascript:example'},
  ]};
  assert.deepEqual(JSON.parse(await google.call(context, {query: ' docs ', country: 'JP', language: 'ja'})), {
    query: 'docs', results: [{title: 'Official guide', link: 'https://example.test/guide', snippet: 'Guide'}],
  });
  assert.deepEqual(requests[0].slice(0, 2), ['https://api.acedata.cloud/serp/google', {
    query: 'docs', type: 'search', country: 'jp', language: 'ja', number: 5,
  }]);
  status = 429;
  data = {error: 'offline-fixture'};
  const rateLimited = await google.call(context, {query: 'docs'});
  assert.match(rateLimited, /HTTP 429/);
  assert.ok(!rateLimited.includes('offline-fixture'));
  assert.equal(requests.length, 2);

  status = 200;
  data = {id: taskId, started_at: 1700000000, response: {success: true, data: [{audio_url: 'https://example.test/partial.mp3'}]}};
  assert.deepEqual(JSON.parse(await suno.call(context, {task_id: taskId})), {task_id: taskId, status: 'running'});
  assert.deepEqual(requests[2].slice(0, 2), ['https://api.acedata.cloud/suno/tasks', {id: taskId, action: 'retrieve'}]);
  data = {id: taskId, finished_at: 1700000001, response: JSON.stringify({success: true, task_id: taskId,
    data: [{id: 'track-id', title: 'Title', audio_url: 'https://example.test/audio.mp3', private: 'omit'}]})};
  assert.deepEqual(JSON.parse(await suno.call(context, {task_id: taskId})), {task_id: taskId, status: 'succeeded',
    outputs: [{id: 'track-id', title: 'Title', audio_url: 'https://example.test/audio.mp3'}]});
  data = {id: taskId, finished_at: 1700000001, response: {success: false, error: 'private upstream response'}};
  assert.deepEqual(JSON.parse(await suno.call(context, {task_id: taskId})), {task_id: taskId, status: 'failed'});
  data = {id: '00000000-0000-4000-8000-000000000002'};
  assert.match(JSON.parse(await suno.call(context, {task_id: taskId})).error, /different task/);
  assert.equal(requests.length, 6);
  assert.ok(requests.every(([, , request]) => request.method === 'POST' && request.redirect === 'error' &&
    request.headers.Authorization === 'Bearer offline-fixture' && request.signal instanceof AbortSignal));
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
"""


MEDIA_CASES = r"""
const assert = require('node:assert/strict');
const names = ['gpt-image', 'ace-music', 'nano-banana', 'seedance', 'veo', 'happyhorse', 'seedream', 'wan'];
const runtime = Object.fromEntries(names.map(name => [name, require(`./acedatacloud-${name}.cjs`).runtime.handler]));
let approved = true;
const context = {runtimeArgs: {ACEDATACLOUD_API_TOKEN: 'offline-fixture'},
  super: {requestToolApproval: async () => ({approved})},
  requestToolApproval: async () => ({approved})};
const task_id = '00000000-0000-4000-8000-000000000001';
const assets = 'https://example.test/media';
const calls = [];
let response;
global.fetch = async (url, options) => {
  calls.push([url, JSON.parse(options.body), options]);
  return new Response(JSON.stringify(response));
};
const invoke = async (name, args) => JSON.parse(await runtime[name].call(context, args));
async function run() {
  const starts = [
    ['gpt-image', 'generate', '/openai/images/generations', {model: 'gpt-image-2.6', prompt: 'fixture'}],
    ['ace-music', 'audio', '/acemusic/audios', {action: 'generate', model: 'acemusic-v1.1', prompt: 'fixture'}],
    ['nano-banana', 'edit', '/nano-banana/images', {model: 'nano-banana', prompt: 'fixture', image_urls: [assets]}],
    ['seedance', 'generate', '/seedance/videos', {model: 'doubao-seedance-2-0-260128', content: [{type: 'text', text: 'fixture'}]}],
    ['veo', 'video', '/veo/videos', {action: 'text2video', model: 'veo31', prompt: 'fixture'}],
    ['happyhorse', 'edit_video', '/happyhorse/videos', {model: 'happyhorse-1.0-video-edit', prompt: 'fixture', video_url: assets}],
    ['seedream', 'edit', '/seedream/images', {model: 'doubao-seedream-5-5-261028', prompt: 'fixture', image: assets}],
    ['wan', 'video', '/wan/videos', {model: 'wan3.0-video', prompt: 'fixture', media: [{type: 'reference_image', url: assets}]}],
  ];
  for (const [name, operation, path, body] of starts) {
    const request_json = JSON.stringify(body);
    const before = calls.length;
    assert.match((await invoke(name, {operation, request_json, confirm_paid: 'true'})).error, /confirm_paid/);
    assert.equal(calls.length, before);
    response = {task_id, success: true};
    assert.deepEqual(await invoke(name, {operation, request_json, confirm_paid: true}), {task_id, status: 'submitted'});
    assert.equal(calls.length, before + 1);
    assert.equal(calls.at(-1)[0], `https://api.acedata.cloud${path}`);
    assert.equal(calls.at(-1)[1].async, true);
    if (name === 'happyhorse') assert.equal(calls.at(-1)[1].action, 'video_edit');
    assert.equal(calls.at(-1)[2].headers.Authorization, 'Bearer offline-fixture');
  }
  const before = calls.length;
  approved = false;
  assert.match((await invoke('veo', {operation: 'video', request_json: '{"action":"get1080p","video_id":"fixture"}', confirm_paid: true})).error, /did not approve/);
  const noApprovalChannel = {...context, super: {}};
  assert.match(JSON.parse(await runtime.veo.call(noApprovalChannel, {operation: 'video', request_json: '{"action":"get1080p","video_id":"fixture"}', confirm_paid: true})).error, /interactive tool approval/);
  approved = true;
  assert.match((await invoke('gpt-image', {operation: 'generate', request_json: '{"model":"gpt-4.1","prompt":"fixture"}', confirm_paid: true})).error, /GPT Image model/);
  assert.match((await invoke('gpt-image', {operation: 'generate', request_json: '{"model":"gpt-image-2.6","prompt":"fixture","response_format":"b64_json"}', confirm_paid: true})).error, /url response format/);
  assert.match((await invoke('ace-music', {operation: 'list_references', request_json: '{"action":"upload"}'})).error, /outside this operation/);
  assert.match((await invoke('seedream', {operation: 'generate', request_json: '{"model":"doubao-seedream-5-5-261028","prompt":"fixture","stream":true}', confirm_paid: true})).error, /outside this operation/);
  assert.equal(calls.length, before);
  response = {data: {items: [{asset_id: 'fixture-asset', type: 'midi'}]}};
  assert.deepEqual(await invoke('ace-music', {operation: 'list_references', request_json: '{"page":1}'}),
    {status: 'succeeded', outputs: [{asset_id: 'fixture-asset', type: 'midi'}]});
  assert.deepEqual(calls.at(-1).slice(0, 2), ['https://api.acedata.cloud/acemusic/assets', {page: 1, action: 'retrieve'}]);
  response = {id: task_id, finished_at: 1700000001, request: {model: 'gpt-image-2.6'}, response: {task_id, success: true, data: [{url: assets}]}};
  assert.deepEqual(await invoke('gpt-image', {task_id}), {task_id, status: 'succeeded', outputs: [{url: assets}]});
  response.request.model = 'gpt-4.1';
  assert.match((await invoke('gpt-image', {task_id})).error, /does not identify/);
  response = {id: task_id, started_at: 1700000000, response: {success: true, data: [{video_url: assets, state: 'pending'}]}};
  assert.deepEqual(await invoke('veo', {task_id}), {task_id, status: 'pending'});
  assert.ok(calls.every(([, , options]) => options.redirect === 'error' && options.method === 'POST'));
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
"""
