import { Router } from 'express';
import { authMiddleware, requireAccountAdmin } from '../auth.js';
import { getDb } from '../db.js';
import { listAdminAccounts } from '../adminAccounts.js';
export const adminAccountsRouter = Router();
adminAccountsRouter.use(authMiddleware,requireAccountAdmin);
adminAccountsRouter.get('/',(req,res)=>{
  res.set('Cache-Control','no-store');
  res.json(listAdminAccounts(getDb(),String(req.query.search||''),Number(req.query.page)||1));
});
