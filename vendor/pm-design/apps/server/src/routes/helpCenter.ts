import {createHelpCenterRouters} from '../helpCenterRoutes.js';
import {getDb} from '../db.js';
import {authMiddleware,requireAccountAdmin} from '../auth.js';
import {backupDatabase} from '../dbBackup.js';
export const {helpCenterRouter,adminHelpCenterRouter}=createHelpCenterRouters({getDatabase:getDb,adminMiddleware:[authMiddleware,requireAccountAdmin],backup:backupDatabase});
