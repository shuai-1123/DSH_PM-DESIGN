/** A zero-width divider lets the preview reclaim the entire directory width. */
export function ScopeDirectoryHandle({collapsed,onToggle,controls}:{collapsed:boolean;onToggle:()=>void;controls:string}){
 const label=collapsed?'展开影响范围':'收起影响范围';
 return <div className={'scope-directory-divider'+(collapsed?' is-collapsed':'')}><button type="button" className="scope-directory-handle" aria-label={label} title={label} aria-expanded={!collapsed} aria-controls={controls} onClick={onToggle}><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={collapsed?'m12 5-5 5 5 5':'m8 5 5 5-5 5'}/></svg></button></div>;
}
