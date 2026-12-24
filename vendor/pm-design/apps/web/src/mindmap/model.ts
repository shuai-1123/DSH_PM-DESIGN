export type MindmapTable = { id: string; rows: string[][] };
export const MAX_MINDMAP_TABLE_ROWS = 100;
export const MAX_MINDMAP_TABLE_COLUMNS = 20;
export type MindmapNode = { id: string; label: string; parentId?: string; collapsed?: boolean; w?: number; tables?: MindmapTable[] };
export type MindmapDoc = { v: 1; rootId: string; nodes: MindmapNode[]; theme?: "blue" | "colorful" };
export const DEFAULT_MINDMAP_DOC: MindmapDoc = { v: 1, rootId: "root", theme: "colorful", nodes: [
  { id: "root", label: "需求主题" }, { id: "users", label: "用户与场景", parentId: "root" },
  { id: "goal", label: "业务目标", parentId: "root" }, { id: "scope", label: "功能范围", parentId: "root" },
  { id: "user", label: "目标用户", parentId: "users" }, { id: "scene", label: "核心场景", parentId: "users" },
  { id: "problem", label: "解决的问题", parentId: "goal" }, { id: "metric", label: "成功指标", parentId: "goal" },
  { id: "feature", label: "核心功能", parentId: "scope" }, { id: "limit", label: "边界与约束", parentId: "scope" },
] };
export function parseMindmapDoc(source: string): MindmapDoc { try { const value = JSON.parse(source) as MindmapDoc; if (value.v === 1 && value.rootId === "" && Array.isArray(value.nodes) && value.nodes.length === 0) return value; if (value.v === 1 && value.rootId && Array.isArray(value.nodes) && value.nodes.some((n) => n.id === value.rootId)) return {...value,nodes:value.nodes.map(node=>node.tables===undefined?node:{...node,tables:normalizeMindmapTables(node.tables)})}; } catch { /* safe default */ } return structuredClone(DEFAULT_MINDMAP_DOC); }
export function serializeMindmapDoc(doc: MindmapDoc): string { return JSON.stringify(doc); }
export function toReferencedMindmapFence(source: string): string { return `\`\`\`pm-mindmap\n${serializeMindmapDoc(parseMindmapDoc(source))}\n\`\`\``; }
export function mindmapNodeCount(source: string): number { return parseMindmapDoc(source).nodes.length; }
export function replacePmMindmapBlockMatching(markdown: string, oldSource: string, next: MindmapDoc): string {
  const replacement = toReferencedMindmapFence(serializeMindmapDoc(next)); const exact = toReferencedMindmapFence(oldSource);
  if (markdown.includes(exact)) return markdown.replace(exact, replacement);
  const hit = [...markdown.matchAll(/```pm-mindmap[^\n]*\n([\s\S]*?)```/g)].find((m) => parseMindmapDoc(m[1]).rootId === parseMindmapDoc(oldSource).rootId);
  return hit?.[0] ? markdown.replace(hit[0], replacement) : markdown;
}

/** Explicit node width is shared by the editor and readonly embeds. */
export function mindmapNodeWidth(width: unknown): number | undefined {
  return typeof width === "number" && Number.isFinite(width) ? Math.max(96,Math.min(1200,Math.round(width))) : undefined;
}
export function resizeMindmapNode(doc: MindmapDoc, id: string, width: number): MindmapDoc {
  const w=mindmapNodeWidth(width);
  if(w===undefined)return doc;
  return {...doc,nodes:doc.nodes.map(node=>node.id===id?{...node,w}:node)};
}

/** Table cells remain plain text in the same versioned document as their node. */
function normalizeMindmapTables(value: unknown): MindmapTable[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  return value.flatMap((table: unknown) => {
    if (!table || typeof table !== 'object') return [];
    const data = table as {id?:unknown;rows?:unknown};
    if (typeof data.id !== 'string' || !data.id || ids.has(data.id) || !Array.isArray(data.rows) || !data.rows.length || !data.rows.every(Array.isArray)) return [];
    const width = Math.min(MAX_MINDMAP_TABLE_COLUMNS,data.rows.reduce((width,row)=>Math.max(width,row.length),1));
    const rows = data.rows.slice(0,MAX_MINDMAP_TABLE_ROWS).map(row=>Array.from({length:width},(_,index)=>typeof row[index]==='string'?row[index]:typeof row[index]==='number'||typeof row[index]==='boolean'?String(row[index]):''));
    ids.add(data.id); return [{id:data.id,rows}];
  });
}
export function createMindmapTable(id: string): MindmapTable {
  return {id,rows:Array.from({length:3},()=>Array<string>(3).fill(''))};
}
export function addMindmapTable(doc: MindmapDoc, nodeId: string, table: MindmapTable): MindmapDoc {
  return {...doc,nodes:doc.nodes.map(node=>node.id===nodeId?{...node,tables:[...(node.tables||[]),table]}:node)};
}
export function updateMindmapTable(doc: MindmapDoc, nodeId: string, tableId: string, change: (table: MindmapTable)=>MindmapTable): MindmapDoc {
  return {...doc,nodes:doc.nodes.map(node=>node.id===nodeId?{...node,tables:node.tables?.map(table=>table.id===tableId?change(table):table)}:node)};
}
export function removeMindmapTable(doc: MindmapDoc, nodeId: string, tableId: string): MindmapDoc {
  return {...doc,nodes:doc.nodes.map(node=>node.id===nodeId?{...node,tables:node.tables?.filter(table=>table.id!==tableId)}:node)};
}
export function setMindmapTableCell(table: MindmapTable, row: number, column: number, value: string): MindmapTable {
  if (!table.rows[row] || column<0 || column>=table.rows[row].length) return table;
  return {...table,rows:table.rows.map((cells,index)=>index===row?cells.map((cell,col)=>col===column?value:cell):cells)};
}
export function changeMindmapTableAxis(table: MindmapTable, axis: 'row'|'column', action: 'add'|'delete', at: number): MindmapTable {
  const count = axis==='row'?table.rows.length:table.rows[0]?.length||0;
  const limit = axis==='row'?MAX_MINDMAP_TABLE_ROWS:MAX_MINDMAP_TABLE_COLUMNS;
  if (!count || !Number.isInteger(at) || at<0 || at>=count || (action==='delete'?count<=1:count>=limit)) return table;
  if (axis==='row') {
    const rows=table.rows.map(row=>[...row]);
    if(action==='add')rows.splice(at+1,0,Array<string>(table.rows[0].length).fill(''));else rows.splice(at,1);
    return {...table,rows};
  }
  return {...table,rows:table.rows.map(row=>{const cells=[...row];if(action==='add')cells.splice(at+1,0,'');else cells.splice(at,1);return cells;})};
}
