// Only the reply of a final, action-free plan can be shown before parsing ends.
export function partialFinalReply(source:string):string{
 const prefix=source.match(/^\s*\{\s*"actions"\s*:\s*\[\s*\]\s*,\s*"reply"\s*:\s*"/);
 if(!prefix)return '';
 let result='',i=prefix[0].length;
 while(i<source.length){const c=source[i++];if(c==='"')break;if(c!=='\\'){result+=c;continue;}
  if(i>=source.length)break;const escape=source[i++];
  if(escape==='u'){if(i+4>source.length)break;const code=source.slice(i,i+4);if(!/^[0-9a-f]{4}$/i.test(code))break;result+=String.fromCharCode(parseInt(code,16));i+=4;}
  else {const chars:Record<string,string>={'"':'"','\\':'\\','/':'/','n':'\n','r':'\r','t':'\t','b':'\b','f':'\f'};if(!(escape in chars))break;result+=chars[escape];}
 }
 // Never emit half of a surrogate pair when a chunk splits an emoji.
 return result.replace(/[\uD800-\uDBFF]$/,'');
}
