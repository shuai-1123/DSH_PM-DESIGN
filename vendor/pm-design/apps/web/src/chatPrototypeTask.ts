/** Skill confirmation authorizes generation from context; scope inventory is determined internally. */
export function needsPrototypeScopePlan(_input:{kind:string|null;templateId?:string;mode:string;message:string;hasCurrentPage?:boolean;hasCurrentScope?:boolean}):boolean{
 return false;
}
