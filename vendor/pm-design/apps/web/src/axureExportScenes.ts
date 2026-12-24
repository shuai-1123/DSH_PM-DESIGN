import { parsePrototypeSurfaces } from './impactScope';
import type { EditableExportInput } from './axureEditableExport';

export type AxureSceneInput = EditableExportInput & { triggerId?: string; exportWidth?: number };
export function collectAxureScenes(input: EditableExportInput): AxureSceneInput[] {
  const surfaces = parsePrototypeSurfaces(input.html);
  const doc = new DOMParser().parseFromString(input.html,'text/html');
  const root = input.screenId || surfaces.find(s=>s.kind==='screen')?.id;
  const scenes: AxureSceneInput[] = [{...input,screenId:root,overlayId:undefined,title:surfaces.find(s=>s.id===root)?.title || input.title}];
  const seen = new Set<string>();
  let index=0;
  for(const surface of surfaces.filter(s=>s.kind!=='screen' && (!s.parentScreenId || s.parentScreenId===root))) {
    // Only opening controls outside dialogs: never invoke save/delete confirmation actions.
    const triggers = Array.from(doc.querySelectorAll<HTMLElement>('[data-pm-target]')).filter(el=>
      el.dataset.pmTarget===surface.id && !el.closest('.modal,.drawer,dialog,[role="dialog"]') &&
      !/关闭|取消|确认|提交|保存/.test(el.textContent || '')
    );
    for(const el of triggers) {
      const label=(el.textContent || el.getAttribute('aria-label') || el.title || surface.title).trim();
      const key=surface.id+':'+label;
      if(seen.has(key)) continue;
      seen.add(key);
      const triggerId=String(index++);el.setAttribute('data-pm-axure-trigger',triggerId);
      scenes.push({...input,screenId:surface.parentScreenId||root,overlayId:surface.id,title:label,triggerId});
    }
    if(!triggers.length && !seen.has(surface.id)) {
      seen.add(surface.id);
      scenes.push({...input,screenId:surface.parentScreenId||root,overlayId:surface.id,title:doc.getElementById(surface.id)?.getAttribute('data-title') || surface.title});
    }
  }
  const html='<!doctype html>'+doc.documentElement.outerHTML;
  return scenes.map(scene=>({...scene,html}));
}

export function mergeAxureScenes(scenes: Array<{title:string;payload:any}>, prd?: {title:string;payload:any}) {
  const merged:any={masters:{},imageMap:{},scene:{items:[]}};
  const extent=(payload:any,axis:'x'|'y',dimension:'width'|'height')=>Math.max(...payload.scene.items.map((n:any)=>(n.rect?.location?.[axis]||0)+(n.rect?.size?.[dimension]||0)),1);
  const prototypeWidth=Math.max(...scenes.map(s=>extent(s.payload,'x','width')),1);
  let nextY=80;
  const exports=prd ? [...scenes,prd] : scenes;
  exports.forEach(({title,payload},index)=>{
    const isPrd=Boolean(prd)&&index===scenes.length;
    const x=isPrd ? prototypeWidth+120 : 0;
    const y=isPrd ? 80 : nextY;
    const prefix=`state-${index}-`;
    const imageKeys=new Map<string,string>();
    for(const [key,value] of Object.entries(payload.imageMap || {})) {imageKeys.set(key,prefix+key);merged.imageMap[prefix+key]=value;}
    const move=(value:any):any=>{
      if(typeof value==='string')return imageKeys.get(value)||value;
      if(Array.isArray(value))return value.map(move);
      if(!value||typeof value!=='object')return value;
      const out:any={};for(const [key,item] of Object.entries(value))out[key]=move(item);
      if(out.id)out.id=prefix+out.id;
      // Backgrounds from older converters may still stretch to the full canvas.
      if(out.name==='Background' && out.rect)out.resizingConstraints={
        hasFixedLeft:true,hasFixedRight:false,hasFixedTop:true,hasFixedBottom:false,
        hasFixedWidth:true,hasFixedHeight:true
      };
      if(out.rect?.location) {out.rect.location.x+=x;out.rect.location.y+=y;}
      return out;
    };
    const items=payload.scene.items;
    const width=Math.max(...items.map((n:any)=>(n.rect?.location?.x||0)+(n.rect?.size?.width||0)),1);
    const height=Math.max(...items.map((n:any)=>(n.rect?.location?.y||0)+(n.rect?.size?.height||0)),1);
    // Section labels must be independent widgets. Cloning a source widget can
    // retain masks, child text, transforms or fills and render duplicate content.
    merged.scene.items.push({
      id:prefix+'heading', name:title, itemType:1, type:0,
      visible:true, isLocked:false, isNameDynamic:false,
      flippedHorizontal:false, flippedVertical:false, rotation:0, textRotation:0,
      opacity:1, isMask:false, booleanOperation:0,
      rect:{location:{x,y:y-64},size:{width,height:36}},
      backgroundFills:[], strokes:[], strokePattern:[], strokeThickness:0,
      effects:[], textShadows:[], textPadding:[0,0,0,0], textAlignment:1,
      text:{paragraphs:[{horizontalAlignment:0,lineSpacing:28,inlines:[{
        type:0, text:isPrd ? title : `${index+1}. ${title}`,
        family:'Arial', typeface:'Arial - Bold', size:18, weight:700,
        style:0, underline:false, strikethrough:false, characterSpacing:0,
        textColor:{r:.15,g:.2,b:.28,a:1}
      }]}]}
    });
    merged.scene.items.push(...items.map(move));
    if(!isPrd)nextY+=height+100;
  });
  return merged;
}
