import { Notification } from "../models/notification.model.js";
import { NotificationPreference, defaultPreferences } from "../models/notificationPreference.model.js";

const messages = {
    TRANSACTION_CREDIT: ["Money received", "Your account was credited."],
    TRANSACTION_DEBIT: ["Money sent", "Your account was debited."],
    ACCOUNT_CREATED: ["Account opened", "Your new account is ready."],
    PRIMARY_ACCOUNT_CHANGED: ["Primary account changed", "Your primary account was updated."],
    ACCOUNT_CLOSURE_REQUESTED: ["Closure requested", "Your account closure request is pending."],
    ACCOUNT_CLOSURE_CANCELLED: ["Closure cancelled", "Your account closure request was cancelled."],
    ONBOARDING_COMPLETED: ["Profile completed", "Your customer profile is complete."],
    PASSWORD_CHANGED: ["Password changed", "Your password was changed. Contact support if this was unexpected."],
    PASSWORD_RESET: ["Password reset", "Your password was reset. Contact support if this was unexpected."],
    LOGIN_ALERT: ["Successful login", "Someone signed in to your account. Contact support if this was unexpected."]
};

const deliveryFailed = () => console.error("Notification delivery failed");

const deliverNotification = async (user, type, options) => {
    const { account, transaction, sendEmail, eventId } = options;
    const security = ["PASSWORD_CHANGED", "PASSWORD_RESET", "LOGIN_ALERT"].includes(type);
    const [title, message] = messages[type];

    let preferences = defaultPreferences;

    if (!security || sendEmail) {
        const saved = await NotificationPreference.findOne({ user }).lean();
        preferences = { ...defaultPreferences, ...saved };
    }

    const inApp = transaction ? preferences.inAppTransactions : preferences.inAppAccountActivity;
    const email = type === "LOGIN_ALERT"
        ? preferences.loginEmail
        : transaction ? preferences.transactionEmail : preferences.accountActivityEmail;

    if (sendEmail && email) {
        Promise.resolve().then(sendEmail).catch(deliveryFailed);
    }

    if (security || inApp) {
        const key = transaction || eventId;

        await Notification.create({
            user,
            type,
            title,
            message,
            account,
            transaction,
            deduplicationKey: key ? type + ":" + key : undefined
        });
    }
};

export const notifyUser = (user, type, options = {}) => {
    setImmediate(() => {
        deliverNotification(user, type, options).catch(deliveryFailed);
    });
};
