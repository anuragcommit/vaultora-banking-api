import { asyncHandler } from "../utils/asynchandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { CustomerProfile } from "../models/customerProfile.model.js";


const getMyProfile = asyncHandler( async( req, res) => {
    const userId = req.user.userId;
    if(!userId) {
        throw new ApiError(401, "You are not authenticated to view profile")
    }

    const profile = await CustomerProfile.findOne({ user: userId}).lean();
    if(!profile){
        return res.status(200)
        .json(new ApiResponse(
            200,
            {},
            "Profile fetched successfully"
        ));
    }

    return res.status(200)
    .json(new ApiResponse(
        200,
        profile,
        "User profile fetched successfully"
    ))
})


export {
    getMyProfile,
    
}