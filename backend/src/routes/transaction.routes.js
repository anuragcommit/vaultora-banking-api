import { recipientLimiter, transferLimiter } from "../middleware/rateLimiters.js";
import Router from 'express';
import jwtVerify, { verifySystemUser } from '../middleware/auth.middleware.js';
import { createTransaction, createInitialFundsTransaction, getTransactionHistory, getTransactionDetails, resolveVaultoraId, updateTransactionRemarks } from '../controllers/transaction.controller.js';
import { requireCompleteProfile } from '../middleware/requireCompleteProfile.middleware.js';

const router = Router();


router.route("/" )
.get(jwtVerify, getTransactionHistory)
.post(jwtVerify, requireCompleteProfile, transferLimiter, createTransaction);
router.route("/system/initial-funds").post(jwtVerify, verifySystemUser, createInitialFundsTransaction)
router.route("/resolve-vaultora-id").post(jwtVerify, requireCompleteProfile, recipientLimiter, resolveVaultoraId);
router.route("/:ledgerEntryId/remarks").patch(jwtVerify, updateTransactionRemarks);
router.route("/:ledgerEntryId").get(jwtVerify, getTransactionDetails);



export default router;