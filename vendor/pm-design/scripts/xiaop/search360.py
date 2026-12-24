"""360 public search adapter, implemented against observed result markup.

Like SearXNG, fetch only search result pages and return links plus snippets.
No cookie jar, generated AI answer, publisher crawling, or query logging.
"""
import re
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode, urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener
from lxml import html


class SearchRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        target = urlparse(newurl)
        if target.scheme != "https" or target.hostname not in ("www.so.com", "news.so.com"):
            raise ValueError("search redirected outside provider")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def text(node):
    return " ".join(node.itertext()).strip()


def published(value, now=None):
    # Only the dedicated NEWS time field is treated as publication evidence.
    # A web search's crawl/update labels must never become publication dates.
    now = now or datetime.now(timezone.utc)
    match = re.fullmatch(r"(\d+)\s*(秒|分钟|小时|天)前", value.strip())
    if match:
        seconds = int(match[1]) * {"秒": 1, "分钟": 60, "小时": 3600, "天": 86400}[match[2]]
        return (now - timedelta(seconds=seconds)).isoformat()
    match = re.fullmatch(r"(\d{4})[-年/](\d{1,2})[-月/](\d{1,2})日?", value.strip())
    if match:
        try:
            return datetime(*map(int, match.groups())).date().isoformat()
        except ValueError:
            pass
    return ""


def parse_results(body, kind, count):
    root = html.fromstring(body)
    results, seen = [], set()
    if kind == "news":
        cards = root.xpath('//a[h3]')
    else:
        cards = root.xpath('//li[contains(concat(" ",normalize-space(@class)," ")," res-list ")]')
    for card in cards:
        if kind == "news":
            link = card
            snippets = card.xpath('.//p[contains(concat(" ",normalize-space(@class)," ")," summary ")]')
            dates = card.xpath('.//span[contains(concat(" ",normalize-space(@class)," ")," time ")]')
            publishers = card.xpath('.//cite')
            date_label = text(dates[0]) if dates else ""
        else:
            links = card.xpath('.//h3/a')
            if not links:
                continue
            link = links[0]
            snippets = card.xpath('.//*[contains(@class,"res-desc") or contains(@class,"res-list-summary")]')
            publishers, date_label = [], ""
        url = link.get("data-mdurl") or link.get("href") or ""
        parsed = urlparse(url)
        # Do not treat search navigation, tracking URLs or generated answers as sources.
        if parsed.scheme != "https" or not parsed.hostname or parsed.hostname.endswith(".so.com") or parsed.hostname == "so.com" or url in seen:
            continue
        title_nodes = card.xpath('.//h3') if kind == "news" else [link]
        title = link.get("title") or (text(title_nodes[0]) if title_nodes else "")
        snippet = " ".join(text(node) for node in snippets)
        if not title or not snippet:
            continue
        seen.add(url)
        results.append({"title": title[:300], "url": url[:2048], "snippet": snippet[:2000],
                        "publishedAt": published(date_label), "dateLabel": date_label[:100],
                        "publisher": text(publishers[0])[:150] if publishers else ""})
        if len(results) >= count:
            break
    return results


def search360(value):
    kind = value["kind"]
    params = {"q": value["query"]}
    if kind == "news":
        params["rank"] = "pdate"
        base = "https://news.so.com/ns?"
    else:
        base = "https://www.so.com/s?"
        if value["timelimit"]:
            params["adv_t"] = value["timelimit"]
    request = Request(base + urlencode(params), headers={"User-Agent": "Mozilla/5.0", "Accept-Encoding": "identity"})
    with build_opener(SearchRedirect()).open(request, timeout=9) as response:
        body = response.read(1500001)
        if len(body) > 1500000:
            raise ValueError("search response too large")
    decoded = body.decode("utf-8", "replace")
    root = html.fromstring(decoded)
    if re.search(r"安全验证|验证码|访问异常", root.xpath('string(//title)')):
        raise ValueError("search provider unavailable")
    return {"provider": "360 新闻" if kind == "news" else "360 网页", "results": parse_results(decoded, kind, value["count"])}
