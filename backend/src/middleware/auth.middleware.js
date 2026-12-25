import jwt from "jsonwebtoken";
import { User } from "../models/users.model.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asynchandler.js";


const jwtVerify = asyncHandler(async (req, res, next) => {

    const token = req.cookies?.token || req.headers.authorization?.slice(" ")[1];

    if (!token) {
        throw new ApiError(401, "Please authenticate first");
    }

    const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

    if (!decodedToken?.userId) {
        throw new ApiError(401, "Invalid authentication token");
    }

    req.user = decodedToken;

    next();
});


const verifySystemUser = asyncHandler(async (req, res, next) => {

    if (!req.user?.userId) {
        throw new ApiError(401, "Please authenticate first");
    }

    const user = await User.findById(
        req.user.userId
    ).select("+systemUser");

    if (!user) {
        throw new ApiError(
            401,
            "User no longer exists"
        );
    }

    if (user.systemUser !== true) {
        throw new ApiError(
            403,
            "Forbidden access. System user required"
        );
    }

    req.user = user;

    next();
});


export { verifySystemUser };
export default jwtVerify;