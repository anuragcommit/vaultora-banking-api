import {Router} from 'express';
import jwtVerify from '../middleware/auth.middleware.js';
import { getUserAccounts, getAccountBalance, createAccount, getAccountEligibility, sendAccountOpeningOTP, getAccountDetails, updateAccountNickname, setPrimaryAccount, requestAccountClosure } from '../controllers/account.controller.js';
import { requireCompleteProfile } from '../middleware/requireCompleteProfile.middleware.js';

const router = Router();


router.route("/").get(jwtVerify, getUserAccounts);
router.route("/eligibility").post(jwtVerify, requireCompleteProfile ,getAccountEligibility);
router.route("/send-otp").post(jwtVerify, requireCompleteProfile ,sendAccountOpeningOTP);
router.route('/create-account').post(jwtVerify, requireCompleteProfile ,createAccount);
router.route("/:accountId/balance").get(jwtVerify, getAccountBalance);
router.route("/:accountId/nickname").patch(jwtVerify, requireCompleteProfile, updateAccountNickname);
router.route("/:accountId/primary").patch(jwtVerify, requireCompleteProfile, setPrimaryAccount);
router.route("/:accountId/closure-request").post(jwtVerify, requireCompleteProfile, requestAccountClosure);
router.route('/:accountId').get(jwtVerify, getAccountDetails);


export default router;