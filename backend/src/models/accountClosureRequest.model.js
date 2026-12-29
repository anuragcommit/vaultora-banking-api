import mongoose from "mongoose";

const accountClosureRequestSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: true
    },
    reason: {
        type: String,
        trim: true,
        maxlength: 500
    },
    status: {
        type: String,
        enum: ["PENDING", "APPROVED", "REJECTED"],
        default: "PENDING",
        required: true
    }
}, { timestamps: true });

accountClosureRequestSchema.index(
    { account: 1 },
    { unique: true, partialFilterExpression: { status: "PENDING" } }
);

export const AccountClosureRequest = mongoose.model("AccountClosureRequest", accountClosureRequestSchema);
