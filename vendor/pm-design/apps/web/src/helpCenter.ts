export const HELP_CENTER_URL=import.meta.env.VITE_PM_HELP_CENTER_URL||'https://help.pmhub.fun';
export function helpDocumentUrl(slug=''){return `${HELP_CENTER_URL.replace(/\/$/,'')}/help${slug?'/'+encodeURIComponent(slug):''}`;}
