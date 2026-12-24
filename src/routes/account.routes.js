import Router from 'express';
import jwtVerify from '../middleware/auth.middleware.js';
import { createAccount } from '../controllers/account.controller.js';


const router = Router();

router.route('/create-account').post(jwtVerify, createAccount);


export default router;