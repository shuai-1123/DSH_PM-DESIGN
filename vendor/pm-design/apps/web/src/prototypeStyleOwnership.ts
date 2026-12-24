/** Historical scope merges appended page CSS to the disposable builder stylesheet.
 * Extract only the explicit merge suffix before refreshing that system stylesheet.
 * Preserve its original cascade position and never copy obsolete builder rules. */
export function preserveMergedPageCssOnBuilderRefresh(html: string): string {
  return html.replace(/<style\b[^>]*\bdata-pm-builder-css\b[^>]*>([\s\S]*?)<\/style>\s*/gi, (_full, css: string) => {
    const marker = css.indexOf("/* — scope merge — */");
    if (marker < 0) return "";
    const pageCss = css.slice(marker).trim();
    return `<style data-pm-page-css="1">\n${pageCss}\n</style>\n`;
  });
}
