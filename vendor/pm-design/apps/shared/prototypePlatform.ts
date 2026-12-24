/** Page identity belongs to the host binding. Markup is only a legacy hint. */
export type PrototypePlatform='web'|'mobile';
export function validPrototypePlatform(value:unknown):PrototypePlatform|null {
 return value==='web'||value==='mobile'?value:null;
}
export function resolvePrototypePlatform(attrs:Record<string,string|undefined>,bound?:unknown):PrototypePlatform|null {
 return validPrototypePlatform(bound)||validPrototypePlatform(attrs['data-pm-platform'])||validPrototypePlatform(attrs['data-platform']);
}
