import type Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { nanoid } from 'nanoid';

export const RESERVATION_SCENARIOS = ['AI 测评博主 / 行业 KOL', '企业 / 创业团队', '产品 / 设计 / 研发等行业从业者', '产品体验官 / AI 工具爱好者', '其他'] as const;
export class ReservationError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function migrateReservations(db: Database.Database) {
  const columns = db.prepare('PRAGMA table_info(users)').all() as {name:string}[];
  if (!columns.some(c => c.name === 'login_invite_code_hash')) db.exec('ALTER TABLE users ADD COLUMN login_invite_code_hash TEXT');
  db.exec(`CREATE TABLE IF NOT EXISTS reservations (
    id TEXT PRIMARY KEY, phone TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL,
    scenario TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES users(id),
    account_created INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
  ); CREATE INDEX IF NOT EXISTS reservations_created_at ON reservations(created_at DESC);`);
}
export function createReservation(db: Database.Database, input: unknown) {
  const body = (input && typeof input === 'object' ? input : {}) as Record<string,unknown>;
  const name = typeof body.displayName === 'string' ? body.displayName.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const scenario = typeof body.scenario === 'string' ? body.scenario : '';
  if (!name || name.length > 50) throw new ReservationError(400, '请填写称呼（不超过 50 字）');
  if (!/^1[3-9]\d{9}$/.test(phone)) throw new ReservationError(400, '请输入正确的 11 位手机号');
  if (scenario && !(RESERVATION_SCENARIOS as readonly string[]).includes(scenario)) throw new ReservationError(400, '请选择您的身份 / 主要使用场景');
  return db.transaction(() => {
    if (db.prepare('SELECT id FROM reservations WHERE phone = ?').get(phone)) throw new ReservationError(409, '您已参与预约');
    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(phone) as {id:string}|undefined;
    const userId = existing?.id || nanoid();
    const createdAt = new Date().toISOString();
    const inviteCode = phone.slice(-6);
    if (!existing) {
      db.prepare(`INSERT INTO users (id, username, password_hash, display_name, created_at, account_role, edition, login_invite_code_hash)
        VALUES (?, ?, ?, ?, ?, 'user', 'personal', ?)`).run(userId, phone, bcrypt.hashSync(randomBytes(32).toString('hex'), 10), name, createdAt, bcrypt.hashSync(inviteCode, 10));
    }
    db.prepare('INSERT INTO reservations (id, phone, display_name, scenario, user_id, account_created, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(nanoid(), phone, name, scenario, userId, existing ? 0 : 1, createdAt);
    return { message: '预约成功', username: phone, inviteCode: existing ? null : inviteCode, accountCreated: !existing };
  }).immediate();
}
export function verifyReservationInvite(db: Database.Database, userId: string, code: string): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  const row = db.prepare('SELECT login_invite_code_hash AS hash FROM users WHERE id = ?').get(userId) as {hash:string|null}|undefined;
  return !!row?.hash && bcrypt.compareSync(code, row.hash);
}
export function listReservations(db: Database.Database, search: string, requestedPage: number) {
  const page = Math.max(1, Math.min(1000000, Math.floor(requestedPage) || 1));
  const q = `%${search.slice(0,80).replace(/[\\%_]/g, '\\$&')}%`;
  const where = "WHERE r.phone LIKE ? ESCAPE '\\' OR r.display_name LIKE ? ESCAPE '\\'";
  const total = (db.prepare(`SELECT count(*) AS n FROM reservations r ${where}`).get(q,q) as {n:number}).n;
  const items = db.prepare(`SELECT r.id, r.phone, r.display_name AS displayName, r.scenario, r.created_at AS createdAt,
    r.account_created AS accountCreated FROM reservations r ${where} ORDER BY r.created_at DESC, r.id DESC LIMIT 30 OFFSET ?`).all(q,q,(page-1)*30);
  return { items, total, page, pageSize: 30 };
}
