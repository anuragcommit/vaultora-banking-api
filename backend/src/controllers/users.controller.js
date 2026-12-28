import { verificationTemplate } from "../templates/loginAlert.template.js";
import { User } from '../models/users.model.js'
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { asyncHandler } from '../utils/asynchandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { sendEmail, sendRegistrationEmail } from '../services/email.service.js';
import { getLoginDetails } from '../utils/getLoginDetails.js';
import { sendLoginEmail } from '../services/email.service.js';
import { OTP } from "../models/otp.model.js";
import { getProfileStatus } from "../utils/getProfileStatus.js";


function normalizeEmail(value) {
    const email = typeof value === "string" ? value.trim().toLowerCase() : "";
    if (email.length > 254 || !/^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email))
        throw new ApiError(400, "Invalid email address");
    return email;
}

function digest(email, otp, purpose) {

    if (!process.env.OTP_SECRET) {
        throw new ApiError(
            503,
            "Verification unavailable"
        );
    }

    return createHmac("sha256", process.env.OTP_SECRET)
        .update(JSON.stringify([email, purpose, otp]))
        .digest();
}


export const sendOtp = asyncHandler(async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    if (await User.exists({ email })) throw new ApiError(409, "Email is already registered");

    const otp = randomInt(100000, 1000000).toString();
    const hash = digest(email, otp, "REGISTRATION");
    const now = Date.now();
    try {
        await OTP.updateOne(
            {
                email,
                purpose: "REGISTRATION",
                resendAt: { $lte: new Date(now) }
            },
            {
                $set: {
                    digest: hash, attempts: 0, resendAt: new Date(now + 60000),
                    expiresAt: new Date(now + 300000)
                }
            },
            { upsert: true, runValidators: true }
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
        await OTP.deleteOne({
            email,
            purpose: "REGISTRATION",
            digest: hash
        });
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
    const normalizedName = name.trim();

    if (typeof otp !== "string" || !/^\d{6}$/.test(otp))
        throw new ApiError(400, "Six-digit verification code required");

    const hash = digest(normalizedEmail, otp, "REGISTRATION");

    const user = await User.db.transaction(async session => {
        const code = await OTP.findOneAndUpdate(
            {
                email: normalizedEmail,
                purpose: "REGISTRATION",
                expiresAt: { $gt: new Date() },
                attempts: { $lt: 5 }
            },
            { $inc: { attempts: 1 } }, { session }
        ).select("+digest");

        // Return normally on mismatch so the increment commits.
        if (!code || !timingSafeEqual(code.digest, hash)) return null;
        await OTP.deleteOne({ _id: code._id }, { session });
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

        const sanitizedEmail = normalizeEmail(email);


    const user = await User.findOne({ email: sanitizedEmail }).select("+password +systemUser");
    if (!user) {
        throw new ApiError(401, "Invalid credentials");
    }

    const isPasswordValid = await user.comparePassword(password)
    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid credentials")
    }

    const profileDetails = await getProfileStatus(user._id);

    const loggedInUser = {
        userId: user._id,
        email: sanitizedEmail,
        name: user.name,
        systemUser: user.systemUser === true,
        ...profileDetails,
        createdAt: user.createdAt,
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
     const userId = req.user?.userId;

    if (!userId) {
        throw new ApiError(401, "Authentication required");
    }

    const user = await User.findById(userId)
    .select("name email createdAt +systemUser")
    .lean()

    if (!user) {
        throw new ApiError(401, "User does not exist");
    }

    const profileDetails = await getProfileStatus(userId);

    const currentUser = {
        userId: user._id,
        name: user.name,
        email: user.email,
        systemUser: user.systemUser === true,
        createdAt: user.createdAt,
        ...profileDetails,
       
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


const sendPasswordResetOTP = async (email) => {

    const otp = randomInt(100000, 1000000).toString();

    const hash = digest(
        email,
        otp,
        "PASSWORD_RESET"
    );

    const now = Date.now();

    try {

        await OTP.updateOne(
            {
                 email,
                 purpose: "PASSWORD_RESET",
                resendAt: {$lte: new Date(now)}
            },
            {
                $set: {
                    digest: hash,
                    attempts: 0,
                    resendAt: new Date(now + 60000),
                    expiresAt: new Date(now + 300000)
                }
            },
            {
                upsert: true,
                runValidators: true
            }
        );

    } catch (error) {

        if (error.code === 11000) {
            return;
        }

        throw error;
    }

    try {

        await sendEmail(
            email,
            "Vaultora | Password Reset Verification",
            `Your Vaultora password reset code is ${otp}.
            This code expires in 5 minutes.
            Never share this code with anyone.`,
            verificationTemplate(otp, true)
        );

    } catch (error) {

        await OTP.deleteOne({
            email, purpose: "PASSWORD_RESET",
            digest: hash
        });

        throw new ApiError(
            503,
            "Unable to send password reset email"
        );
    }
};


const forgotPassword = asyncHandler(async (req, res) => {

    const { email } = req.body || {};

    if (typeof email !== "string" || !email.trim()) {
        throw new ApiError(400, "Email is required");
    }

    const normalizedEmail = normalizeEmail(email);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        throw new ApiError(400, "Valid email is required");
    }

    const user = await User.exists({
        email: normalizedEmail
    });

    if (user) {

        sendPasswordResetOTP(normalizedEmail)
            .catch(() => {
                console.error("Password reset OTP delivery failed");
            });

    }

    return res.status(200).json(
        new ApiResponse(
            200,
            {},
            "If an account exists, a verification code will be sent."
        )
    );
});


const resetPassword = asyncHandler(async (req, res) => {

    const {
        email,
        otp,
        newPassword,
        confirmPassword
    } = req.body || {};


    // 1. Validate required fields
    if (
        typeof email !== "string" ||
        !email.trim() ||
        typeof newPassword !== "string" ||
        typeof confirmPassword !== "string" ||
        !newPassword ||
        !confirmPassword
    ) {
        throw new ApiError(
            400,
            "Email and password fields are required"
        );
    }


    // 2. Validate OTP format
    if (
        typeof otp !== "string" ||
        !/^\d{6}$/.test(otp)
    ) {
        throw new ApiError(
            400,
            "Six-digit verification code required"
        );
    }


    // 3. Check password confirmation
    if (newPassword !== confirmPassword) {
        throw new ApiError(
            400,
            "Passwords do not match"
        );
    }


    // 4. Validate password length
    if (newPassword.length < 6) {
        throw new ApiError(
            400,
            "Password must be at least 6 characters"
        );
    }


    // 5. Normalize email
    const normalizedEmail = normalizeEmail(email);


    // 6. Generate digest from submitted OTP
    const hash = digest(
        normalizedEmail,
        otp,
        "PASSWORD_RESET"
    );


    // 7. Start database transaction
    const user = await User.db.transaction(async session => {


        // 8. Find valid OTP and increment attempts
        const code = await OTP.findOneAndUpdate(
            {
                email: normalizedEmail, purpose: "PASSWORD_RESET",
                expiresAt: {
                    $gt: new Date()
                },
                attempts: {
                    $lt: 5
                }
            },
            {
                $inc: {
                    attempts: 1
                }
            },
            { session }
        ).select("+digest");


        // 9. Verify OTP
        if (!code || !timingSafeEqual(code.digest, hash)) {
            return null;
        }


        // 10. Find user
        const existingUser = await User.findOne({
            email: normalizedEmail
        }).session(session);


        if (!existingUser) {
            return null;
        }


        // 11. Consume OTP
        await OTP.deleteOne(
            {
                _id: code._id
            },
            { session }
        );


        // 12. Update password
        existingUser.password = newPassword;


        // 13. Save user
        await existingUser.save({ session });


        return existingUser;
    });


    // 14. Handle unsuccessful verification
    if (!user) {
        throw new ApiError(
            422,
            "Invalid or expired verification code"
        );
    }

    const options = {
        httpOnly: true,
        secure: false,
        sameSite: "strict"
    }


    // 15. Clear current authentication cookie
    return res
        .status(200)
        .clearCookie("token", options)
        .json(
            new ApiResponse(
                200,
                {},
                "Password reset successfully. Please login again"
            )
        );
});

export {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser,
    updateProfile,
    updatePassword,
    forgotPassword,
    resetPassword,
}
