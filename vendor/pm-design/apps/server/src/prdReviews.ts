import { getDb, nowIso } from "./db.js";

export type PrdReviewDocument = { content:string; revision:number; updatedAt:string };

export function getPrdReview(projectId:string):PrdReviewDocument {
  const row=getDb().prepare(`SELECT content,revision,updated_at as updatedAt FROM prd_review_documents WHERE project_id=?`).get(projectId) as PrdReviewDocument|undefined;
  if(row) return row;
  // 兼容升级前只保存在对话中的评审报告：首次读取时迁移最近一份。
  const messages=getDb().prepare(`SELECT content,created_at as createdAt FROM chat_messages WHERE project_id=? AND role='assistant' AND content LIKE '%prd_review%' ORDER BY created_at DESC LIMIT 30`).all(projectId) as Array<{content:string;createdAt:string}>;
  for(const message of messages){
    const content=extractPrdReviewContent(message.content);
    if(!content) continue;
    const updatedAt=message.createdAt||nowIso();
    getDb().prepare(`INSERT OR IGNORE INTO prd_review_documents (project_id,content,updated_by,updated_at,revision) VALUES (?,?,NULL,?,1)`).run(projectId,content,updatedAt);
    return {content,revision:1,updatedAt};
  }
  return {content:"",revision:0,updatedAt:""};
}

export function savePrdReview(projectId:string,content:string,userId:string):PrdReviewDocument {
  const value=String(content||"").trim(); const current=getPrdReview(projectId);
  if(current.content===value) return current;
  const revision=Math.max(1,current.revision+1),updatedAt=nowIso();
  getDb().prepare(`INSERT INTO prd_review_documents (project_id,content,updated_by,updated_at,revision) VALUES (?,?,?,?,?) ON CONFLICT(project_id) DO UPDATE SET content=excluded.content,updated_by=excluded.updated_by,updated_at=excluded.updated_at,revision=excluded.revision`).run(projectId,value,userId,updatedAt,revision);
  return {content:value,revision,updatedAt};
}

export function extractPrdReviewContent(text:string):string|null {
  const match=String(text||"").match(/<artifact\s+type=["']prd[_-]review["']>([\s\S]*?)(?:<\/artifact>|$)/i);
  const content=match?.[1]?.trim()||"";
  return content||null;
}
