import {teamFetch} from '../teamConnection';
/** Keep project directory queries inside the team selected by the public link. */
export function viewerContextUrl(input:string,location:{search:string;pathname:string}):string{
 const url=new URL(input,'https://viewer.invalid');const query=new URLSearchParams(location.search);
 const team=query.get('teamId');const project=query.get('project')||location.pathname.match(/^\/view\/([A-Za-z0-9_-]+)\/?$/)?.[1];
 if(team)url.searchParams.set('teamId',team);else if(project)url.searchParams.set('contextProject',project);
 return url.pathname+url.search;
}
export function viewerFetch(input:string,init:RequestInit={}){return teamFetch(viewerContextUrl(input,window.location),init);}
