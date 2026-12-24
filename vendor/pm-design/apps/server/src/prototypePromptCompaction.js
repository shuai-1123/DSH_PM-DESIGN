"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.compactPrototypeSystemText = compactPrototypeSystemText;
var prototypeUiRequirements_js_1 = require("./prototypeUiRequirements.js");
var systemSkillContracts_js_1 = require("./systemSkillContracts.js");
/** Remove only exact, app-owned rule blocks. Never summarize business text, PRD or custom Skills. */
function compactPrototypeSystemText(text) {
    var result = text;
    for (var _i = 0, _a = [systemSkillContracts_js_1.PROTOTYPE_FREE_NO_STYLE_ACCEPTANCE, systemSkillContracts_js_1.PROTOTYPE_HTML_ACCEPTANCE, systemSkillContracts_js_1.PROTOTYPE_FILE_ACCEPTANCE, prototypeUiRequirements_js_1.FREE_NO_STYLE_WEB_RULE, systemSkillContracts_js_1.SIMPLE_PROTOTYPE_PRESENTATION_RULE, prototypeUiRequirements_js_1.QUERY_SELECT_ARROW_RULE]; _i < _a.length; _i++) {
        var block = _a[_i];
        result = result.split(block).join('');
    }
    return result;
}
