import {createHash} from 'node:crypto';
import type {acceptPrototypePreview,PreviewAcceptanceOptions} from './prototypePreviewAcceptance.js';
import {PROTOTYPE_PREVIEW_VERSION} from '../../web/src/prototypePreviewDocument.js';
/** Saving AI output does not run or certify it. Revision, scope and binding guards
 * remain in the canonical candidate/atomic commit paths. Explicit browser audits
 * still use acceptPrototypePreview independently of saving. Never normalize here. */
export async function preparePrototypeForSave(source:string,options:PreviewAcceptanceOptions={}):ReturnType<typeof acceptPrototypePreview>{
 options.signal?.throwIfAborted();
 const performance={browserStarts:0,previewChecks:0,reusedChecks:0,checkMs:0};
 try{options.onPerformance?.({totalMs:0,prepareMs:0,...performance,verifiedPreviews:0,requestedPreviews:0});}catch{}
 return [{screenId:'',digest:createHash('sha256').update(source).digest('hex'),version:PROTOTYPE_PREVIEW_VERSION,browserVerified:false,planId:options.editPlan?.interactions?.planId,performance,verificationLevel:options.verificationLevel||'delivery',interactionVerification:'not-run'}];
}
