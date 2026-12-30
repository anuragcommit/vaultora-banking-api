import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    type: {
        type: String,
        enum: [
            "TRANSACTION_CREDIT", "TRANSACTION_DEBIT", "ACCOUNT_CREATED",
            "PRIMARY_ACCOUNT_CHANGED", "ACCOUNT_CLOSURE_REQUESTED", "ACCOUNT_CLOSURE_CANCELLED",
            "ONBOARDING_COMPLETED", "PASSWORD_CHANGED", "PASSWORD_RESET", "LOGIN_ALERT"
        ],
        required: true
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction" },
    account: { type: mongoose.Schema.Types.ObjectId, ref: "Account" },
    deduplicationKey: { type: String, select: false }
}, { timestamps: true });

notificationSchema.index({ user: 1, createdAt: -1, _id: -1 });
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1, _id: -1 });
notificationSchema.index(
    { user: 1, deduplicationKey: 1 },
    { unique: true, partialFilterExpression: { deduplicationKey: { $type: "string" } } }
);

export const Notification = mongoose.model("Notification", notificationSchema);
