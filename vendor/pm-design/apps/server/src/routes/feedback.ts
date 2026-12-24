import { Router } from "express";
import { nanoid } from "nanoid";
import { authMiddleware, requireAccountAdmin } from "../auth.js";
import { getDb, nowIso } from "../db.js";
import { backupDatabase } from "../dbBackup.js";

const MAX_IMAGES=3,MAX_IMAGE_BYTES=4*1024*1024,MAX_TOTAL_BYTES=10*1024*1024;
const IMAGE_RE=/^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/;
function validateImages(value:unknown){
  if(!Array.isArray(value))return [];
  if(value.length>MAX_IMAGES)throw new Error(`最多上传 ${MAX_IMAGES} 张图片`);
  let total=0;
  return value.map((raw,index)=>{const image=String(raw||"");const match=image.match(IMAGE_RE);if(!match)throw new Error(`第 ${index+1} 张图片格式不支持`);const bytes=Buffer.from(match[2],"base64").length;if(!bytes||bytes>MAX_IMAGE_BYTES)throw new Error(`第 ${index+1} 张图片不能超过 4MB`);total+=bytes;if(total>MAX_TOTAL_BYTES)throw new Error("反馈图片总大小不能超过 10MB");return image});
}
function mapRow(row:Record<string,unknown>){let images:string[]=[];try{images=JSON.parse(String(row.images_json||"[]"))}catch{/* empty */}return {id:String(row.id),userId:String(row.user_id),username:String(row.username||""),displayName:String(row.display_name||""),content:String(row.content),images,status:String(row.status),adminNote:String(row.admin_note||""),createdAt:String(row.created_at),updatedAt:String(row.updated_at)}}

export const feedbackRouter=Router();
feedbackRouter.use(authMiddleware);
feedbackRouter.get("/",(req,res)=>{const rows=getDb().prepare(`SELECT * FROM user_feedback WHERE user_id=? ORDER BY created_at DESC`).all(req.user!.id) as Record<string,unknown>[];res.json({items:rows.map(mapRow)})});
feedbackRouter.post("/",(req,res)=>{try{const content=String(req.body?.content||"").trim();if(content.length<2)throw new Error("请填写反馈意见");if(content.length>3000)throw new Error("反馈意见不能超过 3000 字");const images=validateImages(req.body?.images);const id=nanoid(),time=nowIso();getDb().prepare(`INSERT INTO user_feedback (id,user_id,content,images_json,status,created_at,updated_at) VALUES (?,?,?,?,'new',?,?)`).run(id,req.user!.id,content,JSON.stringify(images),time,time);backupDatabase("user-feedback-create");const row=getDb().prepare(`SELECT * FROM user_feedback WHERE id=?`).get(id) as Record<string,unknown>;res.status(201).json({item:mapRow(row)})}catch(error){res.status(400).json({error:error instanceof Error?error.message:"提交失败"})}});

export const adminFeedbackRouter=Router();
adminFeedbackRouter.use(authMiddleware,requireAccountAdmin);
adminFeedbackRouter.get("/",(req,res)=>{const status=String(req.query.status||"");const params:string[]=[];let where="";if(["new","processing","resolved"].includes(status)){where="WHERE f.status=?";params.push(status)}const rows=getDb().prepare(`SELECT f.*,u.username,u.display_name FROM user_feedback f JOIN users u ON u.id=f.user_id ${where} ORDER BY CASE f.status WHEN 'new' THEN 0 WHEN 'processing' THEN 1 ELSE 2 END,f.created_at DESC`).all(...params) as Record<string,unknown>[];res.json({items:rows.map(mapRow)})});
adminFeedbackRouter.put("/:feedbackId",(req,res)=>{const status=String(req.body?.status||"");if(!["new","processing","resolved"].includes(status))return res.status(400).json({error:"处理状态无效"});const note=String(req.body?.adminNote||"").trim().slice(0,2000);const result=getDb().prepare(`UPDATE user_feedback SET status=?,admin_note=?,updated_at=? WHERE id=?`).run(status,note,nowIso(),req.params.feedbackId);if(!result.changes)return res.status(404).json({error:"反馈不存在"});backupDatabase("user-feedback-update");res.json({ok:true})});
