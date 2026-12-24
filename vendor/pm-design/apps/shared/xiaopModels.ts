export type XiaopModelOption={id:string;name:string};
/** Routing aliases are accepted by the gateway but should not duplicate user choices. */
export function visibleXiaopModels(models:readonly XiaopModelOption[]):XiaopModelOption[]{
 const seen=new Set<string>();
 return models.filter(model=>{
  if(!model.id||seen.has(model.id)||/·\s*(别名|原厂)|·.*下线/.test(model.name))return false;
  seen.add(model.id);return true;
 });
}

const modelAliases:Record<string,string>={
 'minimax-m-3-0':'minimax-m3','glm-5-3':'glm-5.3','glm-5-2':'glm-5.2','minimax-m-2-7':'minimax-m2.7',
 'deepseek/deepseek-flash':'deepseek-v4.1-flash-1017',
 'deepseek/deepseek-v4-pro-0813':'deepseek-v4-pro-0813',
};
export function selectedXiaopModel(models:readonly XiaopModelOption[],previous:string,defaultModel=''):string{
 for(const candidate of [previous,defaultModel]){
  const canonical=modelAliases[candidate]||candidate;
  if(models.some(model=>model.id===canonical))return canonical;
 }
 return models[0]?.id||defaultModel;
}
