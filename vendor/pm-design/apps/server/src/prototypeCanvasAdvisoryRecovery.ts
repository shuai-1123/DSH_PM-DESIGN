import type {CanvasPage} from '../../shared/prototypeCanvas.js';
import {prepareDirectHtmlPage} from './prototypeDirectHtmlPage.js';
/** Reuse completed drafts rejected ONLY by the removed visual-layout gate.
 * Identity, script namespace and revision/binding protections still apply. */
export function recoverLegacyLayoutDraft(page:CanvasPage):boolean{
 if(!/^(?:所选 Skill 要求 Web 菜单与顶部导航栏|Page contains only a heading)/.test(page.error||'')||!page.generationEndedAt||!/<\/html\s*>/i.test(page.html))return false;
 const prepared=prepareDirectHtmlPage(page.html,page);
 page.html=prepared.html;page.fragment=prepared.fragment;page.status='ready';page.error=undefined;
 return true;
}
