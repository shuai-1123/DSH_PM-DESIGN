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
exports.XiaopAttachments = exports.FILE_TYPES = void 0;
exports.attachmentDependencies = attachmentDependencies;
exports.extractAttachment = extractAttachment;
var node_crypto_1 = require("node:crypto");
var node_worker_threads_1 = require("node:worker_threads");
var node_module_1 = require("node:module");
var node_path_1 = require("node:path");
var node_fs_1 = require("node:fs");
var config_js_1 = require("./config.js");
var require = (0, node_module_1.createRequire)(import.meta.url);
var MAX = 8 * 1024 * 1024;
exports.FILE_TYPES = /\.(txt|md|markdown|csv|json|html|xml|yaml|yml|pdf|docx|xlsx|pptx|png|jpe?g|webp)$/i;
/** Text attachments must not depend on PDF/OCR components being installed. */
function attachmentDependencies(extension, resolve) {
    if (resolve === void 0) { resolve = function (id) { return require.resolve(id); }; }
    var dependencies = {};
    try {
        if (extension === '.pdf')
            dependencies.pdf = resolve('pdf-parse');
        if (/\.(pdf|png|jpg|jpeg|webp)$/.test(extension))
            dependencies.tesseract = resolve('tesseract.js');
        if (/\.(docx|xlsx|pptx)$/.test(extension))
            dependencies.unzipper = resolve('unzipper');
    }
    catch (_a) {
        throw new Error('附件解析组件未就绪，请更新服务后重试');
    }
    return dependencies;
}
function extractAttachment(name, content) {
    return __awaiter(this, void 0, void 0, function () {
        var bytes, extension, cache, source;
        return __generator(this, function (_a) {
            if (!exports.FILE_TYPES.test(name) || typeof content !== 'string' || content.length > Math.ceil(MAX * 4 / 3) + 4 || !content || !/^[A-Za-z0-9+/]*={0,2}$/.test(content))
                throw new Error('文件格式无效或超过 8MB');
            bytes = Buffer.from(content, 'base64');
            if (bytes.length > MAX)
                throw new Error('附件超过 8MB');
            extension = node_path_1.default.extname(name).toLowerCase();
            cache = node_path_1.default.join(config_js_1.DATA_DIR, 'xiaop-ocr-models');
            node_fs_1.default.mkdirSync(cache, { recursive: true, mode: 448 });
            source = "\n const {parentPort,workerData}=require('node:worker_threads');\n const bytes=Buffer.from(workerData.bytes);let ocr;\n const strip=s=>s.replace(/<[^>]*>/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'\"').replace(/\\s+/g,' ').trim();\n async function recognize(image){ocr ||= await require(workerData.tesseract).createWorker(['eng','chi_sim'],1,{cachePath:workerData.cache,logger:()=>{}});return (await ocr.recognize(image)).data.text;}\n (async()=>{let text='',notice='';\n  if(workerData.extension==='.pdf'){\n   if(bytes.subarray(0,5).toString()!=='%PDF-')throw Error('PDF \u6587\u4EF6\u5934\u65E0\u6548');\n   const {PDFParse}=require(workerData.pdf);const parser=new PDFParse({data:new Uint8Array(bytes),isEvalSupported:false});\n   try{const result=await parser.getText({first:30});text=result.text;notice=result.total>30?'\u4EC5\u63D0\u53D6\u524D 30 \u9875':'';\n    if(text.replace(/--.*?--/g,'').trim().length<30){const images=await parser.getScreenshot({first:3,desiredWidth:1400,imageDataUrl:false});text='';for(const page of images.pages)text+=await recognize(page.data)+'\\n';notice='\u626B\u63CF\u4EF6\uFF1A\u4EC5\u8BC6\u522B\u524D 3 \u9875\u6587\u5B57\uFF0C\u56FE\u5F62\u4E0E\u5E03\u5C40\u672A\u5B8C\u6574\u8BC6\u522B';}\n   }finally{await parser.destroy();}\n  }else if(/\\.(png|jpg|jpeg|webp)$/.test(workerData.extension)){\n   text=await recognize(bytes);notice='\u56FE\u7247\u6587\u5B57\u8BC6\u522B\uFF08OCR\uFF09\uFF1B\u53EF\u5206\u6790\u6587\u5B57\u5185\u5BB9\uFF0C\u4E0D\u80FD\u636E\u6B64\u5224\u65AD\u5B8C\u6574\u89C6\u89C9\u5E03\u5C40\u6216\u65E0\u6587\u5B57\u56FE\u50CF';\n  }else if(/\\.(docx|xlsx|pptx)$/.test(workerData.extension)){\n   const archive=await require(workerData.unzipper).Open.buffer(bytes);if(archive.files.length>2000)throw Error('\u6587\u6863\u5305\u542B\u8FC7\u591A\u6587\u4EF6');\n   const selected=archive.files.filter(f=>/^(word\\/document.xml|xl\\/sharedStrings.xml|xl\\/worksheets\\/sheet\\d+.xml|ppt\\/slides\\/slide\\d+.xml)$/.test(f.path)).slice(0,40);\n   let total=0;const documents=new Map();\n   for(const file of selected){if(file.uncompressedSize>8000000)throw Error('\u6587\u6863\u89E3\u538B\u540E\u8FC7\u5927');let chunks=[],size=0;\n    for await(const chunk of file.stream()){size+=chunk.length;total+=chunk.length;if(size>8000000||total>16000000)throw Error('\u6587\u6863\u89E3\u538B\u540E\u8FC7\u5927');chunks.push(chunk);}\n    const xml=Buffer.concat(chunks).toString('utf8');documents.set(file.path,xml);\n   }\n   if(workerData.extension==='.xlsx'){\n    const shared=[...(documents.get('xl/sharedStrings.xml')||'').matchAll(/<si[ >]([\\s\\S]*?)<\\/si>/g)].map(m=>strip(m[1]));\n    for(const [name,xml] of documents){if(!name.includes('worksheets/'))continue;text+='\\n['+name+']\\n';\n     for(const row of xml.matchAll(/<row\\b[^>]*>([\\s\\S]*?)<\\/row>/g)){const cells=[...row[1].matchAll(/<c\\b([^>]*)>([\\s\\S]*?)<\\/c>/g)].map(m=>{const v=m[2].match(/<v>([\\s\\S]*?)<\\/v>/)?.[1]||'';return /t=\"s\"/.test(m[1])?shared[Number(v)]||'':/t=\"inlineStr\"/.test(m[1])?strip(m[2]):strip(v);});text+=cells.join(' | ')+'\\n';}\n    }notice='\u5DF2\u8BFB\u53D6\u5DE5\u4F5C\u8868\u5355\u5143\u683C\u53CA\u516C\u5F0F\u7F13\u5B58\u503C\uFF1B\u4E0D\u6267\u884C\u516C\u5F0F\uFF0C\u65E5\u671F\u6570\u503C\u4E0E\u56FE\u8868\u8BF7\u6838\u5BF9\u539F\u8868';\n   }else{for(const [name,xml] of documents)text+='\\n['+name+']\\n'+strip(xml);notice='\u63D0\u53D6\u6B63\u6587\u6587\u5B57\uFF1B\u56FE\u8868\u548C\u7248\u5F0F\u4E0D\u5B8C\u6574';}\n  }else{text=bytes.toString('utf8');if(text.includes('\\u0000'))throw Error('\u4E0D\u662F\u6709\u6548\u6587\u672C\u6587\u4EF6');}\n  if(!text.trim())throw Error('\u672A\u8BC6\u522B\u5230\u6587\u5B57\uFF0C\u8BF7\u4E0A\u4F20\u66F4\u6E05\u6670\u7684\u56FE\u7247\u6216\u53EF\u590D\u5236\u6587\u5B57\u7684\u6587\u6863');\n  if(text.length>30000)notice+='\uFF1B\u5185\u5BB9\u622A\u53D6\u524D 30000 \u5B57';\n  if(ocr){await ocr.terminate();ocr=undefined;}parentPort.postMessage({text:text.slice(0,30000),notice});\n })().catch(error=>{const publicErrors=['\u672A\u8BC6\u522B\u5230\u6587\u5B57\uFF0C\u8BF7\u4E0A\u4F20\u66F4\u6E05\u6670\u7684\u56FE\u7247\u6216\u53EF\u590D\u5236\u6587\u5B57\u7684\u6587\u6863','PDF \u6587\u4EF6\u5934\u65E0\u6548','\u4E0D\u662F\u6709\u6548\u6587\u672C\u6587\u4EF6','\u6587\u6863\u5305\u542B\u8FC7\u591A\u6587\u4EF6','\u6587\u6863\u89E3\u538B\u540E\u8FC7\u5927'];parentPort.postMessage({error:publicErrors.includes(error?.message)?error.message:'\u9644\u4EF6\u89E3\u6790\u5931\u8D25\uFF1A\u8BF7\u68C0\u67E5\u6587\u4EF6\u662F\u5426\u635F\u574F\u3001\u52A0\u5BC6\uFF0C\u6216 OCR \u8BED\u8A00\u5305\u662F\u5426\u53EF\u4E0B\u8F7D'});}).finally(async()=>{if(ocr)await ocr.terminate();});";
            return [2 /*return*/, new Promise(function (resolve, reject) {
                    var worker = new node_worker_threads_1.Worker(source, { eval: true, resourceLimits: { maxOldGenerationSizeMb: 256 }, workerData: __assign({ bytes: bytes, extension: extension, cache: cache }, attachmentDependencies(extension)) });
                    var timer = setTimeout(function () { void worker.terminate(); reject(new Error('附件解析超时，请缩小文件后重试')); }, 120000);
                    worker.once('message', function (value) { clearTimeout(timer); void worker.terminate(); value.error ? reject(new Error(value.error)) : resolve(value); });
                    worker.once('error', function () { clearTimeout(timer); reject(new Error('附件解析进程失败')); });
                    worker.once('exit', function (code) { clearTimeout(timer); if (code)
                        reject(new Error('附件解析进程已停止')); });
                })];
        });
    });
}
var XiaopAttachments = /** @class */ (function () {
    function XiaopAttachments(db) {
        this.db = db;
        db.exec('CREATE TABLE IF NOT EXISTS xiaop_attachments(id TEXT PRIMARY KEY,owner TEXT NOT NULL,conversation TEXT NOT NULL,name TEXT NOT NULL,text TEXT NOT NULL,notice TEXT NOT NULL,created INTEGER NOT NULL)');
        db.prepare("UPDATE xiaop_attachments SET text='',notice='附件已过期，本轮未读取，请重新上传' WHERE created<? AND text!=''").run(Date.now() - 7 * 86400000);
    }
    XiaopAttachments.prototype.put = function (owner, conversation, name, data) { var id = (0, node_crypto_1.randomUUID)(); var safeName = node_path_1.default.basename(name).slice(0, 160); this.db.prepare('INSERT INTO xiaop_attachments VALUES(?,?,?,?,?,?,?)').run(id, owner, conversation, safeName, data.text, data.notice, Date.now()); return { id: id, name: safeName, notice: data.notice }; };
    XiaopAttachments.prototype.read = function (owner, conversation, ids) {
        var _this = this;
        if (!Array.isArray(ids) || ids.length > 10 || ids.some(function (id) { return typeof id !== 'string'; }))
            throw new Error('最多引用 10 个附件');
        return __spreadArray([], new Set(ids), true).map(function (id) { var row = _this.db.prepare('SELECT id,name,text,notice FROM xiaop_attachments WHERE id=? AND owner=? AND conversation=?').get(id, owner, conversation); if (!row)
            throw new Error('附件已过期或不属于当前会话，请重新上传'); return row; });
    };
    XiaopAttachments.prototype.removeConversation = function (owner, conversation) { this.db.prepare('DELETE FROM xiaop_attachments WHERE owner=? AND conversation=?').run(owner, conversation); };
    XiaopAttachments.prototype.remove = function (owner, conversation, id) { this.db.prepare('DELETE FROM xiaop_attachments WHERE owner=? AND conversation=? AND id=?').run(owner, conversation, id); };
    return XiaopAttachments;
}());
exports.XiaopAttachments = XiaopAttachments;
