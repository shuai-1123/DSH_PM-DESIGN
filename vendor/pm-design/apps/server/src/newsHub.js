"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateNewsConfig = validateNewsConfig;
exports.newsConfig = newsConfig;
exports.saveNewsConfig = saveNewsConfig;
exports.parseNewsFeed = parseNewsFeed;
exports.filterNews = filterNews;
exports.newsRequestFilter = newsRequestFilter;
exports.newsBrief = newsBrief;
exports.newsMarkdown = newsMarkdown;
var newsReport_js_1 = require("../../shared/newsReport.js");
var fast_xml_parser_1 = require("fast-xml-parser");
var xiaopWeb_js_1 = require("./xiaopWeb.js");
var db_js_1 = require("./db.js");
var newsHubDefaults_js_1 = require("./newsHubDefaults.js");
function validateNewsConfig(value) {
    if (!value || !Number.isInteger(value.hours) || value.hours < 0 || value.hours > 720 || !Number.isInteger(value.limit) || value.limit < 1 || value.limit > 200 || !Array.isArray(value.sources) || value.sources.length > 30)
        throw new Error('时间范围须为 0–720 小时，条数须为 1–200，信息源最多 30 个');
    var words = function (v) { if (!Array.isArray(v) || v.length > 30 || v.some(function (x) { return typeof x !== 'string' || x.length > 100; }))
        throw new Error('过滤词须为最多 30 个短文本'); return v.map(function (x) { return x.trim(); }).filter(Boolean); };
    var sources = value.sources.map(function (s) { if (!s || typeof s.name !== 'string' || !s.name.trim() || s.name.length > 100 || typeof s.category !== 'string' || s.category.length > 100 || typeof s.enabled !== 'boolean')
        throw new Error('请填写有效的源名称、分类和启用状态'); (0, xiaopWeb_js_1.publicUrl)(s.url); return { name: s.name.trim(), url: s.url, category: s.category.trim() || '未分类', enabled: s.enabled, keywords: words(s.keywords), exclude_keywords: words(s.exclude_keywords) }; });
    if (new Set(sources.map(function (s) { return s.name; })).size !== sources.length)
        throw new Error('信息源名称不能重复');
    return { hours: value.hours, limit: value.limit, sources: sources };
}
function table() { (0, db_js_1.getDb)().exec('CREATE TABLE IF NOT EXISTS news_hub_config(id INTEGER PRIMARY KEY CHECK(id=1),content TEXT NOT NULL)'); }
function newsConfig() {
    table();
    // Seed only an unconfigured database. Explicit empty lists and disabled feeds
    // are administrator choices and must survive upgrades and repeated reads.
    (0, db_js_1.getDb)().prepare('INSERT OR IGNORE INTO news_hub_config(id,content) VALUES(1,?)').run(JSON.stringify(validateNewsConfig((0, newsHubDefaults_js_1.defaultNewsConfig)())));
    var row = (0, db_js_1.getDb)().prepare('SELECT content FROM news_hub_config WHERE id=1').get();
    return validateNewsConfig(JSON.parse(row.content));
}
function saveNewsConfig(value) { var config = validateNewsConfig(value); table(); (0, db_js_1.getDb)().prepare('INSERT INTO news_hub_config VALUES(1,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content').run(JSON.stringify(config)); return config; }
var list = function (v) { return v == null ? [] : Array.isArray(v) ? v : [v]; };
var text = function (v) { return typeof v === 'object' ? String((v === null || v === void 0 ? void 0 : v['#text']) || '') : String(v || ''); };
function parseNewsFeed(xml, source) {
    var _a, _b;
    if (/<!DOCTYPE|<!ENTITY/i.test(xml) || fast_xml_parser_1.XMLValidator.validate(xml) !== true)
        throw new Error('订阅源 XML 无效');
    var root = new fast_xml_parser_1.XMLParser({ ignoreAttributes: false, removeNSPrefix: true, processEntities: false, parseTagValue: false }).parse(xml);
    if (!root.rss && !root.feed && !root.RDF)
        throw new Error('订阅源不是 RSS 或 Atom');
    var entries = root.feed ? list(root.feed.entry) : root.rss ? list((_a = root.rss.channel) === null || _a === void 0 ? void 0 : _a.item) : list((_b = root.RDF) === null || _b === void 0 ? void 0 : _b.item);
    return entries.flatMap(function (item) {
        var _a;
        var link = root.feed ? (_a = list(item.link).find(function (x) { return !x['@_rel'] || x['@_rel'] === 'alternate'; })) === null || _a === void 0 ? void 0 : _a['@_href'] : text(item.link);
        if (typeof link !== 'string' || !link.trim())
            return [];
        var url;
        try {
            url = (0, xiaopWeb_js_1.publicUrl)(new URL(link, source.url).href).href;
        }
        catch (_b) {
            return [];
        }
        var title = (0, xiaopWeb_js_1.plainHtml)(text(item.title)).slice(0, 300);
        if (!title)
            return [];
        var date = Date.parse(text(item.pubDate || item.published || item.updated || item.date));
        return [{ title: title, url: url, summary: (0, xiaopWeb_js_1.plainHtml)((0, xiaopWeb_js_1.plainHtml)(text(item.description || item.summary || item.content || item.encoded))).slice(0, 500), publishedAt: Number.isFinite(date) ? new Date(date).toISOString() : null, source: source.name, category: source.category }];
    });
}
function filterNews(items, source, hours, keyword, now) {
    if (now === void 0) { now = Date.now(); }
    return items.filter(function (item) { var content = (item.title + ' ' + item.summary).toLowerCase(); var hit = function (w) { return content.includes(w.toLowerCase()); }; var timestamp = item.publishedAt ? Date.parse(item.publishedAt) : 0; return (!timestamp || timestamp <= now + 300000 && (!hours || timestamp >= now - hours * 3600000)) && (!source.keywords.length || source.keywords.some(hit)) && !source.exclude_keywords.some(hit) && (!keyword || hit(keyword)); });
}
function newsRequestFilter(input, filter, timeZone) {
    if (filter === void 0) { filter = {}; }
    var period = /昨天|昨日/.test(input) ? 'yesterday' : /今天|今日/.test(input) ? 'today' : undefined;
    var range = input.match(/(?:近|最近|过去)\s*(\d+)\s*(小时|天)/);
    return __assign(__assign(__assign({}, filter), { timeZone: (0, newsReport_js_1.newsTimeZone)(timeZone) }), (period ? { period: period, hours: 0 } : range ? { hours: Number(range[1]) * (range[2] === '天' ? 24 : 1) } : {}));
}
function feedFailure(error) {
    var _a, _b;
    var e = error;
    if ((e === null || e === void 0 ? void 0 : e.code) === 'NON_PUBLIC_ADDRESS')
        return { retry: false, message: '订阅域名被解析到内网或保留地址，已安全拦截；请检查服务端 DNS 或代理的 Fake-IP 设置' };
    if ((e === null || e === void 0 ? void 0 : e.name) === 'TimeoutError' || (e === null || e === void 0 ? void 0 : e.name) === 'AbortError' || (e === null || e === void 0 ? void 0 : e.code) === 'ETIMEDOUT')
        return { retry: true, message: '订阅源连接或读取超时，重试后仍未成功，请稍后重试' };
    if (['EAI_AGAIN', 'ENOTFOUND', 'ECONNRESET', 'ECONNREFUSED', 'EHOSTUNREACH', 'ENETUNREACH', 'EPIPE'].includes((e === null || e === void 0 ? void 0 : e.code) || ''))
        return { retry: true, message: '无法连接订阅源，重试后仍未成功，请检查服务端网络后重试' };
    if ((e === null || e === void 0 ? void 0 : e.code) === 'HTTP_ERROR' && Number.isInteger(e.status))
        return { retry: ((_a = e.status) !== null && _a !== void 0 ? _a : 0) >= 500 && ((_b = e.status) !== null && _b !== void 0 ? _b : 0) <= 599, message: "\u8BA2\u9605\u6E90\u8FD4\u56DE HTTP ".concat(e.status, "\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u6216\u68C0\u67E5\u6765\u6E90\u7F51\u7AD9\u7684\u8BBF\u95EE\u9650\u5236") };
    if ((e === null || e === void 0 ? void 0 : e.message) === '网页超过 1MB 限制')
        return { retry: false, message: '订阅源内容超过 1MB 抓取限制' };
    if ((e === null || e === void 0 ? void 0 : e.message) === '该链接不是可读取的文本网页')
        return { retry: false, message: '订阅地址未返回可读取的 RSS/Atom 文本，请检查地址' };
    return { retry: false, message: '无法读取订阅源，请检查地址及服务端网络后重试' };
}
function downloadFeed(url, signal, download) {
    return __awaiter(this, void 0, void 0, function () {
        var attempt, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    attempt = 0;
                    _a.label = 1;
                case 1:
                    if (!(attempt < 2)) return [3 /*break*/, 6];
                    signal.throwIfAborted();
                    _a.label = 2;
                case 2:
                    _a.trys.push([2, 4, , 5]);
                    return [4 /*yield*/, download(url, AbortSignal.any([signal, AbortSignal.timeout(15000)]))];
                case 3: return [2 /*return*/, _a.sent()];
                case 4:
                    error_1 = _a.sent();
                    signal.throwIfAborted();
                    if (attempt === 1 || !feedFailure(error_1).retry)
                        throw error_1;
                    return [3 /*break*/, 5];
                case 5:
                    attempt++;
                    return [3 /*break*/, 1];
                case 6: throw new Error('订阅源读取失败');
            }
        });
    });
}
function newsBrief(config_1, filter_1, signal_1) {
    return __awaiter(this, arguments, void 0, function (config, filter, signal, download, now) {
        var timeZone, today, targetDay, hours, sources, articles, failures, cursor, seen, items;
        var _this = this;
        var _a;
        if (download === void 0) { download = xiaopWeb_js_1.downloadPublic; }
        if (now === void 0) { now = Date.now(); }
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    if (filter.period !== undefined && !['today', 'yesterday'].includes(filter.period))
                        throw new Error('新闻日期范围无效');
                    timeZone = (0, newsReport_js_1.newsTimeZone)(filter.timeZone);
                    today = (0, newsReport_js_1.newsDay)(now, timeZone);
                    targetDay = filter.period === 'yesterday' ? new Date(Date.parse(today + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10) : today;
                    hours = (_a = filter.hours) !== null && _a !== void 0 ? _a : config.hours;
                    if (!Number.isInteger(hours) || hours < 0 || hours > 720 || filter.keyword !== undefined && (typeof filter.keyword !== 'string' || filter.keyword.length > 100) || filter.category !== undefined && (typeof filter.category !== 'string' || filter.category.length > 100))
                        throw new Error('新闻筛选条件无效');
                    sources = config.sources.filter(function (s) { return s.enabled && (!filter.category || s.category === filter.category); });
                    if (!sources.length)
                        throw new Error('暂无符合条件的启用信息源，请联系管理员配置文章源或调整分类');
                    articles = [], failures = [];
                    cursor = 0;
                    return [4 /*yield*/, Promise.all(Array.from({ length: Math.min(4, sources.length) }, function () { return __awaiter(_this, void 0, void 0, function () {
                            var source, result, error_2;
                            return __generator(this, function (_a) {
                                switch (_a.label) {
                                    case 0:
                                        if (!(cursor < sources.length)) return [3 /*break*/, 5];
                                        signal.throwIfAborted();
                                        source = sources[cursor++];
                                        result = void 0;
                                        _a.label = 1;
                                    case 1:
                                        _a.trys.push([1, 3, , 4]);
                                        return [4 /*yield*/, downloadFeed(source.url, signal, download)];
                                    case 2:
                                        result = _a.sent();
                                        return [3 /*break*/, 4];
                                    case 3:
                                        error_2 = _a.sent();
                                        signal.throwIfAborted();
                                        failures.push({ source: source.name, error: feedFailure(error_2).message });
                                        return [3 /*break*/, 0];
                                    case 4:
                                        try {
                                            articles.push.apply(articles, filterNews(parseNewsFeed(result.body, source), source, filter.period ? 0 : hours, filter.keyword || '', now).filter(function (item) { return !filter.period || Boolean(item.publishedAt) && (0, newsReport_js_1.newsDay)(Date.parse(item.publishedAt), timeZone) === targetDay; }));
                                        }
                                        catch (_b) {
                                            failures.push({ source: source.name, error: '订阅源返回的内容不是有效的 RSS/Atom，请检查订阅地址' });
                                        }
                                        return [3 /*break*/, 0];
                                    case 5: return [2 /*return*/];
                                }
                            });
                        }); }))];
                case 1:
                    _b.sent();
                    seen = new Set();
                    items = articles.sort(function (a, b) { return (b.publishedAt || '').localeCompare(a.publishedAt || ''); }).filter(function (a) { var u = new URL(a.url); u.hash = ''; for (var _i = 0, _a = __spreadArray([], u.searchParams.keys(), true); _i < _a.length; _i++) {
                        var key_1 = _a[_i];
                        if (key_1.startsWith('utm_'))
                            u.searchParams.delete(key_1);
                    } var key = u.href; if (seen.has(key))
                        return false; seen.add(key); return true; });
                    return [2 /*return*/, { items: items, failures: failures, hours: hours, briefLimit: config.limit, timeZone: timeZone, period: filter.period, sourceNames: sources.map(function (s) { return s.name; }), retrievedAt: new Date().toISOString() }];
            }
        });
    });
}
function newsMarkdown(report) {
    var _a, _b;
    var esc = function (s) { return s.replace(/[\\`*_{}[\]<>#|]/g, '\\$&'); };
    return "# \u6587\u7AE0\u4E0E\u65B0\u95FB\u7B80\u62A5\n\n\u67E5\u8BE2\u65F6\u95F4\uFF1A".concat((0, newsReport_js_1.formatNewsTime)(report.retrievedAt, report.timeZone), "\uFF08").concat(report.timeZone || 'Asia/Shanghai', "\uFF09 \u00B7 ").concat((0, newsReport_js_1.newsRange)(report), " \u00B7 ").concat(report.items.length, " \u7BC7\n\n") + (report.items.length ? report.items.slice(0, (_a = report.briefLimit) !== null && _a !== void 0 ? _a : report.items.length).map(function (a) { return "## [".concat(esc(a.title), "](<").concat(a.url.replace(/[<>]/g, encodeURIComponent), ">)\n\n").concat(esc(a.source), " \u00B7 ").concat(esc(a.category), " \u00B7 ").concat(a.publishedAt ? (0, newsReport_js_1.formatNewsTime)(a.publishedAt, report.timeZone) : '发布时间未知（不保证在时间范围内）', "\n\n").concat(esc(a.summary) || '订阅源未提供摘要，请查看原文。'); }).join('\n\n') : '暂无匹配文章。') + (report.items.length > ((_b = report.briefLimit) !== null && _b !== void 0 ? _b : report.items.length) ? '\n\n文字简报仅列出前 ' + report.briefLimit + ' 篇，完整文章请在右侧列表翻页查看。' : '') + (report.failures.length ? '\n\n## 抓取异常\n\n' + report.failures.map(function (f) { return "- ".concat(esc(f.source), "\uFF1A").concat(f.error); }).join('\n') : '');
}
