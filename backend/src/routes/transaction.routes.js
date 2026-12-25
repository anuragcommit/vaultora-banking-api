import Router from 'express';
import jwtVerify, { verifySystemUser } from '../middleware/auth.middleware.js';
import { createTransaction, createInitialFundsTransaction } from '../controllers/transaction.controller.js';


const router = Router();


router.post("/", jwtVerify, createTransaction);
router.route("/system/initial-funds").post(jwtVerify, verifySystemUser, createInitialFundsTransaction)



export default router;