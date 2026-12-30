import { Router } from "express";
import jwtVerify from "../middleware/auth.middleware.js";
import { getNotificationPreferences, updateNotificationPreferences } from "../controllers/notificationPreference.controller.js";

const router = Router();

router.route("/")
    .get(jwtVerify, getNotificationPreferences)
    .patch(jwtVerify, updateNotificationPreferences);

export default router;
