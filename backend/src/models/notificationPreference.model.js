import mongoose from "mongoose";

export const defaultPreferences = {
    transactionEmail: true,
    accountActivityEmail: true,
    loginEmail: true,
    inAppTransactions: true,
    inAppAccountActivity: true
};

const notificationPreferenceSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },
    transactionEmail: { type: Boolean, default: true },
    accountActivityEmail: { type: Boolean, default: true },
    loginEmail: { type: Boolean, default: true },
    inAppTransactions: { type: Boolean, default: true },
    inAppAccountActivity: { type: Boolean, default: true }
}, { timestamps: true });

export const NotificationPreference = mongoose.model("NotificationPreference", notificationPreferenceSchema);
