import mongoose from "mongoose";

const favouriteSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        immutable: true
    },
    nickname: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 40
    },
    destinationType: {
        type: String,
        enum: ["ACCOUNT", "VAULTORA_ID"],
        required: true,
        immutable: true
    },
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Account",
        immutable: true,
        required: function () {
            return this.destinationType === "ACCOUNT";
        },
        validate: function (value) {
            return !value || this.destinationType === "ACCOUNT";
        }
    },
    recipientProfile: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "CustomerProfile",
        immutable: true,
        required: function () {
            return this.destinationType === "VAULTORA_ID";
        },
        validate: function (value) {
            return !value || this.destinationType === "VAULTORA_ID";
        }
    }
}, { timestamps: true });

favouriteSchema.index(
    { user: 1, account: 1 },
    { unique: true, partialFilterExpression: { destinationType: "ACCOUNT" } }
);

favouriteSchema.index(
    { user: 1, recipientProfile: 1 },
    { unique: true, partialFilterExpression: { destinationType: "VAULTORA_ID" } }
);

export const Favourite = mongoose.model("Favourite", favouriteSchema);
