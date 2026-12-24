import {isTeamNetworkFailure} from './teamReadRetry.js';
import {isTeamDataServer,authenticateDeploymentToken} from "./teamDataServer.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { nanoid } from "nanoid";
import type { Request, Response, NextFunction } from "express";
import { JWT_SECRET } from "./config.js";
import { getDb, nowIso } from "./db.js";
import type { Role } from "./db.js";
import { ensurePersonalTeamId } from "./teams.js";
import {
  cloudBaseFromHeader,
  CLOUD_DATA_HEADER,
  resolveCloudProjectRole,
  resolveCloudUser,
} from "./cloudDataBridge.js";

export type AccountRole = "user" | "admin";
/** personal=个人版（数据本地、无团队协作）；team=团队版 */
export type AccountEdition = "personal" | "team";

export type AuthUser = {
  id: string;
  username: string;
  displayName: string;
  accountRole: AccountRole;
  edition: AccountEdition;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      /** 本机 AI 代理云端数据时的云端根地址 */
      cloudDataBase?: string;
      cloudToken?: string;
    }
  }
}

export function hashPassword(password: string) {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compareSync(password, hash);
}

export function signToken(user: AuthUser) {
  return jwt.sign(user, JWT_SECRET, { expiresIn: "7d" });
}

export function getUserAccountRole(userId: string): AccountRole {
  const row = getDb()
    .prepare(`SELECT account_role as accountRole FROM users WHERE id = ?`)
    .get(userId) as { accountRole?: string } | undefined;
  return row?.accountRole === "admin" ? "admin" : "user";
}

export function normalizeAccountEdition(raw: unknown): AccountEdition {
  return String(raw || "").trim() === "team" ? "team" : "personal";
}

export function getUserEdition(userId: string): AccountEdition {
  const row = getDb()
    .prepare(`SELECT edition FROM users WHERE id = ?`)
    .get(userId) as { edition?: string } | undefined;
  return normalizeAccountEdition(row?.edition);
}

export function toAuthUser(row: {
  id: string;
  username: string;
  displayName: string;
}): AuthUser {
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    accountRole: getUserAccountRole(row.id),
    edition: getUserEdition(row.id),
  };
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const queryToken = typeof req.query.token === "string" ? req.query.token : "";
  const token = header?.startsWith("Bearer ") ? header.slice(7) : queryToken;
  if (!token) {
    return res.status(401).json({ error: "请先登录" });
  }

  if(isTeamDataServer()){
    void authenticateDeploymentToken(token).then(user=>{req.user=user;next();}).catch(()=>res.status(401).json({error:'团队会话已过期、成员资格被移除或账号服务不可用'}));
    return;
  }
  const cloudBase = cloudBaseFromHeader(req.headers[CLOUD_DATA_HEADER],token);

  try {
    const payload = jwt.verify(token, JWT_SECRET) as AuthUser;
    // 每次请求从库刷新角色/版本，避免改权限后等 JWT 过期
    req.user = {
      id: payload.id,
      username: payload.username,
      displayName: payload.displayName,
      accountRole: getUserAccountRole(payload.id),
      edition: getUserEdition(payload.id),
    };
    if (cloudBase) {
      req.cloudDataBase = cloudBase;
      req.cloudToken = token;
    }
    next();
    return;
  } catch {
    /* 本机 JWT 无效时，尝试用云端鉴权（混合模式） */
  }

  if (!cloudBase) {
    return res.status(401).json({ error: "登录已过期，请重新登录" });
  }

  void resolveCloudUser(cloudBase, token)
    .then((user) => {
      req.user = {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        accountRole: user.accountRole === "admin" ? "admin" : "user",
        edition: user.edition === "team" ? "team" : "personal",
      };
      req.cloudDataBase = cloudBase;
      req.cloudToken = token;
      next();
    })
    .catch((err) => {
      res.status(isTeamNetworkFailure(err)?503:401).json({
        error: err instanceof Error ? err.message : "登录已过期，请重新登录",
      });
    });
}

export function requireAccountAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (!req.user) {
    return res.status(401).json({ error: "请先登录" });
  }
  const role = getUserAccountRole(req.user.id);
  req.user.accountRole = role;
  if (role !== "admin") {
    return res.status(403).json({ error: "需要管理员账号" });
  }
  next();
}

export function registerUser(
  username: string,
  password: string,
  displayName: string,
  edition: AccountEdition = "team",
) {
  const db = getDb();
  const id = nanoid();
  const createdAt = nowIso();
  const ed = normalizeAccountEdition(edition);
  db.prepare(
    `INSERT INTO users (id, username, password_hash, display_name, created_at, account_role, edition)
     VALUES (?, ?, ?, ?, ?, 'user', ?)`,
  ).run(
    id,
    username,
    hashPassword(password),
    displayName || username,
    createdAt,
    ed,
  );
  ensurePersonalTeamId(id);
  return toAuthUser({
    id,
    username,
    displayName: displayName || username,
  });
}

/**
 * 云端登录后在本机落一份账号镜像：个人版数据走本地库，JWT 改签本机密钥。
 * 已存在同手机号则更新展示名/版本，保留本地 user id（需求数据不丢）。
 */
export function upsertUserFromCloudProfile(input: {
  id: string;
  username: string;
  displayName: string;
  accountRole?: AccountRole;
  edition?: AccountEdition;
}): AuthUser {
  const db = getDb();
  const phone = String(input.username || "").trim();
  if (!phone) throw new Error("云端账号缺少手机号");
  const edition = normalizeAccountEdition(input.edition ?? "personal");
  const accountRole: AccountRole =
    input.accountRole === "admin" ? "admin" : "user";
  const displayName = String(input.displayName || phone).trim() || phone;
  const existing = findUserByUsername(phone);
  if (existing) {
    db.prepare(
      `UPDATE users SET display_name = ?, account_role = ?, edition = ? WHERE id = ?`,
    ).run(displayName, accountRole, edition, existing.id);
    ensurePersonalTeamId(existing.id);
    return toAuthUser({
      id: existing.id,
      username: existing.username,
      displayName,
    });
  }
  const id = String(input.id || "").trim() || nanoid();
  const createdAt = nowIso();
  // 个人版日常走云端登录；本地放不可用密码占位，避免空哈希
  const placeholder = hashPassword(`cloud-only:${id}:${nanoid()}`);
  db.prepare(
    `INSERT INTO users (id, username, password_hash, display_name, created_at, account_role, edition)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, phone, placeholder, displayName, createdAt, accountRole, edition);
  ensurePersonalTeamId(id);
  return toAuthUser({ id, username: phone, displayName });
}

export function findUserByUsername(username: string) {
  return getDb()
    .prepare(
      `SELECT id, username, password_hash as passwordHash, display_name as displayName,
              account_role as accountRole, edition
       FROM users WHERE username = ?`,
    )
    .get(username) as
    | {
        id: string;
        username: string;
        passwordHash: string;
        displayName: string;
        accountRole?: string;
        edition?: string;
      }
    | undefined;
}

export function getMemberRole(projectId: string, userId: string): Role | null {
  const row = getDb()
    .prepare(
      `SELECT role FROM project_members WHERE project_id = ? AND user_id = ?`,
    )
    .get(projectId, userId) as { role: Role } | undefined;
  if(row?.role)return row.role;
  const shared=getDb().prepare(`SELECT m.role FROM projects p JOIN teams t ON t.id=p.team_id AND t.kind='org' JOIN team_members m ON m.team_id=t.id WHERE p.id=? AND m.user_id=?`).get(projectId,userId) as {role:string}|undefined;
  return shared ? 'editor' : null;
}

export function requireProjectRole(...allowed: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const projectId = req.params.projectId || req.params.id;
    if (!req.user || !projectId) {
      return res.status(401).json({ error: "未授权" });
    }

    const finish = (role: Role | null) => {
      if (!role || !allowed.includes(role)) {
        return res.status(403).json({ error: "没有权限执行此操作" });
      }
      (req as Request & { projectRole?: Role }).projectRole = role;
      next();
    };

    // 混合模式：成员关系在云端库，本机 SQLite 没有该项目
    if (req.cloudDataBase && req.cloudToken) {
      void resolveCloudProjectRole(req.cloudDataBase, req.cloudToken, projectId)
        .then(finish)
        .catch((err) => {
          res.status(isTeamNetworkFailure(err)?503:403).json({ error: isTeamNetworkFailure(err)?"团队服务器连接暂时不可用，请稍后重试":"没有权限执行此操作" });
        });
      return;
    }

    finish(getMemberRole(projectId, userIdSafe(req)));
  };
}

function userIdSafe(req: Request) {
  return req.user!.id;
}

export function canEdit(role: Role | null) {
  return role === "owner" || role === "editor";
}
