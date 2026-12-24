type Node={type:string;value?:string;children?:Node[];position?:{start:{offset?:number};end:{offset?:number}}};
/** CommonMark can reject closing ** after Chinese punctuation before Chinese text.
 * Repair only leftover paired Chinese emphasis in prose, never code or escaped markers. */
export function remarkChineseStrong(){return(tree:Node,file:{value?:unknown})=>{
 const source=String(file.value||'');
 function visit(parent:Node){
  if(!parent.children||['code','inlineCode','html'].includes(parent.type))return;
  parent.children=parent.children.flatMap(node=>{
   if(node.type!=='text'){visit(node);return[node];}
   const text=node.value||'',raw=source.slice(node.position?.start.offset,node.position?.end.offset);
   if(raw.includes('\\*')||!text.includes('**'))return[node];
   const result:Node[]=[];let from=0;
   for(const match of text.matchAll(/\*\*([^*\n]+?)\*\*/g)){
    const label=match[1].trim();if(!/[\u3400-\u9fff]/.test(label))continue;
    if(match.index!>from)result.push({type:'text',value:text.slice(from,match.index)});
    result.push({type:'strong',children:[{type:'text',value:label}]});from=match.index!+match[0].length;
   }
   if(!result.length)return[node];if(from<text.length)result.push({type:'text',value:text.slice(from)});return result;
  });
 }visit(tree);
};}
