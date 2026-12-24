import type Database from 'better-sqlite3';
export function listAdminAccounts(db: Database.Database, search: string, requestedPage: number) {
  const page = Math.max(1,Math.min(1000000,Math.floor(requestedPage)||1));
  const q = `%${search.slice(0,80).replace(/[\\%_]/g,'\\$&')}%`;
  const where = "WHERE u.username LIKE ? ESCAPE '\\' OR u.display_name LIKE ? ESCAPE '\\'";
  const total = (db.prepare(`SELECT count(*) n FROM users u ${where}`).get(q,q) as {n:number}).n;
  const items = db.prepare(`SELECT u.id,u.username AS phone,u.display_name AS displayName,u.account_role AS accountRole,u.edition,u.created_at AS createdAt,
    CASE WHEN r.id IS NOT NULL THEN '官网预约' ELSE '账号注册' END AS source
    FROM users u LEFT JOIN reservations r ON r.user_id=u.id ${where}
    ORDER BY u.created_at DESC,u.id DESC LIMIT 30 OFFSET ?`).all(q,q,(page-1)*30);
  return {items,total,page,pageSize:30,syncedAt:new Date().toISOString()};
}
