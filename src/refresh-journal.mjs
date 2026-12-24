import {randomUUID} from 'node:crypto';
export function refreshWorkspaceKey(identity){return JSON.stringify([identity.user?.id,identity.user?.edition||'personal',identity.workspace?.teamId||null,identity.workspace?.serverId||null,String(identity.baseUrl||'').replace(/\/+$/,'')]);}
export function createRefreshJournal({now=Date.now,maxEntries=128,ttlMs=12*60*60*1000}={}){
 const entries=new Map();
 return {
  publish(identity,saved){
   if(!identity.user?.id||saved?.ok!==true||!saved.projectId||!Array.isArray(saved.documents))return;
   const key=refreshWorkspaceKey(identity)+'|'+saved.projectId,previous=entries.get(key),revisions={...previous?.revisions};
   for(const doc of saved.documents)if(['prd','prototype'].includes(doc.type)&&Number.isInteger(doc.revision)&&doc.revision>0)revisions[doc.type]=Math.max(revisions[doc.type]||0,doc.revision);
   if(!Object.keys(revisions).length)return;
   for(const [id,value]of entries)if(value.expires<=now())entries.delete(id);
   entries.delete(key);entries.set(key,{cursor:randomUUID(),revisions,expires:now()+ttlMs});while(entries.size>maxEntries)entries.delete(entries.keys().next().value);
  },
  read(identity,projectId){const value=entries.get(refreshWorkspaceKey(identity)+'|'+projectId);return value&&value.expires>now()?{cursor:value.cursor,revisions:value.revisions}:null;}
 };
}
// Only the parent Harness process can publish; there is no HTTP write endpoint.
export const refreshJournal=createRefreshJournal();
process.on('message',message=>{if(message?.type==='pm-design:documents-saved')refreshJournal.publish(message.identity,message.saved);});

const createdProjects=new Map();
export function readCreatedProject(identity,sessionId){const entry=createdProjects.get(refreshWorkspaceKey(identity)+'|'+sessionId);return entry&&entry.expires>Date.now()?{projectId:entry.projectId}:null;}
process.on('message',message=>{if(message?.type!=='pm-design:project-created'||!message.sessionId||!message.projectId)return;for(const [key,value]of createdProjects)if(value.expires<=Date.now())createdProjects.delete(key);createdProjects.set(refreshWorkspaceKey(message.identity)+'|'+message.sessionId,{projectId:message.projectId,expires:Date.now()+12*60*60*1000});while(createdProjects.size>128)createdProjects.delete(createdProjects.keys().next().value);});
