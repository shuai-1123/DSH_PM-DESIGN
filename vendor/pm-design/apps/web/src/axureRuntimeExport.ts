import { activatePrototypeScope } from './impactScope';
import { buildRuntimeComponentAxvgPayload } from './vendor/axhub/runtimeClipboard';

export const AXURE_RUNTIME_FONT_LINK = '\"><script type="text/javascript" src="https://static.axhub.im/lib/runtime.js"></script><link href="';

const xml = (value: string) => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));

export function buildAxureRuntimeExport(input: {
  html: string; title: string; screenId?: string; overlayId?: string; mobile?: boolean;
}) {
  if (!input.html.trim()) throw new Error('当前没有可导出的原型');
  const width = input.mobile ? 375 : 1280;
  const height = input.mobile ? 812 : 800;
  // Keep the complete document: removing other nodes can break shared handlers.
  const html = activatePrototypeScope(input.html, {
    screenId: input.screenId, parentScreenId: input.screenId,
    overlayId: input.overlayId, surfaceKind: input.overlayId ? 'modal' : 'screen',
  });
  // Runtime provides React. A separate document preserves scripts and CSS without
  // letting prototype scripts operate on the surrounding Axure page.
  const code = `var Component = function PMDesignPrototype() {
    return window.React.createElement('iframe', {
      title: ${JSON.stringify(input.title)},
      srcDoc: ${JSON.stringify(html)},
      sandbox: 'allow-scripts allow-forms allow-modals allow-downloads',
      style: {width:'100%',height:'100%',minHeight:${height},border:0,display:'block'}
    });
  }; window.Component = Component;`;
  const extra = xml(encodeURIComponent(JSON.stringify({ code })));
  const data = xml(encodeURIComponent(JSON.stringify({ time: Date.now(), config: {} })));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" AxExtraData="${extra}" AxData="${data}"><rect width="100%" height="100%" fill="#f5f7fb"/><text x="40" y="70" font-size="26" fill="#1f2937">${xml(input.title)}</text><text x="40" y="112" font-size="16" fill="#64748b">PM Design · 交互原型 · 请在 Axure 预览中运行</text></svg>`;
  const payload = buildRuntimeComponentAxvgPayload({ svgContent: svg, width, height });
  return { svg, code, html, clipboard: `// axvg\n${JSON.stringify(payload)}` };
}
