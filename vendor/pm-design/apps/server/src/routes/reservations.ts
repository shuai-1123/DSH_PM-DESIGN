import { Router } from 'express';
import { authMiddleware, requireAccountAdmin } from '../auth.js';
import { getDb } from '../db.js';
import { createReservation, listReservations, ReservationError } from '../reservations.js';

export const reservationsRouter = Router();
// Limit public writes before password hashing. The map is bounded and expired entries are removed.
const attempts = new Map<string, {count:number; reset:number}>();
reservationsRouter.post('/', (req,res,next) => {
  const now = Date.now();
  for (const [key,value] of attempts) if (value.reset <= now) attempts.delete(key);
  const peer = req.socket.remoteAddress || '';
  const localProxy = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer);
  const key = localProxy ? String(req.get('X-Real-IP') || peer) : peer;
  const entry = attempts.get(key) || {count:0,reset:now+60000};
  if (entry.count >= 20 || (!attempts.has(key) && attempts.size >= 10000)) return res.status(429).json({error:'提交过于频繁，请稍后再试'});
  entry.count++; attempts.set(key,entry);
  try { res.status(201).json(createReservation(getDb(),req.body)); }
  catch(error) {
    if (error instanceof ReservationError) return res.status(error.status).json({error:error.message});
    next(error);
  }
});
export const adminReservationsRouter = Router();
adminReservationsRouter.use(authMiddleware, requireAccountAdmin);
adminReservationsRouter.get('/', (req,res) => {
  res.set('Cache-Control','no-store');
  res.json(listReservations(getDb(), String(req.query.search || ''), Number(req.query.page) || 1));
});
