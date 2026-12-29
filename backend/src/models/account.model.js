import mongoose from "mongoose";
import { Ledger } from "./ledger.model.js";

const accountSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, "Account must have a user"],
        index: true,
    },
    accountNumber: {
        type: String,
        required: [true, "Account number is required"],
        unique: true,
        immutable: true,
        uppercase: true,
        trim: true,
        match: [
            /^VLT[129]01\d{10}$/,
            "Invalid Vaultora account number"
        ]
    },
    accountType: {
        type: String,
        enum: {
            values: ["SAVINGS", "CURRENT", "SYSTEM"],
            message: "Invalid account type"
        },
        required: [true, "Account type is required"],
        immutable: true
    },
    nickname: {
        type: String,
        required: [true, "Account nickname is required"],
        trim: true,
        minlength: 3,
        maxlength: 40
    },
    purpose: {
        type: String,
        enum: {
            values: [
                "PERSONAL_SAVINGS",
                "EMERGENCY_FUND",
                "SALARY",
                "DAILY_EXPENSES",
                "EDUCATION",
                "MEDICAL_EXPENSES",
                "BUSINESS",
                "INVESTMENT",
                "OTHER",
                "SYSTEM_FUNDING"
            ],
            message: "Invalid account purpose"
        },
        required: [true, "Account purpose is required"]
    },
    status: {
        type: String,
        enum: ["ACTIVE", "FROZEN", "CLOSED"],
        default: "ACTIVE",
        required: true,
    },
    currency: {
        type: String,
        required: [true, "Currency is required"],
        default: "INR",
        immutable: true
    },
    isPrimary: {
        type: Boolean,
        default: false
    },
    termsAcceptedAt: {
        type: Date,
        required: true
    },
    ledgerVersion: {
        type: Number,
        default: 0,
    },
    closedAt: {
        type: Date,
        default: null
    }
}, { timestamps: true });




accountSchema.index(
    {
        user: 1,
        accountType: 1
    },
    {
        unique: true,

        partialFilterExpression: {
            status: {
                $in: ["ACTIVE", "FROZEN"]
            }
        }
    }
)


accountSchema.index(
    {
        user: 1,
        isPrimary: 1
    },
    {
        unique: true,

        partialFilterExpression: {
            isPrimary: true
        }
    }
);

accountSchema.index({
    user: 1,
    status: 1
});



accountSchema.methods.getFinancialSummary = async function (session) {

    const summary = await Ledger.aggregate([
        { $match: { account: this._id } },
        {
            $group: {
                _id: null,
                totalDebit: {
                    $sum: {
                        $cond: [
                            { $eq: ["$type", "DEBIT"] },
                            "$amount",
                            0
                        ]
                    }
                },
                totalCredit: {
                    $sum: {
                        $cond: [
                            { $eq: ["$type", "CREDIT"] },
                            "$amount",
                            0
                        ]
                    }
                },
                transactionCount: { $sum: 1 },
                lastTransactionAt: { $max: "$createdAt" }
            }
        },
        {
            $project: {
                _id: 0,
                totalCredit: 1,
                totalDebit: 1,
                transactionCount: 1,
                lastTransactionAt: 1,
                balance: { $subtract: ["$totalCredit", "$totalDebit"] }
            }
        }
    ]).session(session ?? null);

    if (summary.length === 0) {
        return {
            balance: 0,
            totalCredit: 0,
            totalDebit: 0,
            transactionCount: 0,
            lastTransactionAt: null
        };
    }

    return summary[0];
}


accountSchema.methods.getBalance = async function (session) {

    const summary = await this.getFinancialSummary(session);

    return summary.balance;

};



const Account = mongoose.model("Account", accountSchema);

export { Account };