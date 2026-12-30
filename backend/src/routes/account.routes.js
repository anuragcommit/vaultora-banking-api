import { accountOtpLimiter, accountCreationLimiter, closureLimiter, primaryLimiter } from "../middleware/rateLimiters.js";
import {Router} from 'express';
import jwtVerify from '../middleware/auth.middleware.js';
import { getUserAccounts, getAccountBalance, createAccount, getAccountEligibility, sendAccountOpeningOTP, getAccountDetails, updateAccountNickname, setPrimaryAccount, requestAccountClosure, getClosureRequestStatus, cancelClosureRequest } from '../controllers/account.controller.js';
import { requireCompleteProfile } from '../middleware/requireCompleteProfile.middleware.js';

const router = Router();


router.route("/").get(jwtVerify, getUserAccounts);
router.route("/eligibility").post(jwtVerify, requireCompleteProfile ,getAccountEligibility);
router.route("/send-otp").post(jwtVerify, requireCompleteProfile, accountOtpLimiter, sendAccountOpeningOTP);
router.route('/create-account').post(jwtVerify, requireCompleteProfile, accountCreationLimiter, createAccount);
router.route("/:accountId/balance").get(jwtVerify, getAccountBalance);
router.route("/:accountId/nickname").patch(jwtVerify, requireCompleteProfile, updateAccountNickname);
router.route("/:accountId/primary").patch(jwtVerify, requireCompleteProfile, primaryLimiter, setPrimaryAccount);
router.route("/:accountId/closure-request")
    .get(jwtVerify, getClosureRequestStatus)
    .post(jwtVerify, requireCompleteProfile, closureLimiter, requestAccountClosure);
router.route("/:accountId/closure-request/cancel").patch(jwtVerify, requireCompleteProfile, cancelClosureRequest);
router.route('/:accountId').get(jwtVerify, getAccountDetails);


export default router;