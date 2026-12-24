#!/usr/bin/env python3
"""Private loopback search adapter. Only public keyword queries, never page fetching.

Run with a dedicated venv containing requirements-search.txt. Search workers are
short-lived processes so a stuck upstream cannot occupy a thread indefinitely.
"""
import json
import os
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


def validate(value):
    query = value.get("query")
    if not isinstance(query, str) or not query.strip() or len(query) > 300:
        raise ValueError("invalid query")
    kind = value.get("kind", "web")
    timelimit = value.get("timelimit")
    if kind not in ("web", "news") or timelimit not in (None, "d", "w", "m"):
        raise ValueError("invalid search options")
    count = value.get("count", 8)
    if type(count) is not int or not 1 <= count <= 10:
        raise ValueError("invalid count")
    return {"query": query.strip(), "kind": kind, "timelimit": timelimit, "count": count}


def search(value):
    if os.environ.get("XIAOP_SEARCH_PROVIDER", "360") == "360":
        from search360 import search360
        return search360(value)
    from ddgs import DDGS
    from urllib.request import getproxies
    proxy = getproxies().get("https") or getproxies().get("http")
    ddgs = DDGS(timeout=7, proxy=proxy)
    ddgs.threads = 3
    method = ddgs.news if value["kind"] == "news" else ddgs.text
    results = method(value["query"], region="cn-zh", safesearch="moderate",
                     timelimit=value["timelimit"], max_results=value["count"],
                     backend=os.environ.get("XIAOP_SEARCH_NEWS_BACKENDS" if value["kind"] == "news" else "XIAOP_SEARCH_WEB_BACKENDS", "auto"))
    def limited(value, size):
        return str(value or "")[:size]
    return {"provider": "DDGS", "results": [
        {"title": limited(item.get("title"), 300),
         "url": limited(item.get("url") or item.get("href"), 2048),
         "snippet": limited(item.get("body"), 2000),
         "publishedAt": limited(item.get("date"), 100),
         "publisher": limited(item.get("source"), 150)}
        for item in results[:value["count"]]
    ]}


slots = threading.BoundedSemaphore(3)


class Handler(BaseHTTPRequestHandler):
    def setup(self):
        super().setup()
        self.connection.settimeout(5)

    def log_message(self, *_args):
        pass  # No user queries, URLs, or headers in shared logs.

    def reply(self, code, value):
        data = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        self.reply(200 if self.path == "/health" else 404,
                   {"ok": self.path == "/health", "provider": os.environ.get("XIAOP_SEARCH_PROVIDER", "360")})

    def do_POST(self):
        if self.path != "/search":
            return self.reply(404, {"error": "not found"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 4096:
                raise ValueError("invalid size")
            value = validate(json.loads(self.rfile.read(length)))
        except (ValueError, AttributeError):
            return self.reply(400, {"error": "invalid request"})
        if not slots.acquire(blocking=False):
            return self.reply(429, {"error": "search busy"})
        try:
            worker = subprocess.run([sys.executable, __file__, "--worker"],
                                    input=json.dumps(value), text=True,
                                    capture_output=True, timeout=24)
            if worker.returncode:
                self.reply(502, {"error": "search upstream unavailable"})
            else:
                self.reply(200, json.loads(worker.stdout))
        except subprocess.TimeoutExpired:
            self.reply(504, {"error": "search timeout"})
        finally:
            slots.release()


if __name__ == "__main__":
    if "--worker" in sys.argv:
        print(json.dumps(search(validate(json.load(sys.stdin))), ensure_ascii=False))
    else:
        ThreadingHTTPServer(("127.0.0.1", 7463), Handler).serve_forever()
