import {
    CustomerProfile
} from "../models/customerProfile.model.js";

export const getProfileStatus = async (userId) => {

    const profile = await CustomerProfile.findOne({
        user: userId
    })
        .select("profileStatus onboardingStep customerId vaultoraId requestedVaultoraId")
        .lean();

    return {
        profileStatus: profile?.profileStatus ?? "INCOMPLETE",
        onboardingStep: profile?.onboardingStep ?? 0,
        customerId: profile?.customerId ?? null,
        vaultoraId: profile?.vaultoraId ?? profile?.requestedVaultoraId ?? null,
        isProfileComplete: profile?.profileStatus === "COMPLETED"
    };
};