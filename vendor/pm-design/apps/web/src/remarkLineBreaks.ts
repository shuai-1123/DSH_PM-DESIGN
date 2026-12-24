type MarkdownNode={type:string;value?:string;children?:MarkdownNode[]};
/** Preserve author-entered soft line breaks without rewriting stored Markdown. */
export function remarkLineBreaks(){
 return (tree:MarkdownNode)=>{
  function visit(node:MarkdownNode){
   if(!node.children||['code','inlineCode','html'].includes(node.type))return;
   node.children=node.children.flatMap(child=>{
    if(child.type==='text'&&child.value?.includes('\n'))return child.value.split(/\r?\n/).flatMap((value,index)=>index?[{type:'break'},{type:'text',value}]:[{type:'text',value}]);
    visit(child);return [child];
   });
  }
  visit(tree);
 };
}
