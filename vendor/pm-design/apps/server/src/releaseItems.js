"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateReleaseItems = validateReleaseItems;
exports.releaseItemsToNotes = releaseItemsToNotes;
exports.readReleaseItems = readReleaseItems;
function validateReleaseItems(value) {
    if (!Array.isArray(value) || !value.length || value.length > 30)
        throw new Error('请维护 1–30 条更新内容');
    var seen = new Set();
    var items = value.map(function (raw, index) {
        if (!raw || typeof raw !== 'object')
            throw new Error("\u7B2C ".concat(index + 1, " \u6761\u66F4\u65B0\u5185\u5BB9\u683C\u5F0F\u9519\u8BEF"));
        var text = function (key) { return typeof raw[key] === 'string' ? raw[key].trim() : ''; };
        var item = { id: text('id') || "item-".concat(index + 1), category: text('category') || '优化', title: text('title'), description: text('description'), imageUrl: text('imageUrl') };
        if (!item.title || item.title.length > 120)
            throw new Error("\u7B2C ".concat(index + 1, " \u6761\u6807\u9898\u987B\u4E3A 1\u2013120 \u5B57"));
        if (!item.description || item.description.length > 5000)
            throw new Error("\u7B2C ".concat(index + 1, " \u6761\u8BF4\u660E\u987B\u4E3A 1\u20135000 \u5B57"));
        if (item.id.length > 100 || seen.has(item.id))
            throw new Error('更新条目标识重复或过长');
        if (item.category.length > 20)
            throw new Error('分类不能超过 20 字');
        if (item.imageUrl && !/^https:\/\/[^\s]+$|^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(item.imageUrl))
            throw new Error('配图仅支持 HTTPS 地址或 PNG/JPEG/WebP/GIF 图片');
        if (item.imageUrl.length > 2800000)
            throw new Error('每张配图不能超过 2MB');
        seen.add(item.id);
        return item;
    });
    if (JSON.stringify(items).length > 12000000)
        throw new Error('本版本配图总量过大，请减少图片或压缩后重试');
    return items;
}
function releaseItemsToNotes(items) {
    return items.map(function (item, i) { return "".concat(i + 1, ". \u3010").concat(item.category, "\u3011").concat(item.title, "\n").concat(item.description); }).join('\n\n');
}
function readReleaseItems(json) {
    try {
        return validateReleaseItems(JSON.parse(json || '[]'));
    }
    catch (_a) {
        return [];
    }
}
