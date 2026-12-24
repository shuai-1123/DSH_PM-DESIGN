import fs from 'node:fs';
import { parse } from 'parse5';
const project = 'aOXknrqYDzxgWHjPD6XeV';
const token = process.env.PM_DESIGN_TOKEN;
if (!token) throw Error('Missing local session');
async function req(path: string, body?: unknown) {
  const r = await fetch(`http://127.0.0.1:7458/api/projects/${project}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || `HTTP ${r.status}`);
  return data;
}
const { document: doc } = await req('/documents/prototype');
const ast = parse(doc.content, { sourceCodeLocationInfo: true });
const nodes: any[] = [];
function walk(n: any) { nodes.push(n); for (const child of n.childNodes || []) walk(child); }
walk(ast);
const attr = (n: any, key: string) => n.attrs?.find((a: any) => a.name === key)?.value;
const root = nodes.find(n => attr(n, 'id') === 'pm-创建ASIN-新增站点图片-vbr3');
if (!root) throw Error('Missing target root');
if (doc.content.includes('data-pm-asin-layout="1"')) throw Error('Already repaired');
const children = root.childNodes.filter((n: any) => n.tagName);
const side = children.find((n: any) => attr(n, 'class') === 'oms-sidebar');
const main = children.find((n: any) => attr(n, 'class') === 'oms-main');
if (!side || !main || children.indexOf(main) !== children.indexOf(side) + 1) throw Error('Unexpected page structure');
const start = side.sourceCodeLocation.startOffset;
const end = main.sourceCodeLocation.endOffset;
const wrapper = '<div data-pm-asin-layout="1" style="display:flex!important;flex-direction:row!important;flex:1 1 auto;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden">';
const content = doc.content.slice(0, start) + wrapper + doc.content.slice(start, end) + '</div>' + doc.content.slice(end);
fs.writeFileSync('/tmp/asin-images-inner-layout-before.json', JSON.stringify(doc));
fs.writeFileSync('/tmp/asin-images-inner-layout-after.html', content);
if (!process.argv.includes('--save')) {
  console.log(JSON.stringify({ project, revision: doc.revision, before: doc.content.length, after: content.length, change: 'Wrap existing sidebar and main; preserve their exact HTML' }));
} else {
  const result = await req('/documents/mutation', { writes: [{ type: 'prototype', content, revision: doc.revision }], reason: 'repair_asin_images_installed_desktop_layout' });
  const { document: check } = await req('/documents/prototype');
  if (!check.content.includes('data-pm-asin-layout="1"') || !check.content.includes('display:flex!important;flex-direction:row!important;flex:1 1 auto')) throw Error('Saved wrapper missing');
  console.log(JSON.stringify({ verified: true, revision: check.revision, saved: result.documents?.map((d: any) => ({ type: d.type, revision: d.revision })) }));
}
