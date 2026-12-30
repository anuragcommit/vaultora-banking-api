import { notifyUser } from "../services/notification.service.js";
import { asyncHandler } from "../utils/asynchandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { CustomerProfile } from "../models/customerProfile.model.js";
import { generateCustomerId } from "../utils/generateCustomerId.js";
import { User } from "../models/users.model.js";
import { validateString } from "../utils/validateString.js";
import { validateDateOfBirth } from "../utils/validateDateOfBirth.js";
import { calculateOnboardingStep } from "../utils/calculateOnboardingStep.js"

const getProfileResponse = (profile) => {
    const { requestedVaultoraId, ...data } = profile;

    if (requestedVaultoraId && data.profileStatus !== "COMPLETED") {
        data.vaultoraId = requestedVaultoraId;
    }

    return data;
};


const getMyProfile = asyncHandler(async (req, res) => {
    const userId = req.user?.userId;
    if (!userId) {
        throw new ApiError(401, "You are not authenticated to view profile")
    }

    const profile = await CustomerProfile
        .findOne({ user: userId })
        .select("-__v -user")
        .lean();

    if (!profile) {
        return res.status(200)
            .json(new ApiResponse(
                200,
                {
                    profileStatus: "INCOMPLETE",
                    onboardingStep: 0,
                    completedAt: null
                },
                "Customer onboarding has not started"
            ));
    }

    return res.status(200)
        .json(new ApiResponse(
            200,
            getProfileResponse(profile),
            "User profile fetched successfully"
        ))
});


const saveOnboardingDraft = asyncHandler(async (req, res) => {
    const userId = req.user?.userId;
    if (!userId) {
        throw new ApiError(401, "Not authenticated. You are not allowed to perform this task");
    }

    const { dateOfBirth, gender, mobileNumber, nationality, occupation, employmentType, incomeRange, vaultoraId } = req.body || {};

    const draftData = {};

    if (gender !== undefined) {
        draftData.gender = validateString(gender, "Gender").toUpperCase();
    }

    if (occupation !== undefined) {
        draftData.occupation = validateString(occupation, "Occupation")
    }

    if (nationality !== undefined) {
        draftData.nationality = validateString(nationality, "Nationality")
    }

    if (employmentType !== undefined) {
        draftData.employmentType = validateString(employmentType, "EmploymentType").toUpperCase()
    }

    if (incomeRange !== undefined) {
        draftData.incomeRange = validateString(incomeRange, "IncomeRange").toUpperCase()
    }

    if (mobileNumber !== undefined) {
        draftData.mobileNumber = validateString(mobileNumber, "MobileNumber")
    }

    if (vaultoraId !== undefined) {
        if (typeof vaultoraId !== "string") {
            throw new ApiError(400, "Invalid Vaultora ID");
        }

        if (vaultoraId.trim()) {
            draftData.requestedVaultoraId = vaultoraId.trim().toLowerCase();
        }
    }

    if (dateOfBirth !== undefined) {
        draftData.dateOfBirth = validateDateOfBirth(dateOfBirth)
    }

    if (Object.keys(draftData).length === 0) {
        throw new ApiError(400, "No valid profile fields provided");
    }

    const MAX_RETRIES = 5;
    let savedProfile;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {

        try {
            const customerProfile = await CustomerProfile.findOne({
                user: userId
            }).lean();

            if (customerProfile?.profileStatus === "COMPLETED") {
                throw new ApiError(
                    409,
                    "Customer profile is already completed"
                );
            }

            const mergedProfile = {
                nationality: "Indian",
                ...(customerProfile || {}),
                ...draftData
            };

            const onboardingStep = calculateOnboardingStep(mergedProfile);

            savedProfile = await CustomerProfile.findOneAndUpdate(
                {
                    user: userId,
                    profileStatus: { $ne: "COMPLETED" },
                    __v: customerProfile?.__v ?? 0
                },
                {
                    $set: {
                        ...(customerProfile?.vaultoraId && { requestedVaultoraId: customerProfile.vaultoraId }),
                        ...draftData,
                        profileStatus: "IN_PROGRESS",
                        onboardingStep
                    },

                    $unset: { vaultoraId: 1 },

                    ...(!customerProfile && {
                        $setOnInsert: {
                            customerId: generateCustomerId()
                        }
                    }),

                    $inc: {
                        __v: 1
                    }
                },
                {
                    upsert: !customerProfile,
                    returnDocument: "after",
                    runValidators: true,
                    setDefaultsOnInsert: true
                }
            ).select("-__v -user");

            if (savedProfile) {
                break;
            }

        } catch (error) {

            if (error.code === 11000) {


                if (
                    error.keyPattern?.customerId ||
                    error.keyPattern?.user
                ) {
                    continue;
                }
            }

            throw error;
        }
    }

    if (!savedProfile) {
        throw new ApiError(
            503,
            "Unable to save profile. Please try again."
        );
    }

    return res
        .status(200)
        .json(new ApiResponse(
            200,
            getProfileResponse(savedProfile.toObject()),
            "Onboarding draft saved successfully"
        ));

});

const checkVaultoraIdAvailability = asyncHandler(async (req, res) => {

    const userId = req.user?.userId;

    if (!userId) {
        throw new ApiError(401, "Authentication required");
    }

    const { vaultoraId } = req.query;

    const sanitizedId = validateString(
        vaultoraId,
        "Vaultora ID"
    ).toLowerCase();

    if (!/^[a-z0-9._-]{3,30}@vaultora$/.test(sanitizedId)) {
        throw new ApiError(400, "Invalid Vaultora ID format");
    }

    const existingProfile = await CustomerProfile.exists({
        vaultoraId: sanitizedId,
        profileStatus: "COMPLETED"
    });

    const available = !existingProfile;

    return res
        .status(200)
        .json(new ApiResponse(
            200,
            {
                vaultoraId: sanitizedId,
                available
            },
            available
                ? "Vaultora ID is available"
                : "Vaultora ID is already taken"
        ));
});

const completeOnboarding = asyncHandler(async (req, res) => {

    const userId = req.user?.userId;

    if (!userId) {
        throw new ApiError(401, "Authentication required");
    }

    const profile = await CustomerProfile.findOne({
        user: userId
    });

    if (!profile) {
        throw new ApiError(404, "Please start onboarding first");
    }

    if (profile.profileStatus === "COMPLETED") {
        throw new ApiError(409, "Onboarding already completed");
    }

    profile.vaultoraId = profile.requestedVaultoraId || profile.vaultoraId;

    const requiredFields = [
        "dateOfBirth",
        "gender",
        "mobileNumber",
        "nationality",
        "occupation",
        "employmentType",
        "incomeRange",
        "vaultoraId"
    ];

    const missingFields = requiredFields.filter((field) => {
        const value = profile[field];

        return (
            value === undefined ||
            value === null ||
            (typeof value === "string" && !value.trim())
        );
    });

    if (missingFields.length > 0) {
        throw new ApiError(
            400,
            "Please complete all required fields",
            missingFields
        );
    }

    if (!profile.customerId) {
        throw new ApiError(409, "Customer ID is missing");
    }

    validateDateOfBirth(
        profile.dateOfBirth.toISOString().split("T")[0]
    );

    await profile.validate();

    const onboardingStep = calculateOnboardingStep(profile);

    if (onboardingStep !== 2) {
        throw new ApiError(400, "Onboarding information is incomplete");
    }

    const completedProfile = await CustomerProfile.findOneAndUpdate(
        {
            user: userId,
            __v: profile.__v,
            profileStatus: { $ne: "COMPLETED" }
        },
        {
            $set: {
                vaultoraId: profile.vaultoraId,
                profileStatus: "COMPLETED",
                onboardingStep: 2,
                completedAt: new Date()
            },
            $unset: { requestedVaultoraId: 1 },
            $inc: {
                __v: 1
            }
        },
        {
            returnDocument: "after",
            runValidators: true
        }
    ).select("-__v -user");

    if (!completedProfile) {
        throw new ApiError(
            409,
            "Profile was modified. Please refresh and try again"
        );
    }

    notifyUser(userId, "ONBOARDING_COMPLETED");

    return res
        .status(200)
        .json(new ApiResponse(
            200,
            completedProfile,
            "Customer onboarding completed successfully"
        ));
});


const updateCustomerProfile = asyncHandler(async (req, res) => {

    const userId = req.user?.userId;

    if (!userId) {
        throw new ApiError(401, "Authentication required");
    }

    const {
        occupation,
        employmentType,
        incomeRange
    } = req.body || {};

    const updateData = {};

    if (occupation !== undefined) {
        updateData.occupation = validateString(
            occupation,
            "Occupation"
        );
    }

    if (employmentType !== undefined) {
        updateData.employmentType = validateString(
            employmentType,
            "Employment Type"
        ).toUpperCase();
    }

    if (incomeRange !== undefined) {
        updateData.incomeRange = validateString(
            incomeRange,
            "Income Range"
        ).toUpperCase();
    }

    if (Object.keys(updateData).length === 0) {
        throw new ApiError(400, "No valid fields provided");
    }

    const updatedProfile = await CustomerProfile.findOneAndUpdate(
        {
            user: userId,
            profileStatus: "COMPLETED"
        },
        {
            $set: updateData,
            $inc: {
                __v: 1
            }
        },
        {
            returnDocument: "after",
            runValidators: true
        }
    ).select("-__v -user");

    if (!updatedProfile) {
        throw new ApiError(403, "Please complete onboarding first");
    }

    return res
        .status(200)
        .json(new ApiResponse(
            200,
            updatedProfile,
            "Customer profile updated successfully"
        ));
});

export {
    getMyProfile,
    saveOnboardingDraft,
    checkVaultoraIdAvailability,
    completeOnboarding,
    updateCustomerProfile,

}