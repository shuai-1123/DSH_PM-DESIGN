import { prototypeHtmlDocuments } from "../../shared/prototypeHtmlDocuments";
import { parsePrototypePages } from "../../shared/prototypePages";
import { parse } from "parse5";

type Candidate = {
  kind: "screen" | "modal" | "drawer";
  id: string;
  title: string;
  parentScreenId?: string;
  label: string;
  aliasIds: string[];
};

/** Document aliases may be separate navigable pages; read their authored titles. */
export function listPrototypeBindingCandidates(html: string): Candidate[] {
  const docs = prototypeHtmlDocuments(html);
  const pages = parsePrototypePages(html).pages;
  const labels = { screen: "整页", modal: "弹窗", drawer: "抽屉" };
  const out: Candidate[] = [];
  const authoredTitles = new Map<string, string>();
  for (const doc of docs || []) {
    const tree = parse(doc.html);
    const text = (n: any): string => n.nodeName === "#text" ? n.value || "" : (n.childNodes || []).map(text).join("");
    const visit = (n: any) => {
      const attrs = Object.fromEntries((n.attrs || []).map((a: any) => [a.name, a.value]));
      if (attrs.id && [doc.surfaceId, ...(doc.aliases || [])].includes(attrs.id)) {
        let heading = "";
        const findHeading = (child: any) => {
          if (!heading && /^h[1-4]$/.test(child.tagName || "")) heading = text(child).replace(/\s+/g, " ").trim();
          if (!["script", "style", "template"].includes(child.tagName)) for (const c of child.childNodes || []) findHeading(c);
        };
        findHeading(n);
        const title = attrs["data-title"] || heading || attrs["data-scope"];
        if (title) authoredTitles.set(attrs.id, title);
      }
      if (!["script", "style", "template"].includes(n.tagName)) for (const c of n.childNodes || []) visit(c);
    };
    visit(tree);
  }
  const contexts = new Map<Candidate, string>();
  const seen = new Set<string>();
  for (const page of pages) {
    if (page.kind === "screen" && !page.root || !page.id || /overlay$/i.test(page.id)) continue;
    const key = `${page.kind}:${page.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const doc = docs?.find(d => d.surfaceId === page.id || d.aliases?.includes(page.id));
    const title = authoredTitles.get(page.id) || (page.kind === "screen" ? page.scope || page.title : page.label || page.scope || page.title);
    const item: Candidate = {
      kind: page.kind, id: page.id, title,
      parentScreenId: page.parentId || undefined,
      label: `${labels[page.kind]} · ${title && title !== page.id ? title : "未命名" + labels[page.kind]}`,
      aliasIds: [page.id],
    };
    out.push(item);
    const parent = pages.find(p => p.id === page.parentId);
    let context = parent?.title || "";
    if (doc) {
      const tree = parse(doc.html);
      const text = (n: any): string => n.nodeName === "#text" ? n.value || "" : (n.childNodes || []).map(text).join("");
      const visit = (n: any) => {
        const attrs = Object.fromEntries((n.attrs || []).map((a: any) => [a.name, a.value]));
        if (!context && (attrs["data-module"] || attrs["data-menu-path"])) context = attrs["data-menu-path"] || attrs["data-module"];
        if (!context && n.tagName === "title") context = text(n).trim();
        for (const c of n.childNodes || []) visit(c);
      };
      visit(tree);
    }
    contexts.set(item, context);
  }
  for (const item of out) {
    const peers = out.filter(p => p.kind === item.kind && p.title === item.title);
    if (peers.length < 2) continue;
    const context = contexts.get(item);
    const platform = pages.find(p => p.id === item.id)?.platform;
    if (context && context !== item.title) item.label += ` / ${context}`;
    if (platform && peers.some(p => pages.find(page => page.id === p.id)?.platform !== platform)) item.label += platform === "mobile" ? "（移动端）" : "（Web 端）";
  }
  // When authored metadata cannot distinguish different pages, say so explicitly.
  const groups = new Map<string, Candidate[]>();
  for (const item of out) groups.set(item.label, [...(groups.get(item.label) || []), item]);
  for (const group of groups.values()) if (group.length > 1) group.forEach((item, index) => { item.label += `（同名页面 ${index + 1}）`; });
  return out;
}
