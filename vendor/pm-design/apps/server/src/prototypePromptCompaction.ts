import {FREE_NO_STYLE_WEB_RULE,QUERY_SELECT_ARROW_RULE} from './prototypeUiRequirements.js';
import {SIMPLE_PROTOTYPE_PRESENTATION_RULE,PROTOTYPE_HTML_ACCEPTANCE,PROTOTYPE_FILE_ACCEPTANCE,PROTOTYPE_FREE_NO_STYLE_ACCEPTANCE} from './systemSkillContracts.js';
/** Remove only exact, app-owned rule blocks. Never summarize business text, PRD or custom Skills. */
export function compactPrototypeSystemText(text:string):string {
  let result=text;
  for(const block of [PROTOTYPE_FREE_NO_STYLE_ACCEPTANCE,PROTOTYPE_HTML_ACCEPTANCE,PROTOTYPE_FILE_ACCEPTANCE,FREE_NO_STYLE_WEB_RULE,SIMPLE_PROTOTYPE_PRESENTATION_RULE,QUERY_SELECT_ARROW_RULE])result=result.split(block).join('');
  return result;
}
