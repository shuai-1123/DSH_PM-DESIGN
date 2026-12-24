import type {RequestHandler} from 'express';
import {getUserEdition,requireAccountAdmin} from './auth.js';
import {getActiveTeamId} from './teams.js';
import {getDb} from './db.js';
/** Personal users manage their own workspace; shared/admin permissions stay intact. */
export const requireSkillEditor:RequestHandler=(req,res,next)=>{
 if(req.user&&!req.cloudDataBase&&getUserEdition(req.user.id)==='personal'){
  const team=getDb().prepare("SELECT kind,created_by FROM teams WHERE id=?").get(getActiveTeamId(req.user.id)) as {kind:string;created_by:string}|undefined;
  if(team?.kind==='personal'&&team.created_by===req.user.id){next();return;}
 }
 return requireAccountAdmin(req,res,next);
};
