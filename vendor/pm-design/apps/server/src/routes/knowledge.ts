import {researchKnowledge} from '../knowledgeResearch.js';
import {databaseResearchTools} from '../knowledgeResearchDb.js';
import {folderResearchTools} from '../knowledgeResearchFolder.js';
import {knowledgeQueryFocus} from '../knowledgeQueryFocus.js';
import { Router } from "express";
import { authMiddleware, requireProjectRole } from "../auth.js";
import {
  buildKnowledgeAskPrompt,
  deleteKnowledgeDoc,
  getKnowledgeCorpusForQuery,
  getKnowledgeDocContent,
  getKnowledgeGrouped,
  importDevBundle,
  importKnowledgeText,
  listKnowledgeDocs,
  searchKnowledge,
} from "../knowledge.js";
import {
  clearKnowledgeRootPath,
  getKnowledgeRootPath,
  getStoredKnowledgeRootRaw,
  normalizeKnowledgeRootPath,
  pickKnowledgeFolderNative,
  searchKnowledgeFolderRoot,
  setKnowledgeRootPath,
} from "../knowledgeRoot.js";
import { intentLabel } from "../wikiNavRetrieve.js";
import {
  deleteAttachment,
  listProjectFileAttachments,
  readAttachmentFile,
  saveAttachment,
} from "../attachments.js";
import { detectAgents } from "../agents/detect.js";
import { runGeneration, stripHermesToolChrome } from "../agents/runner.js";
import { loadAgentSettings, type AgentId } from "../agents/settings.js";

export const knowledgeRouter = Router({ mergeParams: true });
knowledgeRouter.use(authMiddleware);

knowledgeRouter.get(
  "/",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const grouped = String(req.query.grouped || "") === "1";
    const userId = req.user!.id;
    if (grouped) {
      res.json(getKnowledgeGrouped(req.params.projectId, userId));
      return;
    }
    res.json({ docs: listKnowledgeDocs(req.params.projectId, userId) });
  },
);

knowledgeRouter.get(
  "/docs/:docId",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const doc = getKnowledgeDocContent(
      req.params.projectId,
      req.params.docId,
      req.user!.id,
    );
    if (!doc) return res.status(404).json({ error: "文档不存在" });
    res.json({ doc });
  },
);

knowledgeRouter.get(
  "/search",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const q = String(req.query.q || "").trim();
    if (!q) return res.status(400).json({ error: "请输入检索关键词" });
    const hits = searchKnowledge(req.params.projectId, q, 10, req.user!.id);
    res.json({ hits, query: q });
  },
);

/** 当前用户在本项目绑定的知识库文件夹路径 */
knowledgeRouter.get(
  "/root",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const userId = req.user!.id;
    const stored = getStoredKnowledgeRootRaw(req.params.projectId, userId);
    const rootPath = getKnowledgeRootPath(req.params.projectId, userId);
    res.json({
      rootPath: rootPath || stored,
      ok: Boolean(rootPath),
      canPickNative: process.platform === "darwin",
    });
  },
);

knowledgeRouter.put(
  "/root",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    try {
      const pathInput = String(req.body?.path || req.body?.rootPath || "").trim();
      if (!pathInput) {
        return res.status(400).json({ error: "请填写文件夹路径" });
      }
      const { rootPath } = setKnowledgeRootPath(
        req.params.projectId,
        req.user!.id,
        pathInput,
      );
      res.json({ ok: true, rootPath });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "保存失败",
      });
    }
  },
);

knowledgeRouter.delete(
  "/root",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    clearKnowledgeRootPath(req.params.projectId, req.user!.id);
    res.json({ ok: true });
  },
);

/** macOS：弹出系统文件夹选择框 */
knowledgeRouter.post(
  "/root/pick",
  requireProjectRole("owner", "editor"),
  async (req, res) => {
    const picked = await pickKnowledgeFolderNative();
    if (!picked) {
      return res.status(400).json({
        error:
          process.platform === "darwin"
            ? "未选择文件夹或已取消"
            : "当前系统请手动填写文件夹路径",
        canPickNative: process.platform === "darwin",
      });
    }
    try {
      const { rootPath } = setKnowledgeRootPath(
        req.params.projectId,
        req.user!.id,
        picked,
      );
      res.json({ ok: true, picked, rootPath });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "路径无效",
        picked,
        normalized: normalizeKnowledgeRootPath(picked),
      });
    }
  },
);

/** 用已连接 Agent 查询知识库，SSE 流式返回结果（供「一键引用」） */
knowledgeRouter.post(
  "/ask",
  requireProjectRole("owner", "editor", "viewer"),
  async (req, res) => {
    const query = String(req.body?.query || "").trim();
    if (!query) return res.status(400).json({ error: "请输入要检索的内容" });

    const controller = new AbortController();
    let heartbeat:NodeJS.Timeout|undefined;
    const abort = () => controller.abort();
    const cleanup = () => {
      if(heartbeat)clearInterval(heartbeat);
      req.off("aborted", abort);
      res.off("close", onClose);
    };
    const onClose = () => { abort(); cleanup(); };
    req.once("aborted", abort);
    res.once("close", onClose);
    res.once("finish", cleanup);

    const userId = req.user!.id;
    const projectId = req.params.projectId;
    const folderRoot = getKnowledgeRootPath(projectId, userId);
    const storedRaw = getStoredKnowledgeRootRaw(projectId, userId);
    const folderMode = Boolean(folderRoot);

    if (storedRaw && !folderRoot) {
      return res.status(400).json({
        error: `知识库文件夹不可用：${storedRaw}。请在知识库页重新选择或修正路径。`,
      });
    }

    let corpus: Awaited<ReturnType<typeof getKnowledgeCorpusForQuery>> | null =
      null;
    if (!folderMode) {
      corpus = getKnowledgeCorpusForQuery(projectId, query, 48000, userId);
      if (!corpus.docCount) {
        return res.status(400).json({
          error:
            "请先在「知识库」页选择本机文件夹，或导入文档后再检索",
        });
      }
    }

    const settings = loadAgentSettings();
    const requested = String(req.body?.agent || settings.defaultAgent || "hermes");
    const agents = await detectAgents();
    if (controller.signal.aborted) return;
    let agent: AgentId = "demo";
    if (
      requested === "hermes" ||
      requested === "codex" ||
      requested === "cursor"
    ) {
      const info = agents.find((a) => a.id === requested);
      if (
        info?.available &&
        !(
          (requested === "codex" || requested === "cursor") &&
          info.authOk === false
        )
      ) {
        agent = requested;
      }
    }
    if (agent === "demo") {
      const hermes = agents.find((a) => a.id === "hermes");
      const codex = agents.find((a) => a.id === "codex");
      const cursor = agents.find((a) => a.id === "cursor");
      if (hermes?.available) agent = "hermes";
      else if (codex?.available && codex.authOk !== false) agent = "codex";
      else if (cursor?.available && cursor.authOk !== false) agent = "cursor";
    }

    if (agent === "demo") {
      return res.status(400).json({ error: "本机无可用的AI智能体，无法检索知识库" });
    }

    // Read evidence in the server: an agent may have no local file tools.
    const folderHits = folderMode ? await searchKnowledgeFolderRoot(folderRoot!, query, 8, 4000, controller.signal) : [];
    if (controller.signal.aborted) return;
    let evidence = folderMode
      ? folderHits.map(hit => `### ${hit.title}\n来源：${hit.relativePath}\n${hit.excerpt}`).join("\n\n")
      : corpus!.text;
    let prompt = buildKnowledgeAskPrompt(query, evidence);

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();
    heartbeat=setInterval(()=>{if(!res.destroyed&&!res.writableEnded)res.write(": keepalive\n\n");},15000);heartbeat.unref();

    const send = (payload: unknown) => {
      if (controller.signal.aborted || res.destroyed || res.writableEnded) return;
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    const nav = corpus?.nav;
    const navMsg = nav
      ? `域 ${nav.domains.join("/") || "?"} · ${intentLabel(nav.intent)}` +
        (nav.matchedTopics.length
          ? ` · 覆盖「${nav.matchedTopics.slice(0, 2).join("、")}」`
          : "")
      : "";
    send({
      type: "status",
      message: folderMode
        ? `已读取 ${folderHits.length} 份相关文件，正在整理结论与影响范围…`
        : `正在用 ${agent} 按 Wiki 导航检索` +
          `（共 ${corpus!.docCount} 篇，选用 ${corpus!.hitCount} 篇` +
          (corpus!.deepened ? `，下沉 ${corpus!.deepened}` : "") +
          (navMsg ? `；${navMsg}` : "") +
          `）…`,
      agent,
      mode: folderMode ? "folder" : "imported",
      rootPath: folderRoot,
      docCount: corpus?.docCount,
      hitCount: folderMode ? folderHits.length : corpus?.hitCount,
      deepened: corpus?.deepened,
      nav,
    });

    try {
      const focus=knowledgeQueryFocus(query);const seedTerms=[...(focus.domain?[focus.domain]:[]),...focus.entities].slice(0,4);
      const researched=await researchKnowledge({query,seedTerms:seedTerms.length?seedTerms:[query],signal:controller.signal,
        tools:folderMode?folderResearchTools(folderRoot!,controller.signal):databaseResearchTools(projectId,userId),
        status:message=>send({type:'status',message,agent,mode:folderMode?'folder':'imported'}),
        plan:async prompt=>{let text='';for await(const event of runGeneration({agent,kind:'prd',prompt,brief:query,streamOnly:true,signal:controller.signal})){if(event.type==='delta')text+=event.text;else if(event.type==='artifact'&&!text)text=event.content;else if(event.type==='error')throw Error(event.message);}return text;},
      });
      evidence=researched.evidence||evidence;prompt=buildKnowledgeAskPrompt(query,evidence);
      if (!evidence.trim()) {
        send({ type: "delta", text: "## 结论\n未找到与该问题匹配的知识片段，请缩短关键词后重试。\n\n## 业务逻辑\n现有知识片段未提供相关依据。\n\n## 代码逻辑\n现有知识片段未提供代码实现依据。\n\n## 影响范围\n暂无依据可确认涉及范围。\n\n## 引用原文\n暂无引用原文。" });
        send({ type: "end", agent });
      } else {
        for await (const event of runGeneration({
          agent,
          kind: "prd",
          prompt,
          brief: query,
          streamOnly: true,
          signal: controller.signal,
          // Evidence is embedded; answering does not require terminal access.
        })) {
          if (controller.signal.aborted) break;
          if (event.type === "delta") {
            // 剥掉 grep/read 进度条；空块不推，避免界面只刷工具噪声
            const text = /[📚🔎📖💻┊]/.test(event.text)
              ? stripHermesToolChrome(event.text)
              : event.text;
            if (text) send({ type: "delta", text });
          } else if (event.type === "error") {
            send({ type: "error", message: event.message });
          } else if (event.type === "end") {
            send({ type: "end", agent: event.mode });
          }
        }
      }
    } catch (err) {
      send({
        type: "error",
        message: err instanceof Error ? err.message : String(err),
      });
      send({ type: "end", agent });
    }
    cleanup();
    if (!res.destroyed && !res.writableEnded) res.end();
  },
);

knowledgeRouter.post(
  "/import",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    try {
      const filename = String(req.body?.filename || "").trim();
      const content = String(req.body?.content || "");
      const title = req.body?.title ? String(req.body.title) : undefined;
      if (!filename) return res.status(400).json({ error: "请提供文件名" });
      const kind = req.body?.kind ? String(req.body.kind) : undefined;
      const moduleName = req.body?.moduleName
        ? String(req.body.moduleName)
        : undefined;
      const doc = importKnowledgeText({
        projectId: req.params.projectId,
        userId: req.user!.id,
        filename,
        content,
        title,
        kind,
        moduleName,
      });
      res.status(201).json({ doc });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "导入失败",
      });
    }
  },
);

/** 标准化导入开发仓库文件夹（同名文件夹覆盖）；?stream=1 时 SSE 回报进度 */
knowledgeRouter.post(
  "/import-bundle",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const folderName = String(req.body?.folderName || "").trim();
    const files = Array.isArray(req.body?.files) ? req.body.files : [];
    const mode = req.body?.mode === "append" ? "append" : "replace";
    const wantStream =
      String(req.query.stream || "") === "1" || Boolean(req.body?.stream);

    const normalized = files
      .map((f: { relativePath?: unknown; content?: unknown }) => ({
        relativePath: String(f?.relativePath || "").trim(),
        content: String(f?.content ?? ""),
      }))
      .filter((f: { relativePath: string }) => f.relativePath);

    if (wantStream) {
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders?.();
      const send = (payload: unknown) => {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      };
      try {
        send({
          type: "status",
          message: `已收到 ${normalized.length} 个文件，开始导入…`,
          current: 0,
          total: normalized.length,
        });
        const result = importDevBundle({
          projectId: req.params.projectId,
          userId: req.user!.id,
          folderName,
          files: normalized,
          mode,
          onProgress: (info) => {
            send({
              type: "progress",
              phase: info.phase,
              message: info.message,
              current: info.current,
              total: info.total,
            });
          },
        });
        send({ type: "done", ...result });
      } catch (err) {
        send({
          type: "error",
          message: err instanceof Error ? err.message : "导入失败",
        });
      }
      res.end();
      return;
    }

    try {
      const result = importDevBundle({
        projectId: req.params.projectId,
        userId: req.user!.id,
        folderName,
        files: normalized,
        mode,
      });
      res.status(201).json({ ok: true, ...result });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "导入失败",
      });
    }
  },
);

knowledgeRouter.delete(
  "/:docId",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const ok = deleteKnowledgeDoc(
      req.params.projectId,
      req.params.docId,
      req.user!.id,
    );
    if (!ok) return res.status(404).json({ error: "文档不存在" });
    res.json({ ok: true });
  },
);

export const attachmentsRouter = Router({ mergeParams: true });
attachmentsRouter.use(authMiddleware);

/** 列出需求附件（kind=file） */
attachmentsRouter.get(
  "/",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const kind = String(req.query.kind || "file").trim();
    if (kind !== "file") {
      return res.status(400).json({ error: "目前仅支持 kind=file" });
    }
    const rows = listProjectFileAttachments(req.params.projectId);
    res.json({
      attachments: rows.map((a) => ({
        id: a.id,
        filename: a.filename,
        mime: a.mime,
        size: a.size,
        createdAt: a.createdAt,
        kind: a.kind || "file",
      })),
    });
  },
);

attachmentsRouter.post(
  "/",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    try {
      const filename = String(req.body?.filename || "").trim();
      const content = String(req.body?.content ?? "");
      const mime = req.body?.mime ? String(req.body.mime) : undefined;
      const binaryBase64 = Boolean(req.body?.binaryBase64);
      const kind =
        String(req.body?.kind || "").trim() === "file" ? "file" : "media";
      if (!filename) return res.status(400).json({ error: "请提供文件名" });
      if (!content && content !== "") {
        return res.status(400).json({ error: "文件内容为空" });
      }
      const attachment = saveAttachment({
        projectId: req.params.projectId,
        userId: req.user!.id,
        filename,
        mime,
        content,
        binaryBase64,
        kind,
      });
      res.status(201).json({
        attachment: {
          id: attachment.id,
          filename: attachment.filename,
          mime: attachment.mime,
          size: attachment.size,
          createdAt: attachment.createdAt,
          kind: attachment.kind || kind,
          hasText: Boolean(attachment.extractedText.trim()),
        },
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "上传失败",
      });
    }
  },
);

attachmentsRouter.delete(
  "/:attachmentId",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const ok = deleteAttachment(
      req.params.projectId,
      req.params.attachmentId,
    );
    if (!ok) return res.status(404).json({ error: "附件不存在" });
    res.json({ ok: true });
  },
);

/** 预览 / Markdown 图片：img 标签用 ?token= 带登录态；?download=1 强制下载 */
attachmentsRouter.get(
  "/:attachmentId/file",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const file = readAttachmentFile(
      req.params.projectId,
      req.params.attachmentId,
    );
    if (!file) return res.status(404).json({ error: "附件不存在" });
    const asDownload = String(req.query.download || "") === "1";
    res.setHeader("Content-Type", file.mime);
    res.setHeader(
      "Content-Disposition",
      `${asDownload ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
    );
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.send(file.bytes);
  },
);
