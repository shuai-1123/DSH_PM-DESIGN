import {createHash,timingSafeEqual} from 'node:crypto';
import {gzip,constants} from 'node:zlib';
import type {Request,Response} from 'express';

/** Fixed-size digests avoid both length exceptions and prefix comparisons. */
export function publishKeyMatches(candidate:string,expected:string):boolean {
 return Boolean(candidate&&expected)&&timingSafeEqual(createHash('sha256').update(candidate).digest(),createHash('sha256').update(expected).digest());
}

/** A snapshot never grants access to arbitrary live project attachments. */
export function snapshotReferencesAttachment(payload:{documents?:unknown;scopes?:unknown;projectFiles?:Array<{id:string}>},projectId:string,token:string,id:string):boolean {
 if(payload.projectFiles?.some(file=>file.id===id))return true;
 const source=JSON.stringify([payload.documents,payload.scopes]);
 for(const match of source.matchAll(/\/api\/(projects|share)\/([A-Za-z0-9_-]+)\/attachments\/([A-Za-z0-9_-]+)(?=\/|[?"'\s\\]|$)/g)){
  if(match[3]===id&&((match[1]==='projects'&&match[2]===projectId)||(match[1]==='share'&&match[2]===token)))return true;
 }
 return false;
}

export function sendShareFile(res:Response,file:{filename:string;mime:string;bytes:Buffer},download=false) {
 let mime=String(file.mime||'application/octet-stream').split(';')[0].trim().toLowerCase();
 if(mime==='application/octet-stream'){
  const ext=file.filename.toLowerCase().split('.').pop()||'';
  const images:Record<string,string>={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',avif:'image/avif',svg:'image/svg+xml'};
  mime=images[ext]||mime;
 }
 const inline=/^(?:image\/(?:png|jpeg|gif|webp|avif|svg\+xml)|audio\/[a-z0-9.+-]+|video\/[a-z0-9.+-]+|application\/pdf)$/.test(mime);
 res.setHeader('Content-Type',inline?mime:'application/octet-stream');
 res.setHeader('Content-Disposition',`${download||!inline?'attachment':'inline'}; filename*=UTF-8''${encodeURIComponent(file.filename)}`);
 res.setHeader('X-Content-Type-Options','nosniff');
 // SVG remains renderable as an image; direct navigation cannot execute script,
 // submit forms or contact external origins. Also applies to mislabeled files.
 res.setHeader('Content-Security-Policy',"sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'");
 res.setHeader('Referrer-Policy','no-referrer');
 // Revalidate through the enabled/expiry gate before returning 304. Never allow
 // a CDN to keep serving revoked content for a day.
 res.setHeader('Cache-Control','private, no-cache, must-revalidate');
 res.setHeader('ETag',`"${createHash('sha256').update(file.bytes).digest('hex')}"`);
 return res.send(file.bytes);
}

/** Serialize once; compression is async so large snapshots do not block I/O. */
export function sendShareJson(req:Request,res:Response,payload:unknown):void {
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Content-Type','application/json; charset=utf-8');
 res.vary('Accept-Encoding');
 const json=JSON.stringify(payload);
 if(Buffer.byteLength(json)<1024||req.acceptsEncodings('gzip')!=='gzip'){res.send(json);return;}
 gzip(json,{level:constants.Z_BEST_SPEED},(error,compressed)=>{
  if(res.destroyed||res.writableEnded)return;
  if(error){res.send(json);return;}
  res.setHeader('Content-Encoding','gzip');res.send(compressed);
 });
}
