import mongoose from "mongoose";

const otpSchema = new mongoose.Schema({

    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true
    },

    purpose: {
        type: String,
        enum: [
            "REGISTRATION",
            "PASSWORD_RESET",
            "EMAIL_CHANGE"
        ],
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


otpSchema.index(
    { email: 1, purpose: 1 },
    { unique: true }
);


export const OTP = mongoose.model("OTP", otpSchema);