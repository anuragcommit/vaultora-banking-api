import { rateLimit } from "express-rate-limit";

export const recipientLimiter = rateLimit({
    windowMs: 60000,
    limit: 15,
    keyGenerator: req => String(req.user.userId),
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many recipient lookups. Please try again later" }
});
