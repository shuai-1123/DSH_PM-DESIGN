import type {PrototypePagePlan} from '../../shared/prototypePagePlan';
export function canStartRecognizedScreenshotPage(plan:PrototypePagePlan,attachmentCount:number){
 return attachmentCount===1&&plan.pages.length===1&&!/^(?:页面|界面|截图(?:页面|界面)?|原型)\s*\d*$/.test(plan.pages[0].title.trim())&&!/待确认|未识别/.test(plan.pages[0].title);
}
