"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultNewsConfig = defaultNewsConfig;
/** Public feed URLs bundled with the server; never copy a user's database. */
function defaultNewsConfig() {
    var sources = [
        ['人人都是产品经理', 'https://www.woshipm.com/feed', '产品经理'],
        ['Lenny’s Newsletter', 'https://www.lennysnewsletter.com/feed', '产品经理'],
        ['OpenAI 官方动态', 'https://openai.com/news/rss.xml', 'AI'],
        ['少数派', 'https://sspai.com/feed', '产品与工具'],
        ['IT之家', 'https://www.ithome.com/rss/', '热点'],
        ['Solidot 奇客', 'https://www.solidot.org/index.rss', '热点'],
        ['Product Talk', 'https://www.producttalk.org/feed/', '产品经理'],
        ['潮流周刊', 'https://weekly.tw93.fun/rss.xml', '博客与成长'],
        ['小众软件', 'https://www.appinn.com/feed/', '互联网与工具'],
        ['异次元软件世界', 'https://www.iplaysoft.com/feed', '互联网与工具'],
        ['Hacker News', 'https://hnrss.org/frontpage', '互联网'],
        ['Farnam Street', 'https://fs.blog/feed/', '认知与成长'],
        ['Ness Labs', 'https://nesslabs.com/feed', '认知与成长'],
    ].map(function (_a) {
        var name = _a[0], url = _a[1], category = _a[2];
        return ({ name: name, url: url, category: category, enabled: true, keywords: [], exclude_keywords: [] });
    });
    return { hours: 168, limit: 200, sources: sources };
}
