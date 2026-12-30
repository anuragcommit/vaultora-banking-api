import mongoose from "mongoose";


const customerProfileSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true,
        immutable: true,
    },
    customerId: {
        type: String,
        uppercase: true,
        trim: true,
        immutable: true,
        match: [/^VLT-\d{4}-\d{4}$/, "Invalid customer id"]
    },
    requestedVaultoraId: {
        type: String,
        lowercase: true,
        trim: true,
        match: [/^[a-z0-9._-]{3,30}@vaultora$/, "Invalid vaultora id"],
    },
    vaultoraId: {
        type: String,
        lowercase: true,
        trim: true,
        match: [/^[a-z0-9._-]{3,30}@vaultora$/, "Invalid vaultora id"],
    },
    dateOfBirth: {
        type: Date
    },
    gender: {
        type: String,
        enum: {
            values: ['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'],
            message: "invalid gender",
        }
    },
    mobileNumber:{
        type: String,
        trim: true,
        match: [/^[6-9]\d{9}$/, "invalid mobile number"]
    },
    nationality: {
        type: String,
        trim: true,
        default: "Indian"
    },
    occupation: {
        type: String,
        trim: true,
    },
    employmentType: {
        type: String,
        enum: {
            values: ['SALARIED', 'SELF_EMPLOYED', 'STUDENT', 'BUSINESS', 'UNEMPLOYED', 'RETIRED', 'OTHER']
        }
    },
    incomeRange: {
        type: String,
        enum: {
            values: ['BELOW_2.5L', '2.5L_TO_5L', '5L_TO_10L', '10L_TO_25L', 'ABOVE_25L']
        }
    },
    profileStatus: {
        type: String,
        enum: ['INCOMPLETE', 'IN_PROGRESS', 'COMPLETED'],
        default: "INCOMPLETE",
    },
    onboardingStep: {
        type: Number,
        default: 0,
        min: 0,
        max: 2,
    },
    completedAt: {
        type: Date,
        default: null,
    },
}, { timestamps: true });


customerProfileSchema.index(
    { customerId: 1 },
    { unique: true, partialFilterExpression: { customerId: { $type: "string" }}}
);

customerProfileSchema.index(
    { vaultoraId: 1 },
    { unique: true, partialFilterExpression: { vaultoraId: { $type: "string" }}}
);

export const CustomerProfile = mongoose.model("CustomerProfile", customerProfileSchema)