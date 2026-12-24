"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.helpInput = helpInput;
function helpInput(body) {
    var _a, _b;
    var title = String(body.title || '').trim(), slug = String(body.slug || '').trim(), section = String(body.section || '').trim(), content = String(body.content || '');
    var status = (_a = body.status) !== null && _a !== void 0 ? _a : 'draft', sortOrder = Number((_b = body.sortOrder) !== null && _b !== void 0 ? _b : 0);
    if (!title || title.length > 120)
        throw new Error('请填写 1–120 字的标题');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80)
        throw new Error('链接标识仅支持小写字母、数字和短横线');
    if (!section || section.length > 60)
        throw new Error('请填写 1–60 字的目录分组');
    if (content.length > 100000 || status === 'published' && !content.trim())
        throw new Error('发布前请填写正文，正文不能超过 10 万字');
    if (!['draft', 'published'].includes(String(status)))
        throw new Error('发布状态无效');
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999)
        throw new Error('排序须为 0–9999 的整数');
    return { title: title, slug: slug, section: section, content: content, status: status, sortOrder: sortOrder };
}
