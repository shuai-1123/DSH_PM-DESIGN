/** Empty team documents start at revision 0; only absent revisions use the legacy default. */
export function documentBaseRevision(document: {revision?: number | null} | null | undefined): number {
  return Number(document?.revision ?? 1);
}
