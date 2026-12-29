import Router from 'express';
import jwtVerify, { verifySystemUser } from '../middleware/auth.middleware.js';
import { createTransaction, createInitialFundsTransaction, getTransactionHistory } from '../controllers/transaction.controller.js';
import { requireCompleteProfile } from '../middleware/requireCompleteProfile.middleware.js';

const router = Router();


router.route("/" )
.get(jwtVerify, getTransactionHistory)
.post(jwtVerify, requireCompleteProfile ,createTransaction);
router.route("/system/initial-funds").post(jwtVerify, verifySystemUser, createInitialFundsTransaction)



export default router;