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
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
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
exports.writeImageTempFile = writeImageTempFile;
exports.buildRecognizeFromImagePrompt = buildRecognizeFromImagePrompt;
exports.buildMergeBriefIntoBlocksPrompt = buildMergeBriefIntoBlocksPrompt;
exports.sanitizeImageToPrototypeFreeHtml = sanitizeImageToPrototypeFreeHtml;
exports.looksLikePaginationText = looksLikePaginationText;
exports.stripPrototypeChromeNoise = stripPrototypeChromeNoise;
exports.parseImageToPrototypeResult = parseImageToPrototypeResult;
exports.parseBlocksFromAgentText = parseBlocksFromAgentText;
exports.inferActionButtonStyle = inferActionButtonStyle;
exports.ensureActionButtonStyles = ensureActionButtonStyles;
exports.dropQueryBuiltinActionBlocks = dropQueryBuiltinActionBlocks;
exports.dedupeQueryFieldsInBlocks = dedupeQueryFieldsInBlocks;
exports.briefNeedsAgentMerge = briefNeedsAgentMerge;
exports.looksLikeUnsupportedListVisual = looksLikeUnsupportedListVisual;
exports.buildStyledUnsupportedListHtml = buildStyledUnsupportedListHtml;
exports.promoteUnsupportedTablesToFreeHtml = promoteUnsupportedTablesToFreeHtml;
exports.ensureFreeHtmlHasBasicStyle = ensureFreeHtmlHasBasicStyle;
exports.normalizeImageToPrototypeResult = normalizeImageToPrototypeResult;
exports.isMergeTooDestructive = isMergeTooDestructive;
exports.reconcileWithRecognized = reconcileWithRecognized;
exports.parseBriefIntents = parseBriefIntents;
exports.applyBriefHintsLocally = applyBriefHintsLocally;
exports.runImageToPrototype = runImageToPrototype;
var generationTimeout_js_1 = require("./generationTimeout.js");
var compileComponentsPrototype_ts_1 = require("../../web/src/compileComponentsPrototype.ts");
var generationArtifactCache_js_1 = require("./generationArtifactCache.js");
var db_js_1 = require("./db.js");
var settings_js_1 = require("./agents/settings.js");
var transientNetwork_js_1 = require("./agents/transientNetwork.js");
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var skills_js_1 = require("./skills.js");
var runner_js_1 = require("./agents/runner.js");
var agentLogicSteps_js_1 = require("./agentLogicSteps.js");
var prototypeGenerationMode_js_1 = require("./prototypeGenerationMode.js");
/** 识图与后续需求合并均使用智能体统一 15 分钟时限。 */
var RECOGNIZE_TIMEOUT_MS = generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS;
var ADJUST_TIMEOUT_MS = generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS;
function catalogLines() {
    return prototypeGenerationMode_js_1.SYSTEM_BUILDER_COMPONENT_CATALOG.map(function (c) { return "- `".concat(c.type, "` ").concat(c.label, "\uFF08").concat(c.platforms, "\uFF09"); }).join("\n");
}
var BLOCK_SCHEMA = "\u53EA\u8F93\u51FA <artifact> \u5305\u88F9\u7684\u4E00\u4E2A JSON \u5BF9\u8C61\uFF08\u4E0D\u8981 Markdown \u89E3\u91CA\uFF09\uFF1A\n{\n  \"blocks\": [ /* \u7CFB\u7EDF\u7EC4\u4EF6\uFF0C\u80FD\u6620\u5C04\u7684\u5FC5\u987B\u653E\u8FD9\u91CC */ ],\n  \"freeHtml\": \"\u53EF\u9009\u5B57\u7B26\u4E32\u3002\u622A\u56FE\u91CC\u7CFB\u7EDF\u7EC4\u4EF6\u8868\u8FBE\u4E0D\u4E86\u7684\u533A\u57DF\uFF0C\u5199\u6210\u53EF\u5D4C\u5165\u9875\u9762\u4E3B\u533A\u7684 HTML \u7247\u6BB5\uFF08\u4E0D\u8981 html/body/\u6574\u9875\u58F3\uFF0C\u4E0D\u8981\u65B0\u589E\u5168\u5C40 style/script\uFF09\"\n}\n\n\u3010\u4F18\u5148\u7EA7\u3011\u5148\u6620\u5C04\u7CFB\u7EDF\u7EC4\u4EF6 \u2192 \u76EE\u5F55\u91CC\u6CA1\u6709\u5BF9\u5E94\u80FD\u529B\u65F6\uFF0C\u8BE5\u90E8\u5206\u5199\u5165 freeHtml\u3002\u7981\u6B62\u56E0\u7F3A\u7EC4\u4EF6\u800C\u6F0F\u6389\u622A\u56FE\u53EF\u89C1\u533A\u57DF\uFF1B\u7981\u6B62\u628A\u672C\u53EF\u7528\u7EC4\u4EF6\u8868\u8FBE\u7684\u5185\u5BB9\u53EA\u5199\u8FDB freeHtml\u3002\n\n\u3010\u7CFB\u7EDF\u7EC4\u4EF6\u76EE\u5F55\uFF08\u4EC5\u8FD9\u4E9B\u7B97\u300C\u5DF2\u6709\u300D\uFF09\u3011\n".concat(catalogLines(), "\n\nblocks \u6BCF\u9879\u5FC5\u987B\u662F\u4E0B\u5217\u7C7B\u578B\u4E4B\u4E00\uFF1A\n- {\"id\":\"q-1\",\"type\":\"query\",\"title\":\"\u67E5\u8BE2\u6761\u4EF6\",\"fields\":[{\"id\":\"f-1\",\"label\":\"\u5173\u952E\u8BCD\",\"control\":\"input|select|daterange\"}]}\n- {\"id\":\"t-1\",\"type\":\"table\",\"title\":\"\u6570\u636E\u5217\u8868\",\"columns\":[{\"id\":\"c-1\",\"label\":\"\u5217\u540D\"}],\"actions\":[\"\u8BE6\u60C5\",\"\u7F16\u8F91\"],\"actionModals\":{}}\n- {\"id\":\"a-1\",\"type\":\"action\",\"title\":\"\u65B0\u589E\",\"style\":\"primary|default\",\"modalSurfaceId\":null}\n- {\"id\":\"m-1\",\"type\":\"modal\",\"title\":\"\u5F39\u7A97\",\"modalVariant\":\"tip|form\",\"bodyText\":\"\u8BF4\u660E\",\"fields\":[{\"id\":\"f-1\",\"label\":\"\u540D\u79F0\",\"control\":\"input\"}],\"primaryBtn\":\"\u786E\u8BA4\",\"cancelBtn\":\"\u53D6\u6D88\",\"bindActionKey\":\"action:a-1 \u6216 table:t-1:\u7F16\u8F91\",\"surfaceId\":null}\n- {\"id\":\"menu-1\",\"type\":\"menu\",\"title\":\"\u83DC\u5355\u540D\",\"menuLevel\":\"1|2\",\"parentMenuId\":null \u6216\u4E00\u7EA7\u83DC\u5355 id}\n- {\"id\":\"d-1\",\"type\":\"detail\",\"title\":\"\u8868\u5355/\u8BE6\u60C5\",\"interactType\":\"modal|page\",\"fields\":[{\"id\":\"f-1\",\"label\":\"\u540D\u79F0\",\"control\":\"input\"}]}\n- {\"id\":\"sc-1\",\"type\":\"shortcut\",\"title\":\"\u5FEB\u6377\u5165\u53E3\",\"columns\":2,\"items\":[{\"id\":\"i-1\",\"title\":\"\u5165\u53E3\u540D\"}]}\n- {\"id\":\"cl-1\",\"type\":\"cardList\",\"title\":\"\u5361\u7247\u5217\u8868\",\"fields\":[{\"id\":\"f-1\",\"label\":\"\u5B57\u6BB5\"}]}\n- {\"id\":\"back-1\",\"type\":\"back\",\"title\":\"\u8FD4\u56DE\"}\n- {\"id\":\"pt-1\",\"type\":\"pageTitle\",\"title\":\"\u9875\u9762\u6807\u9898\"}\n\n\u683C\u5F0F\u89C4\u5219\uFF1A\u5F39\u7A97\u987B bindActionKey\uFF1B\u4E8C\u7EA7\u83DC\u5355\u987B parentMenuId\uFF1Bid \u7528\u77ED\u82F1\u6587\u552F\u4E00\u4E32\u3002\n\u67E5\u8BE2\u65F6\u95F4\u7B5B\u9009\u9879\uFF1A\u5916\u5C42 label \u56FA\u5B9A\u5199\u300C\u65F6\u95F4\u300D\uFF0Ccontrol \u7528 daterange\uFF0C\u628A\u300C\u521B\u5EFA\u65F6\u95F4/\u66F4\u65B0\u65F6\u95F4\u300D\u7B49\u653E\u8FDB options\uFF08\u4E0D\u8981\u628A\u300C\u521B\u5EFA\u65F6\u95F4\u300D\u5F53\u5916\u5C42\u6807\u7B7E\uFF0C\u4E5F\u4E0D\u8981\u62C6\u6210\u591A\u4E2A\u65F6\u95F4\u5B57\u6BB5\uFF09\u3002\n\u8868\u683C\u82E5\u6709\u884C\u5185\u6309\u94AE\uFF1Acolumns \u6700\u540E\u4E00\u5217\u5FC5\u987B\u662F\u300C\u64CD\u4F5C\u300D\uFF0C\u6309\u94AE\u6587\u6848\u653E\u8FDB actions\uFF0C\u4E0D\u8981\u628A\u5217\u540D\u585E\u8FDB actions\u3002\n\u5DE5\u5177\u680F type=action \u5FC5\u987B\u5199 style\uFF1A\u4E3B\u6309\u94AE \"primary\"\uFF0C\u6B21\u6309\u94AE \"default\"\uFF08\u4E0D\u53EF\u7701\u7565\uFF1B\u540C\u5C4F\u5E38\u6709\u4E3B+\u6B21\uFF0C\u7981\u6B62\u5168\u90E8\u5199\u6210\u540C\u4E00\u79CD\uFF09\u3002\n\u7EAF\u7EC4\u4EF6\u9875\u53EF\u5C06 freeHtml \u8BBE\u4E3A \"\" \u6216\u7F3A\u7701\uFF1B\u4E5F\u53EF\u53EA\u6709 freeHtml\u3001blocks \u4E3A\u7A7A\u6570\u7EC4\uFF08\u6574\u9875\u90FD\u65E0\u6CD5\u6620\u5C04\u65F6\uFF09\u3002\nfreeHtml \u4E0D\u8981\u5199\u5217\u8868\u5E95\u90E8\u5206\u9875\uFF08\u5171 N \u6761\u3001N\u6761/\u9875\u3001\u524D\u5F80\u3001\u9875\u7801\uFF09\uFF0C\u4E5F\u4E0D\u8981\u5199 html/body/main \u58F3\u3002");
/** 把 data URL 写成临时图片；Hermes 再复制一份到 ~/.hermes/images 便于识图 */
function writeImageTempFile(imageDataUrl, imageName, opts) {
    var m = String(imageDataUrl || "").match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
    if (!m) {
        throw new Error("图片格式无效，请上传 PNG / JPG / WebP");
    }
    var mime = m[1];
    var b64 = m[2];
    var buf = Buffer.from(b64, "base64");
    if (buf.length > 8 * 1024 * 1024) {
        throw new Error("图片不能超过 8MB");
    }
    var ext = mime.includes("png")
        ? ".png"
        : mime.includes("webp")
            ? ".webp"
            : mime.includes("gif")
                ? ".gif"
                : ".jpg";
    var safe = String(imageName || "screenshot")
        .replace(/[^\w.\u4e00-\u9fff-]+/g, "_")
        .slice(0, 40) || "screenshot";
    var fileName = "pm-design-img2proto-".concat(Date.now(), "-").concat(safe).concat(ext);
    var filePath = node_path_1.default.join(node_os_1.default.tmpdir(), fileName);
    node_fs_1.default.writeFileSync(filePath, buf);
    if (opts === null || opts === void 0 ? void 0 : opts.forHermes) {
        try {
            var hermesDir = node_path_1.default.join(node_os_1.default.homedir(), ".hermes", "images");
            node_fs_1.default.mkdirSync(hermesDir, { recursive: true });
            var hermesPath = node_path_1.default.join(hermesDir, fileName);
            node_fs_1.default.copyFileSync(filePath, hermesPath);
            return { filePath: hermesPath, mime: mime };
        }
        catch (_a) {
            /* 退回 tmp */
        }
    }
    return { filePath: filePath, mime: mime };
}
/** 第一步：只识图（强调列顺序与操作列，禁止编造） */
function buildRecognizeFromImagePrompt(input) {
    return "\u4F60\u662F\u4EA7\u54C1\u539F\u578B\u642D\u5EFA\u52A9\u624B\u3002\u9644\u56FE\u5DF2\u901A\u8FC7 --image \u9644\u5E26\uFF0C\u8BF7\u76F4\u63A5\u67E5\u770B\u622A\u56FE\u50CF\u7D20\u5E76\u5FE0\u5B9E\u8F93\u51FA\u539F\u578B JSON\uFF08\u7CFB\u7EDF\u7EC4\u4EF6 + \u5FC5\u8981\u65F6 freeHtml\uFF09\u3002\n\n\u3010\u5F71\u54CD\u8303\u56F4\u3011".concat(input.scopeTitle, "\n\u3010\u622A\u56FE\u6587\u4EF6\u3011").concat(input.imagePath, "\uFF08\u5DF2\u4F5C\u4E3A\u9644\u56FE\u9644\u52A0\uFF0C\u8BF7\u770B\u56FE\uFF0C\u4E0D\u8981\u53EA\u6839\u636E\u6587\u4EF6\u540D\u731C\u6D4B\uFF09\n\n\u3010\u786C\u6027\u89C4\u5219 \u00B7 \u53EA\u8BA4\u56FE \u00B7 \u4F18\u5148\u7CFB\u7EDF\u7EC4\u4EF6 \u00B7 \u5B81\u53EF\u5C11\u4E0D\u53EF\u7F16\u3011\n1. \u5148\u5224\u65AD\u6BCF\u4E00\u5757 UI \u80FD\u5426\u6620\u5C04\u5230\u7CFB\u7EDF\u7EC4\u4EF6\u76EE\u5F55\uFF1B\u80FD\u6620\u5C04\u7684\u5FC5\u987B\u5199\u5165 blocks\uFF0C\u4E0D\u8981\u585E\u8FDB freeHtml\u3002\n2. \u8868\u5934\u5217\u540D\u4ECE\u5DE6\u5230\u53F3\u9010\u5B57\u6284\u5199\u8FDB table.columns\uFF0C\u987A\u5E8F\u4E0E\u622A\u56FE\u4E00\u81F4\u3002\n3. \u82E5\u884C\u5185\u6709\u300C\u7F16\u8F91/\u5220\u9664/\u8BE6\u60C5/\u7ED1\u5B9A\u2026\u300D\u7B49\u94FE\u63A5\u6216\u6309\u94AE\uFF1A\n   - columns \u6700\u540E\u4E00\u5217\u5FC5\u987B\u662F\u300C\u64CD\u4F5C\u300D\uFF1B\n   - \u8FD9\u4E9B\u6309\u94AE\u6587\u6848\u653E\u8FDB table.actions\uFF08\u4E0D\u8981\u6F0F\u300C\u64CD\u4F5C\u300D\u5217\uFF09\u3002\n4. \u67E5\u8BE2\u533A\u53EA\u6284\u622A\u56FE\u4E0A\u80FD\u770B\u89C1\u7684\u7B5B\u9009\u9879\u6807\u7B7E\uFF1B**\u67E5\u8BE2/\u91CD\u7F6E/\u641C\u7D22\u5C5E\u4E8E\u67E5\u8BE2\u7EC4\u4EF6\u5185\u7F6E\u6309\u94AE\uFF0C\u7981\u6B62\u518D\u8F93\u51FA type=action**\u3002\n   \u5DE5\u5177\u680F\u4E0A\u7684\u4E1A\u52A1\u6309\u94AE\uFF08\u65B0\u589E\u3001\u5BFC\u51FA\u3001\u6279\u91CF\u2026\uFF09\u624D\u6284\u6210 type=action\uFF0C\u5E76\u6309\u5916\u89C2\u5199 style\uFF1A\n   - style=\"primary\"\uFF1A\u5B9E\u5FC3/\u586B\u5145\u8272\uFF08\u84DD\u3001\u7EFF\u3001\u54C1\u724C\u8272\u5E95 + \u767D\u5B57\uFF09\u7684\u4E3B\u64CD\u4F5C\uFF0C\u5982\u300C\u65B0\u589E\u300D\u300C\u521B\u5EFA\u300D\u300C\u4FDD\u5B58\u300D\u300C\u786E\u5B9A\u300D\u3002\n   - style=\"default\"\uFF1A\u63CF\u8FB9/\u767D\u5E95\u7070\u8FB9/\u6D45\u7070\u5E95\u7684\u6B21\u6309\u94AE\uFF0C\u5982\u300C\u53D6\u6D88\u300D\u300C\u5BFC\u51FA\u300D\u300C\u6279\u91CF\u89E3\u9664\u300D\u7B49\u5F31\u6837\u5F0F\u3002\n   - \u540C\u4E00\u884C\u5E38\u6709\u300C\u4E00\u4E2A\u4E3B\u6309\u94AE + \u82E5\u5E72\u6B21\u6309\u94AE\u300D\uFF0C\u5FC5\u987B\u6309\u622A\u56FE\u533A\u5206\uFF0C\u7981\u6B62\u5168\u90E8\u5199\u6210 primary \u6216\u5168\u90E8\u5199\u6210 default\u3002\n   - \u9875\u9762\u7ED3\u6784\u987A\u5E8F\u5FC5\u987B\u662F\uFF1A\u67E5\u8BE2\u6761\u4EF6 \u2192 \u5DE5\u5177\u680F\u64CD\u4F5C\u6309\u94AE \u2192 \u6570\u636E\u5217\u8868\uFF08\u4E0D\u8981\u628A\u5DE5\u5177\u680F\u6309\u94AE\u653E\u5230\u67E5\u8BE2\u4E0A\u9762\u6216\u5217\u8868\u4E0B\u9762\uFF09\u3002\n5. \u76EE\u5F55\u6CA1\u6709\u5BF9\u5E94\u80FD\u529B\u7684\u533A\u57DF\u5199\u5165 freeHtml\uFF0C\u7528**\u5E26\u5185\u8054 style \u7684\u7B80\u6D01 HTML**\u8FD8\u539F\u53EF\u89C1\u7ED3\u6784\u4E0E\u6587\u6848\uFF08\u767D\u5E95\u5361\u7247\u3001\u8868\u5934\u3001\u8272\u6761\u7B49\uFF09\uFF0C\u7981\u6B62\u53EA\u4E22\u7EAF\u6587\u672C\u3002\n6. **\u7981\u6B62**\u628A\u4E0B\u5217\u5F62\u6001\u5199\u6210 type=table\uFF08\u7CFB\u7EDF\u300C\u6570\u636E\u5217\u8868\u300D\u4E0D\u652F\u6301\uFF09\uFF1A\u7518\u7279\u56FE / Gantt / \u65F6\u95F4\u8F74 / \u91CC\u7A0B\u7891\u6761 / \u770B\u677F Kanban / \u6CF3\u9053\u5899 / \u590D\u6742\u56FE\u8868\u3002\u8FD9\u4E9B\u5FC5\u987B\u8FDB freeHtml\uFF0C\u5E76\u7528 div+style \u753B\u51FA\u793A\u610F\uFF08\u884C\u540D + \u8272\u6761/\u5217\u5361\u7247\u5373\u53EF\uFF09\u3002\n7. \u67E5\u8BE2\u6761\u4EF6\uFF1A**\u5168\u9875\u53EA\u5141\u8BB8\u4E00\u4E2A type=query**\uFF1Bfields \u91CC\u540C\u4E00\u6807\u7B7E\u53EA\u51FA\u73B0\u4E00\u6B21\uFF0C\u7981\u6B62\u628A\u7B5B\u9009\u9879\u518D\u6284\u8FDB table.columns \u6216\u7B2C\u4E8C\u4EFD query\u3002\n   \u65F6\u95F4\u7C7B\u7B5B\u9009\u9879\uFF08\u521B\u5EFA\u65F6\u95F4/\u66F4\u65B0\u65F6\u95F4/\u65E5\u671F\u533A\u95F4\u7B49\uFF09\u5408\u5E76\u4E3A**\u4E00\u4E2A**\u5B57\u6BB5\uFF1Alabel=\"\u65F6\u95F4\"\u3001control=\"daterange\"\u3001options \u653E\u65F6\u95F4\u7C7B\u578B\uFF1B\u6807\u7B7E\u5C3D\u91CF\u77ED\uFF08\u53BB\u6389\u300C\uFF08\u6A21\u7CCA\uFF09\u300D\u7B49\u62EC\u6CE8\uFF09\u3002\n8. **\u4E0D\u8981\u6284\u5217\u8868\u5E95\u90E8\u5206\u9875\u5668**\uFF1A\u5982\u300C\u5171 N \u6761\u300D\u300CN\u6761/\u9875\u300D\u300C\u524D\u5F80 N \u9875\u300D\u3001\u9875\u7801 1 2 3\u2026\u3001\u4E0A\u4E00\u9875/\u4E0B\u4E00\u9875\u3002\u7CFB\u7EDF\u5217\u8868\u7EC4\u4EF6\u4E0D\u542B\u5206\u9875\uFF0C\u5206\u9875\u662F\u901A\u7528\u58F3\uFF0C\u5199\u5165 freeHtml \u53EA\u4F1A\u53D8\u6210\u810F\u6587\u6848\uFF0C\u76F4\u63A5\u7701\u7565\u3002\n9. freeHtml \u7981\u6B62\u5305\u542B html/body/main/section \u7B49\u6574\u9875\u58F3\u6807\u7B7E\uFF08\u7247\u6BB5\u4F1A\u5D4C\u8FDB\u5DF2\u6709\u4E3B\u533A\uFF09\uFF1B**\u53EF\u4EE5**\u5199 style=\"\u2026\" \u5185\u8054\u6837\u5F0F\u4E0E class\u3002\n10. \u7981\u6B62\u6DFB\u52A0\u622A\u56FE\u4E2D\u6CA1\u6709\u7684\u5217/\u5B57\u6BB5\uFF08\u4F8B\u5982\u56FE\u4E0A\u6CA1\u6709\u300C\u4EF7\u683C\u300D\u300C\u5E93\u5B58\u300D\u5C31\u4E0D\u8981\u5199\uFF09\u3002\n11. \u770B\u4E0D\u6E05\u7684\u6587\u5B57\u5199\u300C\uFF08\u6A21\u7CCA\uFF09\u300D\uFF0C\u4E0D\u8981\u7528\u5E38\u89C1\u6A21\u677F\u5B57\u6BB5\u9876\u66FF\u3002\n12. \u672C\u6B65\u4E0D\u8981\u8BFB\u53D6\u4EFB\u4F55\u9700\u6C42\u63CF\u8FF0\u3002\n13. \u76F4\u63A5\u8F93\u51FA JSON \u5BF9\u8C61\uFF0C\u4E0D\u8981\u89E3\u91CA\uFF0C\u4E0D\u8981\u53EA\u56DE session_id\u3002\n\n").concat(BLOCK_SCHEMA);
}
/**
 * 第二步：只叠加需求明确要求的增删改；禁止重写整表、禁止丢掉识图列
 */
function buildMergeBriefIntoBlocksPrompt(input) {
    return "\u4F60\u662F\u4EA7\u54C1\u539F\u578B\u642D\u5EFA\u52A9\u624B\u3002\n\n\u3010\u4EFB\u52A1\u3011\u5728\u300C\u8BC6\u56FE\u7ED3\u679C\u300D\u4E0A\uFF0C\u4EC5\u53E0\u52A0\u300C\u9700\u6C42\u63CF\u8FF0\u300D\u660E\u786E\u8981\u6C42\u7684\u6539\u52A8\uFF0C\u8F93\u51FA\u6700\u7EC8 JSON \u5BF9\u8C61\uFF08\u542B blocks \u4E0E freeHtml\uFF09\u3002\n\n\u3010\u5F71\u54CD\u8303\u56F4\u3011".concat(input.scopeTitle, "\n\n\u3010\u8BC6\u56FE\u7ED3\u679C\uFF08\u5FC5\u987B\u5F53\u9AA8\u67B6\u4FDD\u7559\uFF09\u3011\n").concat(input.recognizedJson, "\n\n\u3010\u9700\u6C42\u63CF\u8FF0\u3011\n").concat(input.brief.trim(), "\n\n\u3010\u786C\u6027\u89C4\u5219\u3011\n1. \u9ED8\u8BA4\u5B8C\u6574\u4FDD\u7559\u8BC6\u56FE\u7ED3\u679C\u7684 blocks\uFF08\u83DC\u5355\u3001\u67E5\u8BE2\u5B57\u6BB5\u3001\u8868\u683C\u5217\u3001\u64CD\u4F5C\u5217\u3001\u884C\u5185 actions\u3001\u5DE5\u5177\u680F\u6309\u94AE\u542B style\uFF09\u4E0E freeHtml\u3002\n2. \u53EA\u5904\u7406\u9700\u6C42\u91CC\u5E26\u300C\u65B0\u589E/\u589E\u52A0/\u52A0\u4E0A/\u6DFB\u52A0/\u5220\u9664/\u6539\u540D\u300D\u7684\u660E\u786E\u9879\uFF1A\n   - \u300C\u67E5\u8BE2\u2026\u65B0\u589E A\u300D\u2192 \u53EA\u5F80 query.fields \u52A0 A\n   - \u300C\u5217\u8868\u2026\u65B0\u589E B\u300D\u2192 \u53EA\u5F80 table.columns \u52A0 B\uFF08\u63D2\u5728\u300C\u64CD\u4F5C\u300D\u5217\u4E4B\u524D\uFF09\n   - \u300C\u64CD\u4F5C\u2026\u65B0\u589E C\u300D\u2192 \u53EA\u5F80 table.actions \u52A0 C\uFF08\u4E0D\u8981\u628A C \u5F53\u6210\u65B0\u5217\uFF0C\u9664\u975E\u9700\u6C42\u5199\u300C\u5217/\u5B57\u6BB5\u300D\uFF09\n3. \u7981\u6B62\u56E0\u4E3A\u9700\u6C42\u63D0\u5230\u67D0\u4E2A\u8BCD\uFF0C\u5C31\u628A\u5B83\u540C\u65F6\u585E\u8FDB\u67E5\u8BE2\u3001\u5217\u3001actions\u3002\n4. \u7981\u6B62\u5220\u9664\u6216\u6539\u540D\u8BC6\u56FE\u5DF2\u6709\u7684\u5217\uFF08\u9664\u975E\u9700\u6C42\u660E\u786E\u8981\u6C42\u5220\u9664/\u6539\u540D\uFF09\u3002\n5. \u7981\u6B62\u53D1\u660E\u9700\u6C42\u672A\u5199\u3001\u8BC6\u56FE\u4E5F\u6CA1\u6709\u7684\u5B57\u6BB5\u3002\n6. \u65B0\u589E\u7684\u5DE5\u5177\u680F\u6309\u94AE\uFF1A\u82E5\u9700\u6C42\u672A\u8BF4\u660E\u6837\u5F0F\uFF0C\u9ED8\u8BA4 style=\"default\"\uFF1B\u82E5\u5199\u300C\u4E3B\u6309\u94AE/\u9AD8\u4EAE/\u5B9E\u5FC3\u300D\u5219\u7528 primary\u3002\n7. \u9700\u6C42\u8981\u6C42\u589E\u52A0\u7CFB\u7EDF\u7EC4\u4EF6\u76EE\u5F55\u6CA1\u6709\u7684\u80FD\u529B\u65F6\uFF0C\u53EF\u8FFD\u52A0/\u6539\u5199 freeHtml\uFF1B\u80FD\u6620\u5C04\u5230\u7EC4\u4EF6\u7684\u4ECD\u4F18\u5148\u8FDB blocks\u3002\n8. \u5408\u5E76\u65F6\u4ECD\u52FF\u5199\u5165\u5217\u8868\u5206\u9875\u5668\uFF08\u5171 N \u6761 / N\u6761/\u9875 / \u524D\u5F80 N \u9875 / \u9875\u7801\u4E32\uFF09\uFF1B\u82E5\u8BC6\u56FE\u7ED3\u679C\u8BEF\u5E26\u4E86\u5206\u9875\u6587\u6848\uFF0C\u8F93\u51FA\u524D\u5220\u6389\u3002\n9. \u82E5\u9700\u6C42\u4E3A\u7A7A\u6216\u65E0\u53EF\u6267\u884C\u6539\u52A8\uFF0C\u539F\u6837\u8F93\u51FA\u8BC6\u56FE JSON\uFF08\u52FF\u6539\u5DF2\u6709 action.style\uFF1B\u53EF\u6E05\u6389\u8BEF\u5E26\u7684\u5206\u9875 freeHtml\uFF09\u3002\n10. \u76F4\u63A5\u8F93\u51FA\u5B8C\u6574 JSON \u5BF9\u8C61\u3002\n\n").concat(BLOCK_SCHEMA);
}
var FREE_HTML_TYPES = new Set(["freehtml", "free_html", "html", "aihtml"]);
/**
 * 清洗识图 freeHtml：去掉列表底部分页器、误带的整页壳标签、截坏的标签碎片。
 * 例：「共 418 条50条/页<123456...9>前往1页」「ain>」不应出现在原型里。
 */
function sanitizeImageToPrototypeFreeHtml(raw) {
    return stripPrototypeChromeNoise(String(raw || ""));
}
/** 判断一段纯文本是否像列表底部分页器 */
function looksLikePaginationText(raw) {
    var t = String(raw || "")
        .replace(/<[^>]+>/g, "")
        .replace(/[\s\u00a0,&nbsp;]/gi, "");
    if (!t)
        return false;
    if (/共\d+条/.test(t))
        return true;
    if (/\d+条\/?页/.test(t))
        return true;
    if (/每页\d+条/.test(t))
        return true;
    if (/前往\d*页|跳至\d*页/.test(t))
        return true;
    // 不要单凭「首页」：小程序底栏也常写「首页」
    if (/(上一页|下一页|尾页)/.test(t) && /\d/.test(t))
        return true;
    if (/首页/.test(t) &&
        /(上一页|下一页|尾页|共\d+条|\d+条\/?页|前往\d*页)/.test(t)) {
        return true;
    }
    // 纯页码串：123456...9 / 1 2 3 … 9
    if (t.length >= 4 &&
        t.length <= 40 &&
        /^[\d.<…\.\-]+$/.test(t) &&
        (t.match(/\d/g) || []).length >= 3) {
        return true;
    }
    var keys = (t.match(/共\d*条|条\/?页|每页|前往|上一页|下一页/g) || []).length;
    return keys >= 2 && t.length < 100;
}
/**
 * 去掉原型主区/freeHtml 里的分页壳、破损标签；可多次调用。
 */
function stripPrototypeChromeNoise(raw) {
    var s = String(raw || "").trim();
    if (!s)
        return "";
    s = s.replace(/<!DOCTYPE[^>]*>/gi, "");
    s = s.replace(/<\/?(?:html|head|body|main|section)\b[^>]*>/gi, "");
    s = s.replace(/<div\b[^>]*\bpm-page-shell\b[^>]*>/gi, "");
    // class 分页节点（非贪婪，多趟）
    for (var pass = 0; pass < 6; pass++) {
        var before = s;
        s = s.replace(/<(div|nav|ul|ol)\b[^>]*\b(?:pagination|ant-pagination|el-pagination|pm-pagination|pager|page-bar|pagebar)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
        s = s.replace(/<(div|nav|ul|ol|p|span|li|aside)\b[^>]*>([\s\S]*?)<\/\1>/gi, function (full, _tag, body) {
            return looksLikePaginationText(body) ? "" : full;
        });
        if (s === before)
            break;
    }
    s = s.replace(/共\s*[\d,]+\s*条[\s\S]{0,100}?(?:\d+\s*条\s*\/\s*页|每\s*页[\s\S]{0,20}?\d+\s*条)/gi, "");
    s = s.replace(/\d+\s*条\s*\/\s*页/gi, "");
    s = s.replace(/每\s*页\s*(显示)?\s*\d+\s*条/gi, "");
    s = s.replace(/前往\s*\d*\s*页/gi, "");
    s = s.replace(/跳至\s*\d*\s*页/gi, "");
    s = s.replace(/<span\b[^>]*>\s*前往\s*<\/span>\s*<span\b[^>]*>\s*\d*\s*<\/span>\s*<span\b[^>]*>\s*页\s*<\/span>/gi, "");
    s = s.replace(/(?:^|[\s"'>;])\/?ain\s*>/gi, " ");
    s = s.replace(/(^|[^A-Za-z/])ain\s*>/gi, "$1");
    s = s.replace(/<(div|p|span|nav|ul|ol|li)\b[^>]*>\s*<\/\1>/gi, "");
    s = s.replace(/^(?:\s*<\/div>\s*)+|(?:\s*<\/div>\s*)+$/gi, "").trim();
    s = s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (!s || !/[0-9A-Za-z\u4e00-\u9fff]/.test(s))
        return "";
    if (looksLikePaginationText(s))
        return "";
    return s;
}
function normalizeFreeHtmlChunk(raw) {
    if (typeof raw === "string") {
        return sanitizeImageToPrototypeFreeHtml(raw);
    }
    if (raw && typeof raw === "object") {
        var o = raw;
        return sanitizeImageToPrototypeFreeHtml(String(o.html || o.content || o.body || o.markup || ""));
    }
    return "";
}
function splitBlocksAndFreeHtml(items) {
    var blocks = [];
    var freeParts = [];
    for (var _i = 0, items_1 = items; _i < items_1.length; _i++) {
        var item = items_1[_i];
        if (!item || typeof item !== "object")
            continue;
        var b = item;
        var type = String(b.type || "")
            .trim()
            .toLowerCase();
        if (FREE_HTML_TYPES.has(type)) {
            var html = normalizeFreeHtmlChunk(b);
            if (html)
                freeParts.push(html);
            continue;
        }
        if (type)
            blocks.push(b);
    }
    return { blocks: blocks, freeHtml: freeParts.join("\n") };
}
function coerceImageToPrototypeResult(parsed) {
    var _a, _b, _c;
    if (Array.isArray(parsed)) {
        if (!parsed.length)
            return null;
        var split = splitBlocksAndFreeHtml(parsed);
        if (!split.blocks.length && !split.freeHtml)
            return null;
        return split;
    }
    if (!parsed || typeof parsed !== "object")
        return null;
    var obj = parsed;
    var fromBlocks = Array.isArray(obj.blocks)
        ? splitBlocksAndFreeHtml(obj.blocks)
        : { blocks: [], freeHtml: "" };
    var topFree = normalizeFreeHtmlChunk((_c = (_b = (_a = obj.freeHtml) !== null && _a !== void 0 ? _a : obj.free_html) !== null && _b !== void 0 ? _b : obj.html) !== null && _c !== void 0 ? _c : "");
    var freeHtml = [topFree, fromBlocks.freeHtml].filter(Boolean).join("\n");
    var blocks = fromBlocks.blocks;
    if (!blocks.length && !freeHtml)
        return null;
    return { blocks: blocks, freeHtml: freeHtml };
}
/** 解析识图/合并结果：支持 {blocks,freeHtml} 对象，或兼容旧版纯数组 */
function parseImageToPrototypeResult(text) {
    var artifact = (0, skills_js_1.extractArtifact)(text) || text;
    var trimmed = artifact.trim();
    if (/^session_id:\s*\S+\s*$/i.test(trimmed)) {
        throw new Error("Agent 只返回了会话号、没有识图结果（可能卡住或未启用视觉）。请重试，或改用 Codex");
    }
    var candidates = __spreadArray([
        trimmed
    ], (trimmed.match(/```(?:json)?\s*([\s\S]*?)```/gi) || []).map(function (m) {
        return m.replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
    }), true);
    var objectMatch = trimmed.match(/\{[\s\S]*\}/);
    if (objectMatch)
        candidates.push(objectMatch[0]);
    var arrayMatch = trimmed.match(/\[[\s\S]*\]/);
    if (arrayMatch)
        candidates.push(arrayMatch[0]);
    for (var _i = 0, candidates_1 = candidates; _i < candidates_1.length; _i++) {
        var c = candidates_1[_i];
        try {
            var parsed = JSON.parse(c);
            var result = coerceImageToPrototypeResult(parsed);
            if (result)
                return result;
        }
        catch (_a) {
            /* try next */
        }
    }
    throw new Error("未能解析出原型组件。请确认 Hermes/Codex 支持识图，并换一张更清晰的截图重试");
}
/** @deprecated 兼容旧调用：只取 blocks */
function parseBlocksFromAgentText(text) {
    return parseImageToPrototypeResult(text).blocks;
}
function runAgentPrompt(opts) {
    return __awaiter(this, void 0, void 0, function () {
        var full, artifact, t0, tick, _a, _b, _c, ev, e_1_1;
        var _d, e_1, _e, _f;
        var _g;
        return __generator(this, function (_h) {
            switch (_h.label) {
                case 0:
                    (_g = opts.signal) === null || _g === void 0 ? void 0 : _g.throwIfAborted();
                    full = "";
                    artifact = null;
                    t0 = Date.now();
                    tick = setInterval(function () {
                        var _a;
                        try {
                            (_a = opts.onTick) === null || _a === void 0 ? void 0 : _a.call(opts, Math.round((Date.now() - t0) / 1000));
                        }
                        catch (_b) {
                            /* ignore */
                        }
                    }, 8000);
                    _h.label = 1;
                case 1:
                    _h.trys.push([1, , 14, 15]);
                    _h.label = 2;
                case 2:
                    _h.trys.push([2, 7, 8, 13]);
                    _a = true, _b = __asyncValues((0, runner_js_1.runGeneration)({
                        agent: opts.agent,
                        kind: "prototype",
                        prompt: opts.prompt,
                        brief: opts.brief,
                        streamOnly: true,
                        timeoutMs: opts.timeoutMs,
                        imagePaths: opts.imagePaths,
                        signal: opts.signal,
                    }));
                    _h.label = 3;
                case 3: return [4 /*yield*/, _b.next()];
                case 4:
                    if (!(_c = _h.sent(), _d = _c.done, !_d)) return [3 /*break*/, 6];
                    _f = _c.value;
                    _a = false;
                    ev = _f;
                    if (ev.type === "delta")
                        full += ev.text;
                    if (ev.type === "artifact")
                        artifact = ev.content;
                    if (ev.type === "error") {
                        throw new Error(ev.message || "识别失败");
                    }
                    _h.label = 5;
                case 5:
                    _a = true;
                    return [3 /*break*/, 3];
                case 6: return [3 /*break*/, 13];
                case 7:
                    e_1_1 = _h.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 13];
                case 8:
                    _h.trys.push([8, , 11, 12]);
                    if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 10];
                    return [4 /*yield*/, _e.call(_b)];
                case 9:
                    _h.sent();
                    _h.label = 10;
                case 10: return [3 /*break*/, 12];
                case 11:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 12: return [7 /*endfinally*/];
                case 13: return [3 /*break*/, 15];
                case 14:
                    clearInterval(tick);
                    return [7 /*endfinally*/];
                case 15: return [2 /*return*/, artifact || full];
            }
        });
    });
}
/** 展示名：步骤文案里用，避免出现小写 cursor */
function agentDisplayName(id) {
    if (id === "hermes")
        return "Hermes";
    if (id === "deepseek")
        return "DeepSeek";
    if (id === "codex")
        return "Codex";
    if (id === "cursor")
        return "Cursor";
    if (id === "openclaw")
        return "OpenClaw";
    if (id === "demo")
        return "演示模式";
    return String(id);
}
function ensureId(prefix) {
    return "".concat(prefix, "-").concat(Math.random().toString(36).slice(2, 8));
}
function tableColumns(b) {
    return Array.isArray(b.columns)
        ? b.columns
        : [];
}
function tableActions(b) {
    return Array.isArray(b.actions) ? b.actions.map(String) : [];
}
/**
 * 规范化工具栏按钮主/次样式。
 * 模型若漏写 style，按文案兜底；避免缺省时全部变成主按钮。
 */
function inferActionButtonStyle(style, title) {
    var s = String(style || "").trim().toLowerCase();
    if (s === "primary" ||
        s === "main" ||
        s === "primarybtn" ||
        s === "主" ||
        s === "主按钮" ||
        s === "强调") {
        return "primary";
    }
    if (s === "default" ||
        s === "secondary" ||
        s === "ghost" ||
        s === "outline" ||
        s === "次" ||
        s === "次按钮" ||
        s === "普通") {
        return "default";
    }
    var t = String(title || "").trim();
    // 查询/重置属于查询组件内置，不应作为工具栏 action；若仍漏网按次按钮处理
    if (/^(搜索|查询|重置)$/.test(t)) {
        return "default";
    }
    if (/^(新增|新建|创建|保存|确定|确认|提交|发布|立即)/.test(t)) {
        return "primary";
    }
    if (/重置|取消|导出|返回|关闭|批量解除|刷新|下载|清空/.test(t)) {
        return "default";
    }
    return "default";
}
/** 给识图/合并结果补全 action.style */
function ensureActionButtonStyles(blocks) {
    return dropQueryBuiltinActionBlocks(blocks).map(function (b) {
        if (b.type !== "action")
            return b;
        return __assign(__assign({}, b), { style: inferActionButtonStyle(b.style, b.title) });
    });
}
/**
 * 查询组件已自带「查询/重置/搜索」，识图再输出会错位。
 * 已是表格行内操作的文案也不应再占工具栏。
 */
function dropQueryBuiltinActionBlocks(blocks) {
    var tableActionNames = new Set();
    for (var _i = 0, blocks_1 = blocks; _i < blocks_1.length; _i++) {
        var b = blocks_1[_i];
        if (b.type !== "table")
            continue;
        for (var _a = 0, _b = tableActions(b); _a < _b.length; _a++) {
            var a = _b[_a];
            var n = String(a || "").trim();
            if (n)
                tableActionNames.add(n);
        }
    }
    return blocks.filter(function (b) {
        if (b.type !== "action")
            return true;
        var title = String(b.title || "").trim();
        if (/^(查询|重置|搜索)$/.test(title))
            return false;
        if (tableActionNames.has(title))
            return false;
        return true;
    });
}
/** 查询字段按标签去重（同一「订单号」只留一份） */
function dedupeQueryFieldsInBlocks(blocks) {
    var sawQuery = false;
    return blocks
        .map(function (b) {
        if (b.type !== "query")
            return b;
        if (sawQuery)
            return null; // 只保留第一份查询
        sawQuery = true;
        var fields = Array.isArray(b.fields)
            ? b.fields
            : [];
        var seen = new Set();
        var nextFields = [];
        for (var _i = 0, fields_1 = fields; _i < fields_1.length; _i++) {
            var f = fields_1[_i];
            var label = String(f.label || "")
                .trim()
                .replace(/[:：]\s*$/, "");
            if (!label)
                continue;
            var key = label.toLowerCase();
            if (seen.has(key))
                continue;
            seen.add(key);
            nextFields.push(__assign(__assign({}, f), { label: label }));
        }
        return __assign(__assign({}, b), { fields: nextFields });
    })
        .filter(Boolean);
}
/** 需求是否真的需要再跑一轮 Agent 合并（多数描述只是说明，本地补丁即可） */
function briefNeedsAgentMerge(brief) {
    var t = String(brief || "").trim();
    if (!t)
        return false;
    var _a = parseBriefIntents(t), queryAdds = _a.queryAdds, columnAdds = _a.columnAdds, actionAdds = _a.actionAdds;
    if (queryAdds.length || columnAdds.length || actionAdds.length)
        return true;
    return /删除|去掉|移除|改名|改为|改成|不要|取消显示|隐藏列|增加字段|新增字段/.test(t);
}
var UNSUPPORTED_LIST_RE = /甘特|gantt|时间轴|里程碑|看板|kanban|泳道|timeline|燃尽|热力|雷达图|饼图|折线|柱状|图表墙/i;
/** 系统「数据列表」表达不了的形态（甘特/看板等） */
function looksLikeUnsupportedListVisual(block, scopeTitle) {
    if (scopeTitle === void 0) { scopeTitle = ""; }
    if (block.type !== "table")
        return false;
    var title = "".concat(scopeTitle, " ").concat(String(block.title || ""));
    if (UNSUPPORTED_LIST_RE.test(title))
        return true;
    var labels = tableColumns(block)
        .map(function (c) { return String(c.label || ""); })
        .join(" ");
    if (UNSUPPORTED_LIST_RE.test(labels))
        return true;
    // 列名像任务+起止时间且很少业务列 → 更像甘特
    var cols = tableColumns(block)
        .map(function (c) { return String(c.label || "").trim(); })
        .filter(function (l) { return l && !/操作/.test(l); });
    var hasTask = cols.some(function (l) { return /任务|事项|活动|名称|标题/.test(l); });
    var hasTime = cols.some(function (l) {
        return /开始|结束|工期|进度|计划开始|计划结束|实际开始|实际结束/.test(l);
    });
    // 影响范围名含看板/甘特，且表结构像任务时间轴时，才降级（避免普通业务表误杀）
    if (hasTask &&
        hasTime &&
        cols.length <= 6 &&
        /甘特|gantt|看板|看版|时间轴|排期/i.test(scopeTitle)) {
        return true;
    }
    return false;
}
/** 把不支持的 table 转成带样式的 freeHtml 示意（甘特/看板） */
function buildStyledUnsupportedListHtml(block) {
    var title = String(block.title || "数据视图").trim() || "数据视图";
    var cols = tableColumns(block)
        .map(function (c) { return String(c.label || "").trim(); })
        .filter(function (l) { return l && !/操作/.test(l); });
    var isKanban = /看板|kanban|泳道/i.test("".concat(title, " ").concat(cols.join(" ")));
    var rows = ["示例任务 A", "示例任务 B", "示例任务 C"];
    if (isKanban) {
        var lanes = cols.length >= 2 ? cols.slice(0, 4) : ["待处理", "进行中", "已完成"];
        var laneHtml = lanes
            .map(function (lane, i) { return "<div style=\"flex:1;min-width:140px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px\">\n  <div style=\"font-size:13px;font-weight:600;color:#334155;margin-bottom:8px\">".concat(escapeHtml(lane), "</div>\n  <div style=\"background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px;font-size:12px;color:#475569;margin-bottom:6px\">").concat(escapeHtml(rows[i % rows.length]), "</div>\n  <div style=\"background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px;font-size:12px;color:#94a3b8\">\u5361\u7247\u793A\u610F</div>\n</div>"); })
            .join("\n");
        return "<div class=\"pm-ai-chart pm-ai-kanban\" style=\"background:#fff;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden\">\n  <div style=\"padding:12px 14px;border-bottom:1px solid #f1f5f9;font-size:14px;font-weight:600;color:#0f172a\">".concat(escapeHtml(title), "</div>\n  <div style=\"display:flex;gap:10px;padding:12px;overflow-x:auto\">").concat(laneHtml, "</div>\n</div>");
    }
    // 默认甘特/时间轴示意
    var bars = [
        { name: rows[0], left: 8, width: 42, color: "#3b82f6" },
        { name: rows[1], left: 22, width: 36, color: "#10b981" },
        { name: rows[2], left: 40, width: 28, color: "#f59e0b" },
    ];
    var barHtml = bars
        .map(function (b) { return "<div style=\"display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #f1f5f9\">\n  <div style=\"width:96px;flex-shrink:0;font-size:12px;color:#334155\">".concat(escapeHtml(b.name), "</div>\n  <div style=\"flex:1;position:relative;height:22px;background:linear-gradient(90deg,#f8fafc 0%,#f1f5f9 100%);border-radius:4px\">\n    <div style=\"position:absolute;left:").concat(b.left, "%;width:").concat(b.width, "%;top:4px;height:14px;border-radius:4px;background:").concat(b.color, ";opacity:.92\"></div>\n  </div>\n</div>"); })
        .join("\n");
    var colHint = cols.length
        ? "<div style=\"font-size:11px;color:#94a3b8;padding:0 14px 8px\">\u5B57\u6BB5\u793A\u610F\uFF1A".concat(escapeHtml(cols.slice(0, 6).join(" · ")), "</div>")
        : "";
    return "<div class=\"pm-ai-chart pm-ai-gantt\" style=\"background:#fff;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden\">\n  <div style=\"padding:12px 14px;border-bottom:1px solid #f1f5f9;font-size:14px;font-weight:600;color:#0f172a\">".concat(escapeHtml(title), "</div>\n  ").concat(colHint, "\n  <div style=\"padding:4px 14px 12px\">").concat(barHtml, "</div>\n</div>");
}
function escapeHtml(s) {
    return String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}
/**
 * 把系统列表表达不了的 table 挪到 freeHtml（带样式），避免落成空白无样式表格。
 */
function promoteUnsupportedTablesToFreeHtml(result, scopeTitle) {
    if (scopeTitle === void 0) { scopeTitle = ""; }
    var keep = [];
    var freeParts = [];
    if (result.freeHtml.trim())
        freeParts.push(result.freeHtml.trim());
    for (var _i = 0, _a = result.blocks; _i < _a.length; _i++) {
        var b = _a[_i];
        if (looksLikeUnsupportedListVisual(b, scopeTitle)) {
            freeParts.push(buildStyledUnsupportedListHtml(b));
            continue;
        }
        keep.push(b);
    }
    // freeHtml 若几乎无样式且只是裸文本，包一层卡片
    var freeHtml = freeParts
        .map(function (chunk) { return ensureFreeHtmlHasBasicStyle(chunk); })
        .filter(Boolean)
        .join("\n");
    return {
        blocks: dedupeQueryFieldsInBlocks(dropQueryBuiltinActionBlocks(keep)),
        freeHtml: freeHtml,
    };
}
/** freeHtml 太「裸」时补一层卡片壳，避免预览像没样式 */
function ensureFreeHtmlHasBasicStyle(html) {
    var s = String(html || "").trim();
    if (!s)
        return "";
    if (/style\s*=|pm-ai-chart|border-radius|background\s*:/i.test(s))
        return s;
    // 已有复杂结构则只加外层
    return "<div class=\"pm-ai-chart\" style=\"background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:12px 14px;color:#334155;font-size:13px;line-height:1.5\">".concat(s, "</div>");
}
/** 识图/合并结果统一清洗 */
function normalizeImageToPrototypeResult(result, scopeTitle) {
    if (scopeTitle === void 0) { scopeTitle = ""; }
    var blocks = dedupeQueryFieldsInBlocks(ensureActionButtonStyles(result.blocks));
    return promoteUnsupportedTablesToFreeHtml({ blocks: blocks, freeHtml: sanitizeImageToPrototypeFreeHtml(result.freeHtml) }, scopeTitle);
}
/** 合并后：若新结果丢掉了识图里的 style，用识图结果补回 */
function restoreActionStylesFromRecognized(recognized, merged) {
    var orig = recognized.filter(function (b) { return b.type === "action"; });
    if (!orig.length)
        return merged;
    return merged.map(function (b) {
        if (b.type !== "action")
            return b;
        var hit = orig.find(function (o) { return String(o.id || "") === String(b.id || ""); }) ||
            orig.find(function (o) { return String(o.title || "") === String(b.title || ""); });
        if (!hit)
            return b;
        var hasStyle = String(b.style || "").trim() !== "";
        if (hasStyle)
            return b;
        return __assign(__assign({}, b), { style: hit.style });
    });
}
/** 合并结果若丢掉识图列过多，视为失败 */
function isMergeTooDestructive(recognized, merged) {
    var origTable = recognized.find(function (b) { return b.type === "table"; });
    var newTable = merged.find(function (b) { return b.type === "table"; });
    if (!origTable)
        return false;
    if (!newTable)
        return true;
    var origCols = tableColumns(origTable)
        .map(function (c) { return String(c.label || "").trim(); })
        .filter(Boolean);
    var newCols = new Set(tableColumns(newTable)
        .map(function (c) { return String(c.label || "").trim(); })
        .filter(Boolean));
    if (!origCols.length)
        return false;
    var kept = origCols.filter(function (c) { return newCols.has(c); }).length;
    return kept / origCols.length < 0.6;
}
/** 把识图里有、合并结果丢掉的列/操作补回去；保证有行操作时存在「操作」列 */
function reconcileWithRecognized(recognized, merged) {
    var next = JSON.parse(JSON.stringify(merged));
    var origTable = recognized.find(function (b) { return b.type === "table"; });
    var newTable = next.find(function (b) { return b.type === "table"; });
    if (origTable && newTable) {
        var origCols = tableColumns(origTable);
        var cols = tableColumns(newTable);
        var have = new Set(cols.map(function (c) { return String(c.label || "").trim(); }));
        for (var _i = 0, origCols_1 = origCols; _i < origCols_1.length; _i++) {
            var c = origCols_1[_i];
            var label = String(c.label || "").trim();
            if (label && !have.has(label)) {
                var opIdx = cols.findIndex(function (x) {
                    return /操作/.test(String(x.label || ""));
                });
                var copy = __assign(__assign({}, c), { id: c.id || ensureId("c") });
                if (opIdx >= 0)
                    cols.splice(opIdx, 0, copy);
                else
                    cols.push(copy);
                have.add(label);
            }
        }
        var origActs = tableActions(origTable);
        var acts = tableActions(newTable);
        for (var _a = 0, origActs_1 = origActs; _a < origActs_1.length; _a++) {
            var a = origActs_1[_a];
            if (a && !acts.includes(a))
                acts.push(a);
        }
        // 有行内操作则必须有操作列
        if (acts.length && !cols.some(function (c) { return /操作/.test(String(c.label || "")); })) {
            cols.push({ id: ensureId("c"), label: "操作" });
        }
        newTable.columns = cols;
        newTable.actions = acts;
    }
    var origQuery = recognized.find(function (b) { return b.type === "query"; });
    var newQuery = next.find(function (b) { return b.type === "query"; });
    if (origQuery && newQuery) {
        var fields = Array.isArray(newQuery.fields) ? newQuery.fields : [];
        var have = new Set(fields.map(function (f) { return String(f.label || "").trim(); }));
        for (var _b = 0, _c = origQuery.fields || []; _b < _c.length; _b++) {
            var f = _c[_b];
            var label = String(f.label || "").trim();
            if (label && !have.has(label)) {
                fields.push(__assign(__assign({}, f), { id: f.id || ensureId("f") }));
                have.add(label);
            }
        }
        newQuery.fields = fields;
    }
    return next;
}
/** 从需求描述解析「加到查询 / 列表列 / 行操作」三类意图（按分句，保守） */
function parseBriefIntents(brief) {
    var queryAdds = [];
    var columnAdds = [];
    var actionAdds = [];
    if (!brief.trim())
        return { queryAdds: queryAdds, columnAdds: columnAdds, actionAdds: actionAdds };
    var pushUnique = function (arr, v) {
        var s = v.trim();
        if (s.length < 2 || s.length > 16)
            return;
        if (/^(字段|列|查询|操作|按钮|的)$/.test(s))
            return;
        if (!arr.includes(s))
            arr.push(s);
    };
    var cleanLabel = function (raw) {
        return String(raw || "")
            .replace(/^(的)/, "")
            .replace(/(字段|列|的查询|查询|的操作|操作|按钮)$/g, "")
            .trim();
    };
    // 先按中文逗号/句号切开，避免跨句误匹配
    var clauses = brief
        .split(/[，。；;\n]+/)
        .map(function (s) { return s.trim(); })
        .filter(Boolean);
    for (var _i = 0, clauses_1 = clauses; _i < clauses_1.length; _i++) {
        var clause = clauses_1[_i];
        var addIdx = clause.search(/新增|增加|加上|添加/);
        if (addIdx < 0)
            continue;
        var head = clause.slice(0, addIdx);
        var tail = clause.slice(addIdx).replace(/^(新增|增加|加上|添加)\s*/, "");
        var items = tail
            .split(/[、,/和与及]/)
            .map(function (x) { return x.trim(); })
            .filter(Boolean);
        var toQuery = /查询/.test(head) || /^查询/.test(clause);
        var toActionOnly = (/^操作/.test(clause) || /操作(?:项|按钮)?$/.test(head.trim())) &&
            !/查询|列表/.test(head);
        var toList = /列表|表格|表头/.test(head) || /^列表/.test(clause);
        for (var _a = 0, items_2 = items; _a < items_2.length; _a++) {
            var item = items_2[_a];
            // 「产品型号的操作」→ 行操作，不是列
            if (/的操作$/.test(item) ||
                (/操作$/.test(item) && !/字段|列/.test(item))) {
                pushUnique(actionAdds, cleanLabel(item));
                continue;
            }
            if (toQuery) {
                pushUnique(queryAdds, cleanLabel(item));
                continue;
            }
            if (toActionOnly) {
                pushUnique(actionAdds, cleanLabel(item));
                continue;
            }
            if (toList) {
                pushUnique(columnAdds, cleanLabel(item));
                continue;
            }
        }
    }
    // 专名兜底（仅当对应上下文出现）
    if (/查询/.test(brief) && /MSKU/.test(brief))
        pushUnique(queryAdds, "MSKU");
    if (/列表/.test(brief) && /MSKU/.test(brief))
        pushUnique(columnAdds, "MSKU");
    if (/查询/.test(brief) && /产品型号/.test(brief)) {
        pushUnique(queryAdds, "产品型号");
    }
    if (/绑定产品型号/.test(brief))
        pushUnique(actionAdds, "绑定产品型号");
    return { queryAdds: queryAdds, columnAdds: columnAdds, actionAdds: actionAdds };
}
/**
 * 本地保守合并：只按解析出的意图追加，不重写识图表头
 */
function applyBriefHintsLocally(blocks, brief) {
    var next = JSON.parse(JSON.stringify(blocks));
    var _a = parseBriefIntents(brief), queryAdds = _a.queryAdds, columnAdds = _a.columnAdds, actionAdds = _a.actionAdds;
    if (!queryAdds.length && !columnAdds.length && !actionAdds.length) {
        return next;
    }
    var query = next.find(function (b) { return b.type === "query"; });
    var table = next.find(function (b) { return b.type === "table"; });
    if (queryAdds.length) {
        if (!query) {
            query = {
                id: ensureId("q"),
                type: "query",
                title: "查询条件",
                fields: [],
            };
            next.unshift(query);
        }
        var fields = Array.isArray(query.fields) ? query.fields : [];
        var _loop_1 = function (label) {
            if (fields.some(function (f) { return String(f.label || "") === label; }))
                return "continue";
            fields.push(__assign({ id: ensureId("f"), label: /时间|日期/.test(label) ? "时间" : label, control: /时间|日期/.test(label) ? "daterange" : "input" }, (/时间|日期/.test(label)
                ? {
                    options: ["创建时间", "更新时间", "完成时间"].includes(label)
                        ? ["创建时间", "更新时间", "完成时间"]
                        : [label, "创建时间", "更新时间", "完成时间"],
                    sample: label === "时间" || label === "日期" ? "创建时间" : label,
                }
                : {})));
        };
        for (var _i = 0, queryAdds_1 = queryAdds; _i < queryAdds_1.length; _i++) {
            var label = queryAdds_1[_i];
            _loop_1(label);
        }
        query.fields = fields;
    }
    if (columnAdds.length || actionAdds.length) {
        if (!table) {
            table = {
                id: ensureId("t"),
                type: "table",
                title: "数据列表",
                columns: [{ id: ensureId("c"), label: "操作" }],
                actions: [],
                actionModals: {},
            };
            next.push(table);
        }
        var cols = Array.isArray(table.columns) ? table.columns : [];
        var _loop_2 = function (label) {
            if (cols.some(function (c) { return String(c.label || "") === label; }))
                return "continue";
            var opIdx = cols.findIndex(function (c) { return /操作/.test(String(c.label || "")); });
            var col = { id: ensureId("c"), label: label };
            if (opIdx >= 0)
                cols.splice(opIdx, 0, col);
            else
                cols.push(col);
        };
        for (var _b = 0, columnAdds_1 = columnAdds; _b < columnAdds_1.length; _b++) {
            var label = columnAdds_1[_b];
            _loop_2(label);
        }
        var actions = Array.isArray(table.actions) ? table.actions.map(String) : [];
        for (var _c = 0, actionAdds_1 = actionAdds; _c < actionAdds_1.length; _c++) {
            var label = actionAdds_1[_c];
            if (!actions.includes(label))
                actions.push(label);
        }
        if (actions.length && !cols.some(function (c) { return /操作/.test(String(c.label || "")); })) {
            cols.push({ id: ensureId("c"), label: "操作" });
        }
        table.columns = cols;
        table.actions = actions;
    }
    return next;
}
/**
 * 图片转原型：
 * 1) 严格识图（优先系统组件，无对应组件则 freeHtml）
 * 2) 合并需求（失败则本地保守补丁）；合并过猛则回退并补丁
 */
function runImageToPrototype(opts) {
    return __awaiter(this, void 0, void 0, function () {
        var brief, logic, report, cache, cacheKey, accepted, hit, result, _i, _a, phase, validated, filePath, cleanupPaths, tmpGuess, started, scopeTitle, visionAgent_1, recognitionPrompt_1, recognizeText, recognizedResult, needAgentMerge, patched_1, mergeText, merged, err_1, patched, err_2, _b, cleanupPaths_1, p;
        var _c, _d, _e, _f, _g, _h;
        return __generator(this, function (_j) {
            switch (_j.label) {
                case 0:
                    (_c = opts.signal) === null || _c === void 0 ? void 0 : _c.throwIfAborted();
                    brief = opts.brief.trim();
                    if (!brief)
                        throw new Error("请填写需求描述");
                    if (!opts.imageDataUrl.startsWith("data:image/")) {
                        throw new Error("请上传界面截图");
                    }
                    logic = opts.logic;
                    report = function (p) {
                        var _a;
                        try {
                            logic === null || logic === void 0 ? void 0 : logic.flush();
                            var percent = logic
                                ? Math.max(p.percent, (0, agentLogicSteps_js_1.percentFromLogicSteps)(logic.steps))
                                : p.percent;
                            (_a = opts.onProgress) === null || _a === void 0 ? void 0 : _a.call(opts, __assign(__assign({}, p), { percent: percent }));
                        }
                        catch (_b) {
                            /* ignore listener errors */
                        }
                    };
                    if (opts.agent === "demo") {
                        throw new Error("演示模式无法查看图片。请在设置中切换为 Hermes 或 Codex（需支持视觉的模型），再点「图片转原型」");
                    }
                    cacheKey = '';
                    if (opts.cacheScope) {
                        try {
                            cache = new generationArtifactCache_js_1.GenerationArtifactCache((0, db_js_1.getDb)());
                            cacheKey = (0, generationArtifactCache_js_1.generationCacheKey)({ entry: 'image-components', scope: opts.cacheScope, agent: opts.agent, settings: (0, settings_js_1.loadAgentSettings)()[opts.agent], brief: brief, scopeTitle: opts.scopeTitle, image: opts.imageDataUrl });
                        }
                        catch (_k) {
                            cache = undefined;
                        }
                    }
                    accepted = function (value) { var _a; (_a = opts.signal) === null || _a === void 0 ? void 0 : _a.throwIfAborted(); logic === null || logic === void 0 ? void 0 : logic.start('validate', '正在本地编译组件和交互结构'); (0, compileComponentsPrototype_ts_1.compileComponentsPrototype)({ pages: [{ title: opts.scopeTitle || '当前页', blocks: value.blocks, freeHtml: value.freeHtml }] }); logic === null || logic === void 0 ? void 0 : logic.done('validate', '本地编译通过'); try {
                        if (cache && opts.cacheScope)
                            cache.put(opts.cacheScope.owner, cacheKey, JSON.stringify(value));
                    }
                    catch (_b) { } return value; };
                    if (cache && opts.cacheScope) {
                        try {
                            hit = cache.get(opts.cacheScope.owner, cacheKey);
                            if (hit) {
                                result = normalizeImageToPrototypeResult(parseImageToPrototypeResult(hit), opts.scopeTitle);
                                if (!result.blocks.length && !result.freeHtml.trim())
                                    throw Error('empty cached result');
                                (_d = opts.signal) === null || _d === void 0 ? void 0 : _d.throwIfAborted();
                                for (_i = 0, _a = ['prepare', 'plan', 'recognize', 'merge']; _i < _a.length; _i++) {
                                    phase = _a[_i];
                                    logic === null || logic === void 0 ? void 0 : logic.skip(phase, '复用同版本、同截图和需求的已校验结果');
                                }
                                validated = accepted(result);
                                report({ percent: 88, message: '已复用识图结果，等待客户端保存', step: 'done' });
                                return [2 /*return*/, validated];
                            }
                        }
                        catch (_l) {
                            (_e = opts.signal) === null || _e === void 0 ? void 0 : _e.throwIfAborted();
                            try {
                                cache.delete(opts.cacheScope.owner, cacheKey);
                            }
                            catch ( /* 缓存不可用不阻断生成 */_m) { /* 缓存不可用不阻断生成 */ }
                        }
                    }
                    logic === null || logic === void 0 ? void 0 : logic.start("prepare", "正在准备截图…");
                    report({ percent: 6, message: "正在准备截图…", step: "prepare" });
                    filePath = writeImageTempFile(opts.imageDataUrl, opts.imageName, {
                        forHermes: opts.agent === "hermes",
                    }).filePath;
                    cleanupPaths = new Set([filePath]);
                    tmpGuess = node_path_1.default.join(node_os_1.default.tmpdir(), node_path_1.default.basename(filePath));
                    if (tmpGuess !== filePath && node_fs_1.default.existsSync(tmpGuess)) {
                        cleanupPaths.add(tmpGuess);
                    }
                    logic === null || logic === void 0 ? void 0 : logic.done("prepare");
                    started = Date.now();
                    scopeTitle = opts.scopeTitle || "当前页";
                    console.log("[image-to-prototype] start agent=".concat(opts.agent, " scope=").concat(scopeTitle, " image=").concat(filePath));
                    _j.label = 1;
                case 1:
                    _j.trys.push([1, 7, 8, 9]);
                    visionAgent_1 = opts.agent;
                    console.log("[image-to-prototype] visionAgent=".concat(visionAgent_1, " mergeAgent=").concat(opts.agent));
                    logic === null || logic === void 0 ? void 0 : logic.start('plan', '确定识图范围和结构化输出协议');
                    recognitionPrompt_1 = buildRecognizeFromImagePrompt({ scopeTitle: scopeTitle, imagePath: filePath });
                    logic === null || logic === void 0 ? void 0 : logic.done('plan');
                    logic === null || logic === void 0 ? void 0 : logic.start("recognize", "".concat(agentDisplayName(visionAgent_1), " \u8BC6\u56FE\u4E2D\u2026"));
                    report({
                        percent: 12,
                        message: "\u6B63\u5728\u8BC6\u56FE\uFF08".concat(agentDisplayName(visionAgent_1), "\uFF0C\u4F18\u5148\u7CFB\u7EDF\u7EC4\u4EF6\uFF09\u2026"),
                        step: "recognize",
                    });
                    console.log("[image-to-prototype] step1 recognize image…");
                    return [4 /*yield*/, (0, transientNetwork_js_1.retryRecognition)(function (remainingMs) { return runAgentPrompt({
                            agent: visionAgent_1,
                            signal: opts.signal,
                            prompt: recognitionPrompt_1,
                            brief: "\u4E25\u683C\u8BC6\u56FE\uFF1A".concat(scopeTitle),
                            timeoutMs: remainingMs,
                            imagePaths: [filePath],
                            onTick: function (sec) {
                                // 识图阶段：12% → 52%，并刷新文案避免像卡住
                                var pct = Math.min(52, 12 + Math.floor(sec / 5));
                                report({
                                    percent: pct,
                                    message: "\u6B63\u5728\u8BC6\u56FE\uFF08".concat(agentDisplayName(visionAgent_1), "\uFF0C\u5DF2 ").concat(sec, " \u79D2\uFF09\u2026"),
                                    step: "recognize",
                                });
                            },
                        }); }, RECOGNIZE_TIMEOUT_MS, function () {
                            report({ percent: 12, step: "recognize", message: "".concat(agentDisplayName(visionAgent_1), " \u8FDE\u63A5\u8D85\u65F6\uFF0C\u6B63\u5728\u81EA\u52A8\u91CD\u8BD5\u8BC6\u56FE\uFF081/1\uFF09\u2026") });
                        }, 1500, opts.signal)];
                case 2:
                    recognizeText = _j.sent();
                    (_f = opts.signal) === null || _f === void 0 ? void 0 : _f.throwIfAborted();
                    recognizedResult = parseImageToPrototypeResult(recognizeText);
                    if (!recognizedResult.blocks.length && !recognizedResult.freeHtml) {
                        throw new Error("识图未得到任何组件或自由 HTML，请换更清晰的截图后重试");
                    }
                    // 识图后本地校正：操作列、样式、查询去重、甘特/看板→带样式 freeHtml
                    recognizedResult = normalizeImageToPrototypeResult({
                        blocks: reconcileWithRecognized(recognizedResult.blocks, recognizedResult.blocks),
                        freeHtml: recognizedResult.freeHtml,
                    }, scopeTitle);
                    logic === null || logic === void 0 ? void 0 : logic.done("recognize", "\u5DF2\u8BC6\u522B ".concat(recognizedResult.blocks.length, " \u4E2A\u7CFB\u7EDF\u7EC4\u4EF6"));
                    if (recognizedResult.freeHtml.trim()) {
                        logic === null || logic === void 0 ? void 0 : logic.done("free", "含自由 HTML 区域");
                    }
                    else {
                        logic === null || logic === void 0 ? void 0 : logic.skip("free", "本页均可映射为系统组件");
                    }
                    console.log("[image-to-prototype] step1 ok blocks=".concat(recognizedResult.blocks.length, " freeHtml=").concat(recognizedResult.freeHtml ? "yes" : "no", " ms=").concat(Date.now() - started));
                    needAgentMerge = briefNeedsAgentMerge(brief);
                    if (!needAgentMerge) {
                        logic === null || logic === void 0 ? void 0 : logic.start("merge", "按需求描述执行本地交互补丁");
                        patched_1 = normalizeImageToPrototypeResult({
                            blocks: applyBriefHintsLocally(recognizedResult.blocks, brief),
                            freeHtml: recognizedResult.freeHtml,
                        }, scopeTitle);
                        console.log("[image-to-prototype] skip agent merge (local only) blocks=".concat(patched_1.blocks.length, " ms=").concat(Date.now() - started));
                        logic === null || logic === void 0 ? void 0 : logic.done("merge", "需求无结构改动，已跳过二次合并");
                        // 保存阶段由客户端事务提交确认。
                        report({
                            percent: 88,
                            message: "识图完成，正在返回结果…",
                            step: "done",
                        });
                        return [2 /*return*/, accepted(patched_1)];
                    }
                    logic === null || logic === void 0 ? void 0 : logic.start("merge", "正在叠加需求描述…");
                    report({
                        percent: 58,
                        message: "\u8BC6\u56FE\u5B8C\u6210\uFF08".concat(recognizedResult.blocks.length, " \u4E2A\u7EC4\u4EF6").concat(recognizedResult.freeHtml ? " + 自由HTML" : "", "\uFF09\uFF0C\u6B63\u5728\u5408\u5E76\u9700\u6C42\u63CF\u8FF0\u2026"),
                        step: "merge",
                    });
                    console.log("[image-to-prototype] step2 merge brief into blocks…");
                    _j.label = 3;
                case 3:
                    _j.trys.push([3, 5, , 6]);
                    return [4 /*yield*/, runAgentPrompt({
                            agent: opts.agent,
                            signal: opts.signal,
                            prompt: buildMergeBriefIntoBlocksPrompt({
                                scopeTitle: scopeTitle,
                                brief: brief,
                                recognizedJson: JSON.stringify({
                                    blocks: recognizedResult.blocks,
                                    freeHtml: recognizedResult.freeHtml,
                                }, null, 2),
                            }),
                            brief: brief,
                            timeoutMs: ADJUST_TIMEOUT_MS,
                            onTick: function (sec) {
                                var pct = Math.min(82, 58 + Math.floor(sec / 4));
                                report({
                                    percent: pct,
                                    message: "\u6B63\u5728\u5408\u5E76\u9700\u6C42\u63CF\u8FF0\uFF08\u5DF2 ".concat(sec, " \u79D2\uFF09\u2026"),
                                    step: "merge",
                                });
                            },
                        })];
                case 4:
                    mergeText = _j.sent();
                    (_g = opts.signal) === null || _g === void 0 ? void 0 : _g.throwIfAborted();
                    merged = parseImageToPrototypeResult(mergeText);
                    if (merged.blocks.length || merged.freeHtml) {
                        if (recognizedResult.blocks.length &&
                            isMergeTooDestructive(recognizedResult.blocks, merged.blocks)) {
                            console.warn("[image-to-prototype] step2 too destructive, use local patch on recognized");
                            merged = {
                                blocks: applyBriefHintsLocally(recognizedResult.blocks, brief),
                                freeHtml: recognizedResult.freeHtml || merged.freeHtml,
                            };
                        }
                        else {
                            merged = {
                                blocks: reconcileWithRecognized(recognizedResult.blocks, merged.blocks.length
                                    ? merged.blocks
                                    : recognizedResult.blocks),
                                freeHtml: merged.freeHtml || recognizedResult.freeHtml,
                            };
                            merged = {
                                blocks: applyBriefHintsLocally(merged.blocks, brief),
                                freeHtml: merged.freeHtml,
                            };
                        }
                        merged = normalizeImageToPrototypeResult({
                            blocks: restoreActionStylesFromRecognized(recognizedResult.blocks, merged.blocks),
                            freeHtml: merged.freeHtml,
                        }, scopeTitle);
                        console.log("[image-to-prototype] step2 ok blocks=".concat(merged.blocks.length, " freeHtml=").concat(merged.freeHtml ? "yes" : "no", " ms=").concat(Date.now() - started));
                        logic === null || logic === void 0 ? void 0 : logic.done("merge", "需求已合并");
                        // 保存阶段由客户端事务提交确认。
                        report({
                            percent: 88,
                            message: "需求已合并，正在返回结果…",
                            step: "done",
                        });
                        return [2 /*return*/, accepted(merged)];
                    }
                    return [3 /*break*/, 6];
                case 5:
                    err_1 = _j.sent();
                    (_h = opts.signal) === null || _h === void 0 ? void 0 : _h.throwIfAborted();
                    console.warn("[image-to-prototype] step2 merge failed, local conservative patch", err_1 instanceof Error ? err_1.message : err_1);
                    return [3 /*break*/, 6];
                case 6:
                    patched = normalizeImageToPrototypeResult({
                        blocks: applyBriefHintsLocally(recognizedResult.blocks, brief),
                        freeHtml: recognizedResult.freeHtml,
                    }, scopeTitle);
                    console.log("[image-to-prototype] fallback blocks=".concat(patched.blocks.length, " freeHtml=").concat(patched.freeHtml ? "yes" : "no", " ms=").concat(Date.now() - started));
                    logic === null || logic === void 0 ? void 0 : logic.done("merge", "已用本地规则合并需求");
                    // 保存阶段由客户端事务提交确认。
                    report({
                        percent: 88,
                        message: "已用本地规则合并需求，正在返回结果…",
                        step: "done",
                    });
                    return [2 /*return*/, accepted(patched)];
                case 7:
                    err_2 = _j.sent();
                    logic === null || logic === void 0 ? void 0 : logic.failRunning(err_2 instanceof Error ? err_2.message : String(err_2));
                    console.error("[image-to-prototype] fail ms=".concat(Date.now() - started), err_2 instanceof Error ? err_2.message : err_2);
                    throw err_2;
                case 8:
                    for (_b = 0, cleanupPaths_1 = cleanupPaths; _b < cleanupPaths_1.length; _b++) {
                        p = cleanupPaths_1[_b];
                        try {
                            node_fs_1.default.unlinkSync(p);
                        }
                        catch (_o) {
                            /* ignore */
                        }
                    }
                    return [7 /*endfinally*/];
                case 9: return [2 /*return*/];
            }
        });
    });
}
