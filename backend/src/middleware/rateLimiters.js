import { rateLimit } from "express-rate-limit";

const byUser = req => String(req.user.userId || req.user._id);

const createLimiter = (limit, minutes, keyGenerator) => rateLimit({
    windowMs: minutes * 60000,
    limit,
    ...(keyGenerator && { keyGenerator }),
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests, try again later." }
});

// The default IP key groups IPv6 addresses by subnet.
const authenticationLimiters = (ipLimit, emailLimit) => [
    createLimiter(ipLimit, 15),
    createLimiter(emailLimit, 15, req => {
        const email = req.body?.email;
        return typeof email === "string" ? email.trim().toLowerCase().slice(0, 254) : "invalid";
    })
];

export const loginLimiters = authenticationLimiters(30, 10);
export const registrationOtpLimiters = authenticationLimiters(10, 5);
export const registrationLimiters = authenticationLimiters(20, 8);
export const forgotPasswordLimiters = authenticationLimiters(10, 5);
export const resetPasswordLimiters = authenticationLimiters(20, 8);
export const passwordLimiter = createLimiter(8, 15, byUser);
export const accountOtpLimiter = createLimiter(5, 15, byUser);
export const accountCreationLimiter = createLimiter(10, 15, byUser);
export const transferLimiter = createLimiter(40, 1, byUser);
export const availabilityLimiter = createLimiter(20, 1, byUser);
export const closureLimiter = createLimiter(10, 15, byUser);
export const primaryLimiter = createLimiter(15, 1, byUser);
export const recipientLimiter = createLimiter(15, 1, byUser);
