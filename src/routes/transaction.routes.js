import Router from 'express';
import jwtVerify, { verifySystemUser } from '../middleware/auth.middleware.js';
import { createInitialFundsTransaction } from '../controllers/transaction.controller.js';


const router = Router();


router.route("/system/initial-funds").post(jwtVerify, verifySystemUser, createInitialFundsTransaction)



export default router;