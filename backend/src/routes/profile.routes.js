import { getMyProfile, completeOnboarding, saveOnboardingDraft, checkVaultoraIdAvailability, updateCustomerProfile } from "../controllers/profile.controller.js";
import { Router } from "express";
import jwtVerify from "../middleware/auth.middleware.js";
import { requireCompleteProfile } from "../middleware/requireCompleteProfile.middleware.js";
import {rateLimit} from "express-rate-limit";


const router = Router();


const availabilityLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});

router.use(jwtVerify);
router.route('/me').get(getMyProfile).patch(requireCompleteProfile, updateCustomerProfile);
router.route("/onboarding").patch(saveOnboardingDraft);
router.route("/check-vaultora-id").get(availabilityLimiter, checkVaultoraIdAvailability);
router.route("/complete").post(completeOnboarding);


export default router;