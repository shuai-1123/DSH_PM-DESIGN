/** Preview compatibility for existing prototypes with clipped action columns. */
export function ensurePrototypeTableActionLayout(doc: Document) {
  if(doc.getElementById('pm-table-action-layout'))return;
  const style=doc.createElement('style');
  style.id='pm-table-action-layout';
  style.textContent='td:is(.op-cell,.actions,.action-cell,:last-child):has(> button ~ button,> a ~ a,> button ~ a,> a ~ button){white-space:normal!important}';
  (doc.head||doc.documentElement).appendChild(style);
}
