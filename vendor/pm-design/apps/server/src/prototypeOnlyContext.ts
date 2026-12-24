/** Explicit discovery choice, never inferred from free-text mentions. */
export function isPrototypeOnlyCreation(message:string):boolean {
 return /^\s*\[form answers\s*[—–\-−]\s*discovery\]/i.test(message) &&
  /(?:pipeline\s*[:=]\s*proto_only|\[value:\s*proto_only\]|只需画原型\s*[\[（(]*value:\s*proto_only)/i.test(message);
}
