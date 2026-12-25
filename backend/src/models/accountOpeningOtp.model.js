import mongoose from "mongoose";

const accountOpeningOtpSchema = new mongoose.Schema({

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },

    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true
    },

    accountType: {
        type: String,
        enum: ["SAVINGS", "CURRENT"],
        required: true
    },

    nickname: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 40
    },

    purpose: {
        type: String,
        required: true
    },

    termsAcceptedAt: {
        type: Date,
        required: true
    },

    digest: {
        type: Buffer,
        required: true,
        select: false
    },

    attempts: {
        type: Number,
        default: 0
    },

    resendAt: {
        type: Date,
        required: true
    },

    expiresAt: {
        type: Date,
        required: true,
        expires: 0
    }

}, { timestamps: true });


export const AccountOpeningOtp = mongoose.model(
    "AccountOpeningOtp",
    accountOpeningOtpSchema
);