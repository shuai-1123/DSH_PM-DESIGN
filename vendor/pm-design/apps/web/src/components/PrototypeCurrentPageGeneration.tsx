import type {CanvasPage} from '../../../shared/prototypeCanvas';
import {PrototypeLoadingIllustration} from './ScaledPrototypeFrame';

export function PrototypeCurrentPageGeneration({page}:{page:CanvasPage}){
 return <div className="studio-current-page-generation" data-generating-page={page.id} role="status">
  <PrototypeLoadingIllustration text={'正在生成原型：'+page.title} />
 </div>;
}
