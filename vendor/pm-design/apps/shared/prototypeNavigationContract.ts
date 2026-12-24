import {readHtmlDocuments} from './prototypeHtmlDocuments';
const ownedLegacyBridge=/<script\b[^>]*\bdata-pm-authored-navigation-compat\s*=\s*["'][12]["']/i;
/** Acceptance seals attest delivery, not the navigation implementation. A legacy
 * prototype edited today can have a v2 seal while retaining its owned bridge. */
export function needsLegacyPrototypeNavigation(source:string):boolean {
 if(!/<!--pm-preview-accepted:v2:[a-f0-9]{64}-->/.test(source)||ownedLegacyBridge.test(source))return true;
 // A saved multi-document envelope escapes the leaf's script attributes.
 return Boolean(readHtmlDocuments(source)?.some(doc=>ownedLegacyBridge.test(doc.html)));
}
