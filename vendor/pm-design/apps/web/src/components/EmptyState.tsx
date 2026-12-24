import "./EmptyState.css";

export function EmptyState({title,description,compact=false}:{title:string;description:string;compact?:boolean}){
 return <div className={'workspace-empty-state'+(compact?' is-compact':'')} role="status">
  <svg className="workspace-empty-art" viewBox="0 0 280 190" fill="none" aria-hidden="true" focusable="false">
   <ellipse cx="140" cy="173" rx="94" ry="8" fill="#EDF2FA"/>
   <circle cx="140" cy="90" r="73" fill="#F3F6FC"/>
   <rect x="68" y="37" width="132" height="110" rx="12" fill="#E8EFFB" transform="rotate(-9 68 37)"/>
   <rect x="73" y="26" width="134" height="119" rx="12" fill="white" stroke="#CBD9EF" strokeWidth="1.5"/>
   <path d="M74 51h132" stroke="#E8EEF7"/>
   <circle cx="86" cy="39" r="3" fill="#8EAFE9"/><circle cx="97" cy="39" r="3" fill="#D6E1F2"/><circle cx="108" cy="39" r="3" fill="#D6E1F2"/>
   <rect x="89" y="65" width="74" height="7" rx="3.5" fill="#CFDDF3"/>
   <rect x="89" y="82" width="100" height="5" rx="2.5" fill="#ECF0F7"/>
   <rect x="89" y="96" width="83" height="5" rx="2.5" fill="#ECF0F7"/>
   <path d="M53 121a9 9 0 0 1 8-9h51l14 20h42l14-20h35a9 9 0 0 1 9 9v33a10 10 0 0 1-10 10H63a10 10 0 0 1-10-10v-33Z" fill="#F8FAFE" stroke="#BACDEB" strokeWidth="1.5" strokeLinejoin="round"/>
   <path d="M54 132h59l10 12h47l10-12h45" stroke="#D4E0F2" strokeWidth="1.5"/>
   <rect x="178" y="73" width="58" height="42" rx="12" fill="#E2ECFE" stroke="#B5CBF2"/>
   <path d="m195 113-8 10v-13" fill="#E2ECFE"/><path d="m195 113-8 10v-13" stroke="#B5CBF2" strokeWidth="1.5" strokeLinejoin="round"/>
   <circle cx="193" cy="94" r="2.5" fill="#769DE0"/><circle cx="207" cy="94" r="2.5" fill="#769DE0"/><circle cx="221" cy="94" r="2.5" fill="#769DE0"/>
   <circle cx="48" cy="78" r="4" fill="#DDE7F7"/><path d="M226 37v10m-5-5h10" stroke="#C2D4F0" strokeWidth="2" strokeLinecap="round"/>
  </svg>
  <h2>{title}</h2><p>{description}</p>
 </div>;
}
