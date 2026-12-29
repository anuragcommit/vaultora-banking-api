import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
    fromAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: [true, "Transaction must be associated with a from account"],
        index: true,
    },
    toAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        required: [true, "Transaction must be associated with a to account"],
        index: true,
    },
    status: {
        type: String,
        enum: {
            values: ["PENDING", "COMPLETED", "FAILED", "REVERSED"],
            message: "Status can be either PENDING, COMPLETED, FAILED OR REVERSED",
        },
        default: "PENDING",
    },
    amount: {
        type: Number,
        required: [true, "Amount is required"],
        min: [1, "Transaction amount should be more than zero"],
        validate: {
            validator: Number.isSafeInteger,
            message: "Amount must be a safe integer"
        },
    },
    toVaultoraId: String,
    destinationReferenceHash: String,
    idempotencyKey: {
        type: String,
        required: [true, "Idempotency Key is required for creating a transaction"],
        index: true,
        unique: true,
        trim: true,
        maxlength: 128
    },
}, { timestamps: true });


transactionSchema.index({
    fromAccount: 1,
    createdAt: -1
});

transactionSchema.index({
    toAccount: 1,
    createdAt: -1
});


export const Transaction = mongoose.model("Transaction", transactionSchema);