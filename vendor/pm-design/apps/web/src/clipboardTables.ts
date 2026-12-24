import { parseFragment } from 'parse5';

type Node = { tagName?: string; nodeName?: string; value?: string; attrs?: {name:string;value:string}[]; childNodes?: Node[] };
const attr = (n:Node,k:string) => n.attrs?.find(a=>a.name===k)?.value || '';
const escape = (s:string) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const role = (n:Node) => attr(n,'role');
const isTable = (n:Node) => n.tagName==='table' || ['table','grid'].includes(role(n));
const isCallout = (n:Node) => n.tagName==='aside' || /(?:^|\s)notion-callout(?:-block)?(?:\s|$)/.test(attr(n,'class'));
const isRow = (n:Node) => n.tagName==='tr' || role(n)==='row';
const isCell = (n:Node) => ['td','th'].includes(n.tagName || '') || ['cell','gridcell','columnheader','rowheader'].includes(role(n));
function descendants(n:Node, match:(n:Node)=>boolean):Node[] {
  return (n.childNodes || []).flatMap(c=>match(c)?[c]:isTable(c)?[]:descendants(c,match));
}
const isBlock = (n:Node) => isTable(n) || /^(p|div|h[1-6]|pre|blockquote|ul|ol|li|aside)$/.test(n.tagName || '');
const isEmptyWrapper = (n:Node):boolean => n.nodeName==='#text'
  ? /^[\s\u200b\ufeff]*$/.test(n.value || '')
  : /^(p|div|span|br)$/.test(n.tagName || '') && (n.childNodes || []).every(isEmptyWrapper);
function renderChildren(n:Node, preserveWhitespace=false):string {
  const children=n.childNodes || [];
  return children.map((child,index)=>{
    if(!preserveWhitespace) {
      // Formatting newlines become visible inside Vditor's pre-wrap editor.
      if(child.nodeName==='#text' && /^[\t\n\r ]*$/.test(child.value || '') &&
        (!children[index-1] || !children[index+1] || isBlock(children[index-1]) || isBlock(children[index+1])))return '';
      if(isEmptyWrapper(child)) {
        const next=children.slice(index+1).find(sibling=>!isEmptyWrapper(sibling));
        const previous=children.slice(0,index).reverse().find(sibling=>!isEmptyWrapper(sibling));
        if((next && isTable(next)) || (previous && isTable(previous)))return '';
      }
    }
    return render(child,preserveWhitespace);
  }).join('');
}
function render(n:Node,preserveWhitespace=false):string {
  if(n.nodeName==='#text')return escape(preserveWhitespace ? n.value || '' : (n.value || '').replace(/[\t\r\n ]+/g,' '));
  if(['script','style','iframe','object','svg','template'].includes(n.tagName || ''))return '';
  if(isTable(n))return renderTable(n);
  if(isCallout(n)) {
    const style=attr(n,'class')+' '+attr(n,'style');
    const type=/red|pink|rgb\(255,\s*226,\s*221\)/i.test(style)?'CAUTION':/yellow|orange|rgb\(253,\s*236,\s*200\)/i.test(style)?'WARNING':/green/i.test(style)?'TIP':/purple/i.test(style)?'IMPORTANT':'NOTE';
    const inner=renderChildren(n,preserveWhitespace);
    return `<blockquote><p>[!${type}]</p>${inner}</blockquote>`;
  }
  const inner=renderChildren(n,preserveWhitespace || n.tagName==='pre');
  if(n.tagName==='br')return '<br>';
  if(n.tagName==='a') {
    const href=attr(n,'href');
    return /^(https?:\/\/|mailto:|\/[^/]|#)/i.test(href)?`<a href="${escape(href)}">${inner}</a>`:inner;
  }
  if(n.tagName==='img') {
    const src=attr(n,'src');
    return /^(https?:\/\/|data:image\/(png|jpeg|gif|webp);base64,|\/[^/])/i.test(src)?`<img src="${escape(src)}" alt="${escape(attr(n,'alt'))}">`:'';
  }
  const tag=n.tagName || '';
  if(['p','div','h1','h2','h3','h4','h5','h6','strong','b','em','i','s','del','u','code','pre','blockquote','ul','ol','li'].includes(tag))return `<${tag}>${inner}</${tag}>`;
  return inner;
}
function renderTable(n:Node):string {
  const grid:string[][]=[];
  for(const [r,row] of descendants(n,isRow).entries()) {
    grid[r] ||= [];
    let col=0;
    for(const cell of descendants(row,isCell)) {
      while(grid[r][col]!==undefined)col++;
      const width=Math.min(50,Math.max(1,Number(attr(cell,'colspan')) || 1));
      const height=Math.min(100,Math.max(1,Number(attr(cell,'rowspan')) || 1));
      const content=renderChildren(cell).replace(/<\/?(?:p|div)>/g,'<br>').replace(/(?:<br>){2,}/g,'<br>').replace(/^(?:<br>)+|(?:<br>)+$/g,'');
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){grid[r+y] ||= [];grid[r+y][col+x]=y===0&&x===0?content:'';}
      col+=width;
    }
  }
  return gridToHtml(grid);
}
function gridToHtml(rows:string[][]):string {
  const width=Math.max(0,...rows.map(r=>r.length));
  if(!width)return '';
  const row=(cells:string[],tag:string)=>'<tr>'+Array.from({length:width},(_,i)=>`<${tag}>${cells[i] || ''}</${tag}>`).join('')+'</tr>';
  return `<table><thead>${row(rows[0],'th')}</thead><tbody>${rows.slice(1).map(r=>row(r,'td')).join('') || row([],'td')}</tbody></table>`;
}
/** Recognize HTML tables/ARIA grids and tab-separated cell selections, preserving surrounding rich text. */
export function clipboardTableHtml(html:string,text:string):string|null {
  if(html) {
    const root=parseFragment(html) as unknown as Node;
    if(descendants(root,n=>isTable(n)||isCallout(n)).length)return render(root);
    // Rich non-table content must retain its normal paste behavior.
    if(html.replace(/<!--[\s\S]*?-->/g,'').trim())return null;
  }
  if(!text.includes('\t'))return null;
  // Quoted TSV permits tabs/newlines inside a cell and doubled quotation marks.
  const rows:string[][]=[[]];let cell='',quoted=false;
  const source=text.replace(/\r\n?/g,'\n').replace(/\n$/,'');
  for(let i=0;i<source.length;i++) {
    const c=source[i];
    if(c==='"' && (quoted || cell==='')) {
      if(quoted && source[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;
    }else if(!quoted && (c==='\t'||c==='\n')) {
      rows[rows.length-1].push(escape(cell).replace(/\n/g,'<br>'));cell='';if(c==='\n')rows.push([]);
    }else cell+=c;
  }
  if(quoted)return null;
  rows[rows.length-1].push(escape(cell).replace(/\n/g,'<br>'));
  if(rows[0].length<2 || rows.some(r=>r.length!==rows[0].length))return null;
  return gridToHtml(rows);
}

/** Convert Notion exported <aside> blocks without changing other Markdown. */
export function normalizeNotionCalloutMarkdown(source:string):string {
  return source.replace(/<aside\b[^>]*>([\s\S]*?)<\/aside>/gi, (_full,body:string) => {
    const content=body.trim();
    const type=/^(?:⚠|🚨)/u.test(content)?'WARNING':/^(?:✅|💚)/u.test(content)?'TIP':'NOTE';
    return `> [!${type}]\n>\n`+content.split(/\r?\n/).map(line=>`> ${line}`).join('\n');
  });
}
