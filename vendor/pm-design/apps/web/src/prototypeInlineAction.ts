/** Only intercept a whole simple navigation statement; preserve compound business handlers. */
export function matchStandalonePrototypeAction(source:string):string[]|null {
  const match = source.match(/^\s*(?:return\s+)?(?:window\.)?(pmOpenBoundSurface|openModal|closeModal|switchScreen|showScreen)\s*\(\s*(['"])([^'"]+)\2\s*\)\s*;?\s*$/);
  return match ? [match[0], match[1], match[3]] : null;
}
