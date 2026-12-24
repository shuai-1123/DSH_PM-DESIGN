import {parse,parseFragment,serialize} from 'parse5';
type Node={nodeName:string;tagName?:string;attrs?:{name:string;value:string}[];childNodes?:Node[];value?:string};
const NODE_ID_ATTR='data-pm-node-id';
const NON_VISUAL_TAGS=new Set(['html','head','body','style','script','link','meta','title','template','noscript']);
function attr(node:Node,name:string){return node.attrs?.find(a=>a.name===name)?.value??null;}
function setAttr(node:Node,name:string,value:string){node.attrs||=[];const old=node.attrs.find(a=>a.name===name);if(old)old.value=value;else node.attrs.push({name,value});}
function isElement(node:Node){return Boolean(node.tagName);}
function parseSource(source:string){return {root:(!/(?:<!doctype\s+html|<html\b)/i.test(source)?parseFragment(source):parse(source)) as unknown as Node};}
function serializeSource(root:Node){return serialize(root as never);}
/** Portable SHA-1 only for backwards-compatible node identity, not security. */
export function prototypeIdentityDigest(value:string,length=14){
 const bytes=new TextEncoder().encode(value),size=Math.ceil((bytes.length+9)/64)*64,data=new Uint8Array(size);data.set(bytes);data[bytes.length]=128;
 const view=new DataView(data.buffer);view.setUint32(size-8,Math.floor(bytes.length/0x20000000));view.setUint32(size-4,(bytes.length*8)>>>0);
 let h0=0x67452301,h1=0xefcdab89,h2=0x98badcfe,h3=0x10325476,h4=0xc3d2e1f0;const w=new Uint32Array(80);
 const rol=(n:number,b:number)=>(n<<b)|(n>>>(32-b));
 for(let offset=0;offset<size;offset+=64){for(let i=0;i<16;i++)w[i]=view.getUint32(offset+i*4);for(let i=16;i<80;i++)w[i]=rol(w[i-3]^w[i-8]^w[i-14]^w[i-16],1);
  let a=h0,b=h1,c=h2,d=h3,e=h4;
  for(let i=0;i<80;i++){const f=i<20?(b&c)|(~b&d):i<40?b^c^d:i<60?(b&c)|(b&d)|(c&d):b^c^d;const k=i<20?0x5a827999:i<40?0x6ed9eba1:i<60?0x8f1bbcdc:0xca62c1d6;const t=(rol(a,5)+f+e+k+w[i])|0;e=d;d=c;c=rol(b,30);b=a;a=t;}
  h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0;
 }
 return [h0,h1,h2,h3,h4].map(n=>(n>>>0).toString(16).padStart(8,'0')).join('').slice(0,length);
}
const digest=prototypeIdentityDigest;
function semanticIdentity(node: Node): string | null {
  for (const name of [
    "id",
    "data-pm-block-id",
    "data-pm-mark-id",
    "data-scope-id",
    "data-scope",
  ]) {
    const value = attr(node, name)?.trim();
    if (value) return `${name}:${value}`;
  }
  return null;
}

/**
 * 为可编辑 DOM 节点补稳定身份。业务语义节点按自身稳定属性生成 ID；普通节点
 * 按源码树路径生成 ID。结构变化后只重排未被交互引用的路径型 ID；业务和交互节点 ID 保持稳定。
 */
export function normalizePrototypeNodeIds(source: string): {
  html: string;
  changed: boolean;
  nodeIds: string[];
} {
  const parsed = parseSource(String(source || ""));
  const used = new Set<string>();
  const nodeIds: string[] = [];
  // A path identity used by executable code/CSS is a public interaction target.
  // Keep it stable even when a sibling is inserted. Reserve it before walking so
  // newly generated path identities cannot steal it from a later sibling.
  const referenced = new Set<string>();
  const collectReferences = (node: Node) => {
    const texts = (node.attrs || []).filter(a => a.name !== NODE_ID_ATTR).map(a => a.value);
    if (node.tagName === "script" || node.tagName === "style") {
      texts.push(...(node.childNodes || []).map(child => child.value || ""));
    }
    for (const text of texts) {
      for (const match of text.matchAll(/(?<![\w-])pm-path-[\w-]+(?![\w-])/g)) referenced.add(match[0]);
    }
    for (const child of node.childNodes || []) collectReferences(child);
  };
  collectReferences(parsed.root);

  const visit = (parent: Node, parentPath: number[]) => {
    let elementIndex = 0;
    for (const child of parent.childNodes || []) {
      if (!isElement(child)) continue;
      const pathParts = [...parentPath, elementIndex++];
      const tag = String(child.tagName || "").toLowerCase();
      if (!NON_VISUAL_TAGS.has(tag)) {
        const semantic = semanticIdentity(child);
        const current = attr(child, NODE_ID_ATTR)?.trim() || "";
        const generated = semantic
          ? `pm-node-${digest(`${tag}:${semantic}`)}`
          : `pm-path-${pathParts.join("-")}`;
        // 未被交互引用的路径 ID 仍随结构更新；被引用的 ID 属于交互契约。
        let nextId =
          current && (!current.startsWith("pm-path-") || referenced.has(current)) ? current : generated;
        if (used.has(nextId) || (referenced.has(nextId) && nextId !== current)) {
          const base = `${generated}-${digest(pathParts.join("/"), 6)}`;
          nextId = base;
          let suffix = 1;
          while (used.has(nextId) || referenced.has(nextId)) nextId = `${base}-${suffix++}`;
        }
        used.add(nextId);
        setAttr(child, NODE_ID_ATTR, nextId);
        nodeIds.push(nextId);
      }
      visit(child, pathParts);
    }
  };
  visit(parsed.root, []);
  const html = serializeSource(parsed.root);
  return { html, changed: html !== String(source || ""), nodeIds };
}


/** Add host identity attributes using source offsets. Business markup, CSS and
 * scripts keep their original bytes; stamping happens before preview acceptance. */
export function stampPrototypeNodeIds(source:string):{html:string;changed:boolean;nodeIds:string[]}{
 source=String(source||'');if(!source.trim())return {html:source,changed:false,nodeIds:[]};
 const normalized=normalizePrototypeNodeIds(source);
 const root=(!/(?:<!doctype\s+html|<html\b)/i.test(source)?parseFragment(source,{sourceCodeLocationInfo:true}):parse(source,{sourceCodeLocationInfo:true})) as unknown as Node;
 const edits:Array<{start:number;end:number;text:string}>=[];let index=0;
 const visit=(parent:Node)=>{for(const child of parent.childNodes||[]){if(!isElement(child))continue;
  if(!NON_VISUAL_TAGS.has(String(child.tagName).toLowerCase())){
   const id=normalized.nodeIds[index++];
   const location=(child as Node&{sourceCodeLocation?:{startTag?:{startOffset:number;endOffset:number};attrs?:Record<string,{startOffset:number;endOffset:number}>}}).sourceCodeLocation;
   if(id&&attr(child,NODE_ID_ATTR)!==id&&location?.startTag){
    const old=location.attrs?.[NODE_ID_ATTR];
    if(old)edits.push({start:old.startOffset,end:old.endOffset,text:NODE_ID_ATTR+'="'+id+'"'});
    else {const end=location.startTag.endOffset-(source[location.startTag.endOffset-2]==='/'?2:1);edits.push({start:end,end,text:' '+NODE_ID_ATTR+'="'+id+'"'});}
   }
  }visit(child);
 }};visit(root);
 let html=source;for(const edit of edits.sort((a,b)=>b.start-a.start))html=html.slice(0,edit.start)+edit.text+html.slice(edit.end);
 return {html,changed:html!==source,nodeIds:normalized.nodeIds};
}
