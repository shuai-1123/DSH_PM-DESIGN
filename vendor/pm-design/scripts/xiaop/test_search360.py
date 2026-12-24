import unittest
from datetime import datetime, timezone
from search360 import parse_results, published, SearchRedirect


class SearchTests(unittest.TestCase):
    def test_news_time_is_engine_evidence_not_a_url_date(self):
        now = datetime(2026, 10, 11, 7, tzinfo=timezone.utc)
        self.assertEqual(published("1小时前", now), "2026-10-11T06:00:00+00:00")
        self.assertEqual(published("2026年10月10日", now), "2026-10-10")
        self.assertEqual(published("2026年2月30日", now), "")
        self.assertEqual(published("最近", now), "")
        rows = parse_results('<a href="https://publisher.example/2026/10/11/a"><h3>AI release</h3><p class="summary">A model announcement</p><cite>Publisher</cite></a>', "news", 8)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["publishedAt"], "")

    def test_web_keeps_snippets_and_excludes_generated_answers(self):
        rows = parse_results('''<li class="res-list"><h3><a href="https://www.so.com/link?id=x" data-mdurl="https://www.typescriptlang.org/docs/">TypeScript Handbook</a></h3><p class="res-desc">1天前 - Official documentation</p></li>
        <li class="res-list"><h3><a href="https://ai.so.com/search/x">AI answer</a></h3><p class="res-desc">Generated content</p></li>''', "web", 8)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["url"], "https://www.typescriptlang.org/docs/")
        self.assertEqual(rows[0]["publishedAt"], "")
        self.assertIn("Official documentation", rows[0]["snippet"])

    def test_search_does_not_follow_external_redirects(self):
        for url in ("http://news.so.com/", "https://127.0.0.1/", "https://www.so.com.evil.test/"):
            with self.assertRaises(ValueError):
                SearchRedirect().redirect_request(None, None, 302, "", {}, url)


if __name__ == "__main__":
    unittest.main()
