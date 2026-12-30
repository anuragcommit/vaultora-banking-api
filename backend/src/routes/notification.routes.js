import { Router } from "express";
import jwtVerify from "../middleware/auth.middleware.js";
import {
    getNotifications,
    getUnreadNotificationCount,
    markAllNotificationsAsRead,
    markNotificationAsRead
} from "../controllers/notification.controller.js";

const router = Router();

router.use(jwtVerify);
router.route("/").get(getNotifications);
router.route("/unread-count").get(getUnreadNotificationCount);
router.route("/read-all").patch(markAllNotificationsAsRead);
router.route("/:notificationId/read").patch(markNotificationAsRead);

export default router;
