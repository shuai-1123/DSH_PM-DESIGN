#!/usr/bin/env node
import fs from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/check-navigation.mjs <prototype.html>');
  process.exit(2);
}

const html = fs.readFileSync(file, 'utf8');
const screenIds = new Set();
for (const match of html.matchAll(/<section\b([^>]*)>/gi)) {
  const attrs = match[1];
  const classes = attrs.match(/(?:^|\s)class=["']([^"']+)["']/i)?.[1]?.split(/\s+/) || [];
  const id = attrs.match(/(?:^|\s)id=["']([^"']+)["']/i)?.[1];
  if (id && classes.includes('screen')) screenIds.add(id);
}
const navBlocks = [...html.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/gi)];
const errors = [];

for (let index = 0; index < navBlocks.length; index += 1) {
  const block = navBlocks[index][1];
  const entries = [...block.matchAll(/<(button|a|div)\b([^>]*\bclass=["'][^"']*(?:nav-item|menu-item|menu-btn)[^"']*["'][^>]*)>/gi)];
  const modes = new Set();

  for (const entry of entries) {
    const attrs = entry[2];
    if (/\b(?:toast|alert)\s*\(/i.test(attrs)) {
      errors.push(`导航 ${index + 1} 含 toast/alert 占位跳转`);
      modes.add('placeholder');
      continue;
    }

    const dataTarget = attrs.match(/\bdata-screen=["']([^"']+)["']/i)?.[1];
    const callTarget = attrs.match(/\b(?:showScreen|switchScreen)\s*\(\s*["']([^"']+)["']/i)?.[1];
    const hashTarget = attrs.match(/\bhref=["']#([^"']+)["']/i)?.[1];
    const target = dataTarget || callTarget || hashTarget;

    if (target) {
      modes.add('target');
      if (!screenIds.has(target)) errors.push(`导航 ${index + 1} 指向不存在的页面 #${target}`);
    } else if (!/\b(?:aria-disabled=["']true["']|disabled\b)/i.test(attrs)) {
      modes.add('inert');
    } else {
      modes.add('static');
    }
  }

  const businessModes = [...modes].filter(mode => mode !== 'static');
  if (businessModes.includes('target') && businessModes.includes('inert')) {
    errors.push(`导航 ${index + 1} 混用了可跳转项和无响应项`);
  }
}

if (errors.length) {
  console.error([...new Set(errors)].map(error => `- ${error}`).join('\n'));
  process.exit(1);
}

console.log(JSON.stringify({ ok: true, navigationRegions: navBlocks.length, screens: screenIds.size }));
