import mongoose from "mongoose";

const transactionRemarkSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    ledgerEntry: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Ledger",
        required: true
    },
    remarks: {
        type: String,
        trim: true,
        required: true,
        maxlength: 200
    }
}, { timestamps: true });

transactionRemarkSchema.index({ user: 1, ledgerEntry: 1 }, { unique: true });

export const TransactionRemark = mongoose.model("TransactionRemark", transactionRemarkSchema);
