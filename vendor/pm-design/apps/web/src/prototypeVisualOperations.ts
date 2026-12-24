import type {PrototypeVisualOperation} from './components/ScaledPrototypeFrame';
/** Keep keystroke edits in one save operation without merging across structure changes. */
export function appendPrototypeVisualOperation(operations:PrototypeVisualOperation[],operation:PrototypeVisualOperation):PrototypeVisualOperation[]{
 const previous=operations.at(-1);
 if(previous?.nodeId===operation.nodeId){
  if(previous.op==='set_text'&&operation.op==='set_text'&&previous.textTarget&&operation.textTarget&&JSON.stringify(previous.textTarget.path)===JSON.stringify(operation.textTarget.path)&&operation.textTarget.originalText===previous.text)return [...operations.slice(0,-1),{...operation,textTarget:previous.textTarget}];
  if(previous.op==='set_dynamic_text'&&operation.op==='set_dynamic_text'&&previous.target.tag===operation.target.tag&&JSON.stringify(previous.target.path)===JSON.stringify(operation.target.path)&&JSON.stringify(previous.target.textPath)===JSON.stringify(operation.target.textPath)&&(operation.target.originalText===previous.target.originalText||operation.target.originalText===previous.text))return [...operations.slice(0,-1),{...operation,target:previous.target}];

  if(previous.op==='set_attributes'&&operation.op==='set_attributes')return [...operations.slice(0,-1),{...operation,attributes:{...previous.attributes,...operation.attributes}}];
  if(previous.op==='set_style'&&operation.op==='set_style')return [...operations.slice(0,-1),{...operation,style:{...previous.style,...operation.style}}];
 }
 return [...operations,operation];
}
