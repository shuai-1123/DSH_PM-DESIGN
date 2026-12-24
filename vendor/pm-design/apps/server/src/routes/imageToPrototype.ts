import {getDb} from '../db.js';
import {GenerationTimingStore} from '../generationTimingStore.js';
import { Router } from "express";
import { authMiddleware, requireProjectRole } from "../auth.js";
import type { AgentId } from "../agents/settings.js";
import {
  buildImageToPrototypeLogicPlan,
  createLogicTracker,
  percentFromLogicSteps,
} from "../agentLogicSteps.js";
import { runImageToPrototype } from "../imageToPrototype.js";

export const imageToPrototypeRouter = Router({ mergeParams: true });
imageToPrototypeRouter.use(authMiddleware);

/** 图片 + 需求描述 → 系统组件 blocks + 可选 freeHtml（SSE：logic / progress / result / error） */
imageToPrototypeRouter.post(
  "/",
  requireProjectRole("owner", "editor"),
  async (req, res) => {
    const brief = String(req.body?.brief || "").trim();
    const imageDataUrl = String(req.body?.imageDataUrl || "").trim();
    const imageName = String(req.body?.imageName || "").trim();
    const scopeTitle = String(req.body?.scopeTitle || "").trim() || "当前页";
    const agent = String(req.body?.agent || "demo") as AgentId;
    const wantStream =
      String(req.query?.stream || "") === "1" ||
      String(req.headers.accept || "").includes("text/event-stream");

    if (!brief) {
      return res.status(400).json({ error: "请填写需求描述" });
    }
    if (!imageDataUrl.startsWith("data:image/")) {
      return res.status(400).json({ error: "请上传界面截图" });
    }
    if (!["hermes", "codex", "cursor", "openclaw", "demo"].includes(agent)) {
      return res.status(400).json({ error: "不支持的 Agent" });
    }

    const controller=new AbortController();
    res.once('close',()=>{if(!res.writableEnded)controller.abort(new DOMException('客户端已取消或断开连接','AbortError'));});
    if (!wantStream) {
      try {
        const result = await runImageToPrototype({
          agent,
          brief,
          scopeTitle,
          imageDataUrl,
          imageName,
          signal:controller.signal,
          cacheScope:{owner:req.user!.id,projectId:req.params.projectId,revision:Number.isInteger(req.body?.baseRevision)?req.body.baseRevision:null},
        });
        if (!result.blocks.length && !result.freeHtml.trim()) {
          return res.status(502).json({ error: "未识别到可用组件，请重试" });
        }
        return res.json({
          blocks: result.blocks,
          freeHtml: result.freeHtml,
          brief,
        });
      } catch (err) {
        return res.status(500).json({
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const send = (payload: unknown) => {
      if(controller.signal.aborted||res.writableEnded)return;
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    const plan = buildImageToPrototypeLogicPlan();
    const logic = createLogicTracker(send, plan.steps, { title: plan.title,profile:`image:${agent}`,timingStore:new GenerationTimingStore(getDb()) });

    try {
      send({
        type: "progress",
        percent: 3,
        message: "已开始转换（优先系统组件）…",
        step: "start",
      });
      const result = await runImageToPrototype({
        agent,
        brief,
        scopeTitle,
        imageDataUrl,
        imageName,
        signal:controller.signal,
          cacheScope:{owner:req.user!.id,projectId:req.params.projectId,revision:Number.isInteger(req.body?.baseRevision)?req.body.baseRevision:null},
        logic,
        onProgress: (p) =>
          send({
            type: "progress",
            percent: Math.max(p.percent, percentFromLogicSteps(logic.steps)),
            message: p.message,
            step: p.step,
          }),
      });
      if (!result.blocks.length && !result.freeHtml.trim()) {
        logic.failRunning("未识别到可用组件");
        send({ type: "error", message: "未识别到可用组件，请重试" });
        res.end();
        return;
      }
      logic.skip("write", "识别完成，等待客户端保存确认，尚未保存");
      send({
        type: "progress",
        percent: 95,
        message: "识别完成，等待客户端校验并保存（尚未保存）",
        step: "write",
      });
      send({
        type: "result",
        blocks: result.blocks,
        freeHtml: result.freeHtml,
        brief,
      });
    } catch (err) {
      logic.failRunning(err instanceof Error ? err.message : String(err));
      send({
        type: "error",
        message: err instanceof Error ? err.message : String(err),
      });
    }
    res.end();
  },
);
