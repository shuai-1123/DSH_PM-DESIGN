import {parseMindmapDoc,type MindmapTable} from './model';
import {mindmapTableColumnWidths,mindmapNodeContentWidth} from './tableLayout';

/** Use a semantic grid in Vditor previews so its Markdown table tools cannot edit the preview DOM. */
function readonlyTable(data:MindmapTable):HTMLElement {
 const widths=mindmapTableColumnWidths(data);
 const outer=document.createElement('div');outer.className='pm-mindmap-table';outer.dataset.mindmapTableId=data.id;
 const scroll=document.createElement('div');scroll.className='pm-mindmap-table-scroll';outer.append(scroll);
 const table=document.createElement('div');table.setAttribute('role','table');table.setAttribute('aria-label','节点表格');table.style.width=`${widths.reduce((sum,width)=>sum+width,0)}px`;scroll.append(table);
 data.rows.forEach((cells,index)=>{
  const row=document.createElement('div');row.className='pm-mindmap-static-row';row.setAttribute('role','row');row.style.gridTemplateColumns=widths.map(width=>`${width}px`).join(' ');
  cells.forEach(value=>{const cell=document.createElement('div');cell.className='pm-mindmap-static-cell';cell.setAttribute('role',index===0?'columnheader':'cell');cell.textContent=value||'\u00a0';row.append(cell);});table.append(row);
 });return outer;
}

/** Vditor 不认识 pm-mindmap；在 WYSIWYG 中用可视化卡片替换原始 JSON，点击后弹窗编辑。 */
export function renderEditorMindmaps(host: HTMLElement, markdown: string, onOpen: (source: string) => void) {
  const sources = [...markdown.matchAll(/```pm-mindmap[^\n]*\n([\s\S]*?)```/g)].map((m) => m[1].trim());
  const mounted = [...host.querySelectorAll<HTMLElement>(".pm-editor-mindmap-preview")];
  if (mounted.length === sources.length && mounted.every((el, index) => el.dataset.source === sources[index])) return;
  mounted.forEach((el) => el.remove());
  host.querySelectorAll<HTMLElement>("[data-pm-mindmap-hidden='1']").forEach((el) => { el.style.display = ""; delete el.dataset.pmMindmapHidden; });
  const candidates = [...host.querySelectorAll<HTMLElement>('[data-type="code-block"], .vditor-wysiwyg__block')];
  for (const source of sources) {
    const doc = parseMindmapDoc(source); const root = doc.nodes.find((n) => n.id === doc.rootId); if (!root) continue;
    const code = candidates.find((el) => { const text = el.textContent || ""; return !el.dataset.pmMindmapHidden && text.includes('"rootId"') && text.includes(root.label); });
    if (!code) continue;
    code.dataset.pmMindmapHidden = "1"; code.style.display = "none";
    const card = document.createElement("div"); card.className = "pm-editor-mindmap-preview pm-mindmap-embed is-editable"; card.dataset.source = source; card.tabIndex = 0; card.contentEditable = "false";
    const badge = document.createElement("span"); badge.className = "pm-mindmap-edit-badge"; badge.textContent = "点击弹窗编辑思维导图"; card.append(badge);
    const byParent = new Map<string, typeof doc.nodes>(); for (const node of doc.nodes) if (node.parentId) byParent.set(node.parentId, [...(byParent.get(node.parentId) || []), node]);
    const make = (node: typeof root, depth: number): HTMLLIElement => { const li = document.createElement("li"); const label = document.createElement("div"); label.className = `pm-mindmap-node depth-${Math.min(depth, 5)}`; const title=document.createElement("span");title.className="pm-mindmap-node-label";title.textContent=node.label;label.append(title);label.style.width=`${mindmapNodeContentWidth(node,depth===0)}px`;label.style.maxWidth="none";if(node.tables?.length){label.classList.add("has-tables");node.tables.forEach(table=>label.append(readonlyTable(table)));} li.append(label); const children = byParent.get(node.id) || []; if (children.length) { const ul = document.createElement("ul"); children.forEach((child) => ul.append(make(child, depth + 1))); li.append(ul); } return li; };
    const tree = document.createElement("ul"); tree.className = "pm-mindmap-tree"; tree.append(make(root, 0)); card.append(tree);
    card.addEventListener("click", () => onOpen(source)); code.insertAdjacentElement("afterend", card);
  }
}

