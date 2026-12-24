import {resolveHtmlDocument} from './prototypeHtmlDocuments.js';
/** A scope chooses a complete document; it is never a DOM or script boundary. */
export function canvasPagePreviewSource(source:string,surfaceId?:string,_directoryPageIds:string[]=[]):string{return resolveHtmlDocument(source,surfaceId);}
