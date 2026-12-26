import Router from 'express';
import jwtVerify from '../middleware/auth.middleware.js';
import { getUserAccounts, getAccountBalance, createAccount, getAccountEligibility, sendAccountOpeningOTP } from '../controllers/account.controller.js';


const router = Router();


router.route("/").get(jwtVerify, getUserAccounts);
router.route("/eligibility").post(jwtVerify, getAccountEligibility);
router.route("/send-otp").post(jwtVerify, sendAccountOpeningOTP);
router.route('/create-account').post(jwtVerify, createAccount);
router.route("/:accountId/balance").get(jwtVerify, getAccountBalance);


export default router;