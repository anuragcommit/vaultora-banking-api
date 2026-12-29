import {Router} from 'express';
import jwtVerify from '../middleware/auth.middleware.js';
import { getUserAccounts, getAccountBalance, createAccount, getAccountEligibility, sendAccountOpeningOTP, getAccountDetails } from '../controllers/account.controller.js';
import { requireCompleteProfile } from '../middleware/requireCompleteProfile.middleware.js';

const router = Router();


router.route("/").get(jwtVerify, getUserAccounts);
router.route("/eligibility").post(jwtVerify, requireCompleteProfile ,getAccountEligibility);
router.route("/send-otp").post(jwtVerify, requireCompleteProfile ,sendAccountOpeningOTP);
router.route('/create-account').post(jwtVerify, requireCompleteProfile ,createAccount);
router.route("/:accountId/balance").get(jwtVerify, getAccountBalance);
router.route('/:accountId').get(jwtVerify, getAccountDetails);


export default router;