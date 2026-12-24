import fs from 'node:fs';
import { parse } from 'parse5';
import { mapCssRuleSelectors } from '../cssScopeRules.js';

const original = JSON.parse(fs.readFileSync('/tmp/crm-prototype-before-repair.json', 'utf8'));
const html: string = original.document.content;
const ids = new Set<string>();
const scripts: string[] = [];
function visit(node: any) {
  for (const attr of node.attrs || []) if (attr.name === 'id') ids.add(attr.value);
  if (node.tagName === 'script') scripts.push((node.childNodes || []).map((n: any) => n.value || '').join(''));
  for (const child of node.childNodes || []) visit(child);
  if (node.content) visit(node.content);
}
visit(parse(html));
const js = scripts.join('\n');
let removed = 0;
const missing = new Set<string>();
const content = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, open, css, close) => {
  // Keep complex selectors unchanged; only remove stale generated component scopes.
  return open + mapCssRuleSelectors(css, selector => {
    if (/\\/.test(selector)) return selector;
    let plain = selector.replace(/\[[^\]]*\]/g, '');
    while (/\([^()]*\)/.test(plain)) plain = plain.replace(/\([^()]*\)/g, '');
    if (/[()]/.test(plain)) return selector;
    const scopedIds = [...plain.matchAll(/#([\p{L}\p{N}_-]+)/gu)].map(m => m[1]);
    const stale = scopedIds.find(id => /^(lib-|pm-)/.test(id) && !ids.has(id) && !js.includes(id));
    if (!stale) return selector;
    missing.add(stale); removed++;
    return '';
  }) + close;
});
const strip = (s: string) => s.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '<style></style>');
if (strip(content) !== strip(html)) throw Error('Non-CSS content changed');
fs.writeFileSync('../../output/crm-performance-repair/before.json', JSON.stringify(original));
fs.writeFileSync('../../output/crm-performance-repair/candidate.html', content);
fs.writeFileSync('../../output/crm-performance-repair/report.json', JSON.stringify({ revision: original.document.revision, before: html.length, after: content.length, removedSelectors: removed, staleScopeIds: [...missing], nonCssUnchanged: true }, null, 2));
console.log({ before: html.length, after: content.length, removedSelectors: removed, staleScopeIds: missing.size });
