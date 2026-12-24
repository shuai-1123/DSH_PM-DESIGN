import {prioritizePrototypeComponentCss} from '../../shared/prototypeCssPriority';
import {cleanPrototypeHtmlForPreview} from './prototypeSanitize';
import {ensureBuilderAssets} from './scopeBuilder';
/** Component repair belongs to system-authored surfaces, not AI-free HTML. */
export function preparePrototypePreviewHtml(source:string,manual:boolean){
 if(!manual)return source;
 return ensureBuilderAssets(prioritizePrototypeComponentCss(cleanPrototypeHtmlForPreview(source)));
}
