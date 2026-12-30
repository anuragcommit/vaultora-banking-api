import { getMyProfile, completeOnboarding, saveOnboardingDraft, checkVaultoraIdAvailability, updateCustomerProfile } from "../controllers/profile.controller.js";
import { Router } from "express";
import jwtVerify from "../middleware/auth.middleware.js";
import { requireCompleteProfile } from "../middleware/requireCompleteProfile.middleware.js";
import { availabilityLimiter } from "../middleware/rateLimiters.js";


const router = Router();


router.use(jwtVerify);
router.route('/me').get(getMyProfile).patch(requireCompleteProfile, updateCustomerProfile);
router.route("/onboarding").patch(saveOnboardingDraft);
router.route("/check-vaultora-id").get(availabilityLimiter, checkVaultoraIdAvailability);
router.route("/complete").post(completeOnboarding);


export default router;