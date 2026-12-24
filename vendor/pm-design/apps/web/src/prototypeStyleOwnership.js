"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.preserveMergedPageCssOnBuilderRefresh = preserveMergedPageCssOnBuilderRefresh;
/** Historical scope merges appended page CSS to the disposable builder stylesheet.
 * Extract only the explicit merge suffix before refreshing that system stylesheet.
 * Preserve its original cascade position and never copy obsolete builder rules. */
function preserveMergedPageCssOnBuilderRefresh(html) {
    return html.replace(/<style\b[^>]*\bdata-pm-builder-css\b[^>]*>([\s\S]*?)<\/style>\s*/gi, function (_full, css) {
        var marker = css.indexOf("/* — scope merge — */");
        if (marker < 0)
            return "";
        var pageCss = css.slice(marker).trim();
        return "<style data-pm-page-css=\"1\">\n".concat(pageCss, "\n</style>\n");
    });
}
