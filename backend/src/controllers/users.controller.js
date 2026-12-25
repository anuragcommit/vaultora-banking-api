import { verificationTemplate } from "../templates/loginAlert.template.js";
import { User } from '../models/users.model.js'
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { RegistrationOtp } from '../models/registrationOtp.model.js';
import jwt from 'jsonwebtoken';
import { asyncHandler } from '../utils/asynchandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { sendEmail, sendRegistrationEmail } from '../services/email.service.js';
import { getLoginDetails } from '../utils/getLoginDetails.js';
import { sendLoginEmail } from '../services/email.service.js';


function normalizeEmail(value) {
    const email = typeof value === "string" ? value.trim().toLowerCase() : "";
    if (email.length > 254 || !/^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email))
        throw new ApiError(400, "Invalid email address");
    return email;
}

function digest(email, otp) {
    if (!process.env.OTP_SECRET) {
        console.error("OTP_SECRET is missing. Check backend/.env and restart the server.");
        throw new ApiError(503, "Verification unavailable");
    }
    return createHmac("sha256", process.env.OTP_SECRET).update(email + ":" + otp).digest();
}

export const sendOtp = asyncHandler(async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    if (await User.exists({ email })) throw new ApiError(409, "Email is already registered");

    const otp = randomInt(100000, 1000000).toString();
    const hash = digest(email, otp);
    const now = Date.now();
    try {
        await RegistrationOtp.updateOne(
            { _id: email, resendAt: { $lte: new Date(now) } },
            {
                $set: {
                    digest: hash, attempts: 0, resendAt: new Date(now + 60000),
                    expiresAt: new Date(now + 300000)
                }
            },
            { upsert: true }
        );
    } catch (err) {
        if (err.code !== 11000) throw err;
        throw new ApiError(429, "Wait before requesting another code");
    }
    try {
        await sendEmail(email, "Vaultora | Verify your email",
            "Your Vaultora verification code is " + otp + ". It expires in 5 minutes. Never share this code.",
            verificationTemplate(otp));
    } catch {
        await RegistrationOtp.deleteOne({ _id: email, digest: hash });
        throw new ApiError(503, "Verification email failed");
    }
    return res.json(new ApiResponse(200, { resendAfter: 60 }, "Verification code sent"));
});



const registerUser = asyncHandler(async (req, res) => {

    const { name, email, password, otp } = req.body || {};
    if (typeof name !== "string" || !name.trim() || !email || typeof password !== "string") {
        throw new ApiError(400, "Name, Email and Password, all fields are required");
    }

    if (password.length < 6) {
        throw new ApiError(400, "Password must be atleast 6 characters long")
    }

    const normalizedEmail = normalizeEmail(email);
    const normalizedName = name.toLowerCase().trim();

    if (typeof otp !== "string" || !/^\d{6}$/.test(otp))
        throw new ApiError(400, "Six-digit verification code required");

    const hash = digest(normalizedEmail, otp);
    const user = await User.db.transaction(async session => {
        const code = await RegistrationOtp.findOneAndUpdate(
            { _id: normalizedEmail, expiresAt: { $gt: new Date() }, attempts: { $lt: 5 } },
            { $inc: { attempts: 1 } }, { session }
        );
        // Return normally on mismatch so the increment commits.
        if (!code || !timingSafeEqual(code.digest, hash)) return null;
        await RegistrationOtp.deleteOne({ _id: normalizedEmail }, { session });
        return new User({ name: normalizedName, email: normalizedEmail, password }).save({ session });
    });
    if (!user) throw new ApiError(422, "Invalid or expired code");

    sendRegistrationEmail(user.name, user.email)
        .catch((error) => {
            console.error("Registration email failed:", error.message);
        });

    const createdUser = {
        userId: user._id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };

    return res
        .status(201)
        .json(new ApiResponse(
            201,
            createdUser,
            "User registered successfully"
        ));


});


const loginUser = asyncHandler(async (req, res) => {

    const { email, password } = req.body;
    if (!email || !password) {
        throw new ApiError(400, "Email and Password is required");
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
        throw new ApiError(401, "Invalid credentials");
    }

    const isPasswordValid = await user.comparePassword(password)
    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid credentials")
    }

    const loggedInUser = {
        userId: user._id,
        email: user.email,
        name: user.name,
    }

    const token = jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '15m' }
    )

    const options = {
        httpOnly: true,
        secure: false,
        sameSite: 'strict',
        maxAge: 15 * 60 * 1000
    }

    const loginDetails = getLoginDetails(req);

    sendLoginEmail(user.name, user.email, loginDetails)
        .catch((error) => {
            console.error("Login email failed:", error.message);
        });

    return res
        .status(200)
        .cookie("token", token, options)
        .json(new ApiResponse(
            200,
            loggedInUser,
            "User logged in successfully"
        ));


});


const getCurrentUser = asyncHandler(async (req, res) => {

    const user = await User.findById(req.user.userId).select("name email");
    if (!user) {
        throw new ApiError(401, "User does not exist");
    }

    const currentUser = {
        userId: user._id,
        name: user.name,
        email: user.email
    };

    return res
        .status(200)
        .json(new ApiResponse(
            200,
            currentUser,
            "current user fetched successfully"
        ));
});


const logoutUser = asyncHandler(async (req, res) => {

    const options = {
        httpOnly: true,
        secure: false,
        sameSite: "strict",
    };

    return res
        .status(200)
        .clearCookie("token", options)
        .json(new ApiResponse(
            200,
            {},
            "User logged out successfully"
        ));
})


const updateProfile = asyncHandler(async (req, res) => {
    const { name } = req.body || {};

    if (typeof name !== "string" || !name.trim()) {
        throw new ApiError(400, "Valid name is required");
    }

    const sanitizedName = name.trim();

    const updatedUser = await User.findByIdAndUpdate(
        req.user.userId,
        { name: sanitizedName },
        { returnDocument: "after", runValidators: true }
    ).select("name email");

    if (!updatedUser) {
        throw new ApiError(401, "User does not exist");
    }

    const userDetails = {
        userId: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email
    };

    return res
        .status(200)
        .json(new ApiResponse(
            200,
            userDetails,
            "Details updated successfully"
        ));
});


const updatePassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword, confirmPassword } = req.body || {};
    if (
        typeof oldPassword !== "string" ||
        typeof newPassword !== "string" ||
        typeof confirmPassword !== "string" ||
        !oldPassword ||
        !newPassword ||
        !confirmPassword
    ) {
        throw new ApiError(400, "All password fields are required");
    }

    if (newPassword !== confirmPassword) {
        throw new ApiError(400, "New password and confirm password do not match");
    }

    if (newPassword.length < 6) {
        throw new ApiError(400, "Password must be at least 6 characters");
    }


    const user = await User.findById(req.user.userId).select("+password");
    if (!user) {
        throw new ApiError(401, "User does not exist")
    }

    const isPasswordValid = await user.comparePassword(oldPassword);
    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid password");
    }

    if (newPassword === oldPassword) {
        throw new ApiError(400, "Old and new password cannot be same");
    }


    user.password = newPassword;
    await user.save();

    const options = {
        httpOnly: true,
        secure: false,
        sameSite: "strict",
    };


    return res
        .status(200)
        .clearCookie("token", options)
        .json(new ApiResponse(
            200,
            {},
            "password updated successfully. Please login again"
        ));

});


const forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body || {};
    if (!email || !normalizeEmail(email)) {
        throw new ApiError(400, "Valid email is required");
    }

    const user = await User.findOne({ email });
    if (!user) {
        throw new ApiError(404, "User does not exist");
    }
})



export {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser,
    updateProfile,
    updatePassword
}
