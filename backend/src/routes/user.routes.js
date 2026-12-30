import {
    loginLimiters, registrationOtpLimiters, registrationLimiters,
    forgotPasswordLimiters, resetPasswordLimiters, passwordLimiter
} from "../middleware/rateLimiters.js";
import Router from 'express';
import { sendOtp, getCurrentUser, loginUser, registerUser, logoutUser, updateProfile, updatePassword, forgotPassword, resetPassword } from '../controllers/users.controller.js';
import jwtVerify from '../middleware/auth.middleware.js'


const router = Router();


router.post('/send-otp', registrationOtpLimiters, sendOtp);
router.route('/register').post(registrationLimiters, registerUser);
router.route('/login').post(loginLimiters, loginUser);
router.route('/forgot-password').post(forgotPasswordLimiters, forgotPassword);
router.route('/reset-password').post(resetPasswordLimiters, resetPassword);

//protected routes

router.route('/current-user').post(jwtVerify, getCurrentUser);
router.route('/logout').post(jwtVerify, logoutUser);
router.route('/update-profile').post(jwtVerify, updateProfile);
router.route('/update-password').post(jwtVerify, passwordLimiter, updatePassword);



export default router;