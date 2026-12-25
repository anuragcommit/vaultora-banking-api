import { rateLimit } from 'express-rate-limit';
import Router from 'express';
import { sendOtp, getCurrentUser, loginUser, registerUser, logoutUser, updateProfile, updatePassword, forgotPassword, resetPassword } from '../controllers/users.controller.js';
import jwtVerify from '../middleware/auth.middleware.js'


const router = Router();


router.post('/send-otp', rateLimit({ windowMs: 15 * 60000, limit: 10 }), sendOtp);
router.route('/register').post(registerUser);
router.route('/login').post(loginUser);
router.route('/forgot-password').post(forgotPassword);
router.route('/reset-password').post(resetPassword);

//protected routes

router.route('/current-user').post(jwtVerify, getCurrentUser);
router.route('/logout').post(jwtVerify, logoutUser);
router.route('/update-profile').post(jwtVerify, updateProfile);
router.route('/update-password').post(jwtVerify, updatePassword);



export default router;