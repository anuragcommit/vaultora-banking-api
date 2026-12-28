import { asyncHandler } from "../utils/asynchandler.js";
import { ApiError } from "../utils/ApiError.js";
import { CustomerProfile } from "../models/customerProfile.model.js";


export const requireCompleteProfile = asyncHandler( async( req, res, next) => {
    const userId = req.user?.userId;
    if(!userId) {
        throw new ApiError(401, "You are not authenticated");
    }

    const profile = await CustomerProfile.findOne({ user: userId })
    .select("profileStatus customerId vaultoraId")
    .lean()

    if(!profile || profile.profileStatus !== "COMPLETED"){
        throw new ApiError(403, "Please complete your customer profile first")
    }

    req.customerProfile = profile;

    next();
})
