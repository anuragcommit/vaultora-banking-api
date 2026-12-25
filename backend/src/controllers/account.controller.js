import mongoose from "mongoose";

import {randomInt, createHmac, timingSafeEqual} from "node:crypto";

import { Account } from "../models/account.model.js";
import { User } from "../models/users.model.js";

import { AccountOpeningOtp } from "../models/accountOpeningOtp.model.js";

import { ACCOUNT_CONFIG } from "../config/account.config.js";

import { generateAccountNumber } from "../utils/generateAccountNumber.js";

import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asynchandler.js";

import { sendEmail } from "../services/email.service.js";


// Generate protected OTP digest

const getAccountOtpDigest = (userId, email, otp) => {

    if (!process.env.OTP_SECRET) {
        throw new ApiError(
            503,
            "Verification service unavailable"
        );
    }

    return createHmac(
        "sha256",
        process.env.OTP_SECRET
    )
        .update(JSON.stringify([
            "ACCOUNT_OPENING",
            userId.toString(),
            email,
            otp
        ]))
        .digest();
};


// Validate account opening eligibility

const checkAccountEligibility = async (
    userId,
    accountType,
    session = null
) => {

    const query = Account.find({
        user: userId,

        status: {
            $in: ["ACTIVE", "FROZEN"]
        }
    }).select("accountType isPrimary");


    if (session) {
        query.session(session);
    }


    const accounts = await query;


    if (
        accounts.some(
            account => account.accountType === "SYSTEM"
        )
    ) {
        throw new ApiError(
            403,
            "System accounts cannot use customer account opening"
        );
    }


    if (accounts.length >= ACCOUNT_CONFIG.MAX_ACCOUNTS) {
        throw new ApiError(
            409,
            "Maximum account limit reached"
        );
    }


    const alreadyExists = accounts.some(
        account => account.accountType === accountType
    );


    if (alreadyExists) {
        throw new ApiError(
            409,
            `You already have a ${accountType.toLowerCase()} account`
        );
    }


    return accounts;
};


const sendAccountOpeningOTP = asyncHandler(async (req, res) => {

    // 1. Extract authenticated user ID

    const userId = req.user?.userId;

    if (!userId) {
        throw new ApiError(401, "Unauthorized access");
    }


    // 2. Extract application details

    const {
        accountType,
        nickname,
        purpose,
        termsAccepted
    } = req.body || {};


    // 3. Validate account type

    if (
        !ACCOUNT_CONFIG.CUSTOMER_ACCOUNT_TYPES.includes(
            accountType
        )
    ) {
        throw new ApiError(
            400,
            "Account type must be SAVINGS or CURRENT"
        );
    }


    // 4. Validate account nickname

    if (
        typeof nickname !== "string" ||
        nickname.trim().length < 3 ||
        nickname.trim().length > 40
    ) {
        throw new ApiError(
            400,
            "Nickname must contain between 3 and 40 characters"
        );
    }


    const sanitizedNickname = nickname.trim();


    // 5. Validate account purpose

    const allowedPurposes =
        ACCOUNT_CONFIG.ACCOUNT_PURPOSES[accountType];


    if (!allowedPurposes.includes(purpose)) {
        throw new ApiError(
            400,
            "Invalid purpose for the selected account type"
        );
    }


    // 6. Validate terms acceptance

    if (termsAccepted !== true) {
        throw new ApiError(
            400,
            "You must accept the terms and conditions"
        );
    }


    // 7. Find authenticated user

    const user = await User.findById(userId)
        .select("name email +systemUser");


    if (!user) {
        throw new ApiError(
            401,
            "User does not exist"
        );
    }


    if (user.systemUser === true) {
        throw new ApiError(
            403,
            "System users cannot open customer accounts"
        );
    }


    // 8. Check account eligibility

    await checkAccountEligibility(
        userId,
        accountType
    );


    // 9. Generate OTP

    const otp = randomInt(
        100000,
        1000000
    ).toString();


    // 10. Protect OTP

    const hash = getAccountOtpDigest(
        userId,
        user.email,
        otp
    );


    const now = Date.now();


    // 11. Store pending account application

    try {

        await AccountOpeningOtp.updateOne(
            {
                user: userId,

                resendAt: {
                    $lte: new Date(now)
                }
            },

            {
                $set: {

                    email: user.email,

                    accountType,

                    nickname: sanitizedNickname,

                    purpose,

                    termsAcceptedAt: new Date(now),

                    digest: hash,

                    attempts: 0,

                    resendAt: new Date(
                        now + ACCOUNT_CONFIG.OTP_COOLDOWN
                    ),

                    expiresAt: new Date(
                        now + ACCOUNT_CONFIG.OTP_EXPIRY
                    )
                }
            },

            {
                upsert: true,
                runValidators: true
            }
        );

    } catch (error) {

        if (
            error.code === 11000 &&
            error.keyPattern?.user
        ) {
            throw new ApiError(
                429,
                "Please wait 60 seconds before requesting another OTP"
            );
        }

        throw error;
    }


    // 12. Send verification email

    try {

        await sendEmail(
            user.email,

            "Vaultora | Account Opening Verification",

            `Your verification code for opening a ${accountType} account is ${otp}. This code expires in 5 minutes.`,

            `
            <div style="
                font-family:Arial,sans-serif;
                max-width:600px;
                margin:auto;
                background:#ffffff;
                border:1px solid #e2e8f0;
                border-radius:16px;
                overflow:hidden;
            ">

                <div style="
                    background:#0f172a;
                    padding:32px;
                    text-align:center;
                ">
                    <h1 style="color:white;margin:0;">
                        Vault<span style="color:#34d399;">ora</span>
                    </h1>

                    <p style="
                        color:#cbd5e1;
                        font-size:12px;
                        letter-spacing:2px;
                    ">
                        YOUR MONEY. YOUR CONTROL.
                    </p>
                </div>

                <div style="padding:30px;">

                    <h2 style="color:#0f172a;text-align:center;">
                        Verify your account opening
                    </h2>

                    <p style="color:#475569;line-height:24px;">
                        We received a request to open a new
                        ${accountType.toLowerCase()} account.
                        Enter the following code to continue.
                    </p>

                    <div style="
                        background:#f8fafc;
                        padding:28px;
                        text-align:center;
                        border-radius:12px;
                    ">

                        <h1 style="
                            letter-spacing:6px;
                            color:#0f172a;
                        ">
                            ${otp}
                        </h1>

                        <p style="color:#047857;">
                            Valid for 5 minutes
                        </p>

                    </div>

                    <p style="
                        background:#fffbeb;
                        padding:16px;
                        color:#92400e;
                        line-height:22px;
                    ">
                        Never share this OTP with anyone.
                        If you did not request a new account,
                        do not enter or share this code.
                    </p>

                    <p>Warm regards,<br>
                    <strong>Team Vaultora</strong></p>

                </div>

            </div>
            `
        );

    } catch (error) {

        await AccountOpeningOtp.deleteOne({
            user: userId,
            digest: hash
        });

        throw new ApiError(
            503,
            "Unable to send account opening OTP"
        );
    }


    // 13. Return response

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                accountType,
                nickname: sanitizedNickname,
                purpose,
                expiresIn: ACCOUNT_CONFIG.OTP_EXPIRY / 1000,
                resendAfter: ACCOUNT_CONFIG.OTP_COOLDOWN / 1000
            },
            "Account opening OTP sent successfully"
        )
    );

});


const createAccount = asyncHandler(async (req, res) => {

    // 1. Extract authenticated user ID

    const userId = req.user?.userId;

    if (!userId) {
        throw new ApiError(401, "Unauthorized access");
    }


    // 2. Extract OTP

    const { otp } = req.body || {};


    // 3. Validate OTP format

    if (
        typeof otp !== "string" ||
        !/^\d{6}$/.test(otp)
    ) {
        throw new ApiError(
            400,
            "A valid six-digit OTP is required"
        );
    }


    let createdAccount;
    let accountHolder;


    // 4. Retry account number collisions

    for (
        let attempt = 1;
        attempt <= ACCOUNT_CONFIG.MAX_ACCOUNT_NUMBER_RETRIES;
        attempt++
    ) {

        try {

            // 5. Start MongoDB transaction

            const result = await User.db.transaction(
                async (session) => {


                    // 6. Find pending application
                    // and increment verification attempts

                    const application =
                        await AccountOpeningOtp.findOneAndUpdate(
                            {
                                user: userId,

                                expiresAt: {
                                    $gt: new Date()
                                },

                                attempts: {
                                    $lt: ACCOUNT_CONFIG.MAX_OTP_ATTEMPTS
                                }
                            },

                            {
                                $inc: {
                                    attempts: 1
                                }
                            },

                            {
                                session,
                                returnDocument: "after"
                            }
                        ).select("+digest");


                    // 7. Check application exists

                    if (!application) {
                        return null;
                    }


                    // 8. Generate digest from submitted OTP

                    const hash = getAccountOtpDigest(
                        userId,
                        application.email,
                        otp
                    );


                    // 9. Verify OTP

                    if (!timingSafeEqual(application.digest, hash)) {
                        return null;
                    }


                    // 10. Retrieve current user

                    const user = await User.findById(userId)
                        .select("name email +systemUser")
                        .session(session);


                    if (!user) {
                        throw new ApiError(
                            401,
                            "User does not exist"
                        );
                    }


                    if (user.systemUser === true) {
                        throw new ApiError(
                            403,
                            "System users cannot open customer accounts"
                        );
                    }


                    // 11. Confirm that email hasn't changed

                    if (user.email !== application.email) {
                        throw new ApiError(
                            409,
                            "Email changed. Request a new OTP"
                        );
                    }


                    // 12. Recheck account eligibility

                    const existingAccounts =
                        await checkAccountEligibility(
                            userId,
                            application.accountType,
                            session
                        );


                    // 13. Determine primary account

                    const isPrimary = !existingAccounts.some(
                        account => account.isPrimary
                    );


                    // 14. Generate account number

                    const accountNumber = generateAccountNumber(
                        application.accountType
                    );


                    // 15. Create the account document

                    const account = new Account({

                        user: userId,

                        accountNumber,

                        accountType: application.accountType,

                        nickname: application.nickname,

                        purpose: application.purpose,

                        currency: ACCOUNT_CONFIG.CURRENCY,

                        status: "ACTIVE",

                        isPrimary,

                        ledgerVersion: 0,

                        termsAcceptedAt: application.termsAcceptedAt

                    });


                    // 16. Save account

                    await account.save({ session });


                    // 17. Consume verified OTP

                    const consumedOTP =
                        await AccountOpeningOtp.deleteOne(
                            {
                                _id: application._id,
                                digest: application.digest,
                                expiresAt: {
                                    $gt: new Date()
                                }
                            },
                            { session }
                        );


                    if (consumedOTP.deletedCount !== 1) {
                        throw new ApiError(
                            409,
                            "Verification expired or already consumed"
                        );
                    }


                    // 18. Return transaction result

                    return {
                        account,
                        user
                    };
                }
            );


            // 19. Handle invalid OTP outside transaction

            if (!result) {
                throw new ApiError(
                    422,
                    "Invalid or expired OTP, or attempt limit reached"
                );
            }


            createdAccount = result.account;

            accountHolder = result.user;


            // 20. Stop retrying after successful creation

            break;


        } catch (error) {


            // 21. Retry duplicate account numbers

            if (
                error.code === 11000 &&
                error.keyPattern?.accountNumber
            ) {

                if (
                    attempt ===
                    ACCOUNT_CONFIG.MAX_ACCOUNT_NUMBER_RETRIES
                ) {
                    throw new ApiError(
                        503,
                        "Unable to generate a unique account number"
                    );
                }

                continue;
            }


            // 22. Handle duplicate account type

            if (
                error.code === 11000 &&
                error.keyPattern?.user &&
                error.keyPattern?.accountType
            ) {
                throw new ApiError(
                    409,
                    "You already have this account type"
                );
            }


            // 23. Handle primary account conflict

            if (
                error.code === 11000 &&
                error.keyPattern?.isPrimary
            ) {
                throw new ApiError(
                    409,
                    "Account details changed. Please try again"
                );
            }


            throw error;
        }
    }


    // 24. Prepare account response

    const accountDetails = {

        accountId: createdAccount._id,

        accountNumber: createdAccount.accountNumber,

        accountType: createdAccount.accountType,

        nickname: createdAccount.nickname,

        purpose: createdAccount.purpose,

        currency: createdAccount.currency,

        status: createdAccount.status,

        isPrimary: createdAccount.isPrimary,

        balance: 0,

        createdAt: createdAccount.createdAt

    };


    // 25. Mask account number for email

    const maskedAccountNumber =
        "VLT •••• •••• " +
        createdAccount.accountNumber.slice(-4);


    // 26. Send account creation confirmation

    sendEmail(

        accountHolder.email,

        "Vaultora | Account Created Successfully",

        `Your ${createdAccount.accountType} account ending in ${
            createdAccount.accountNumber.slice(-4)
        } has been created successfully.`,

        `
        <div style="
            max-width:600px;
            margin:auto;
            font-family:Arial,sans-serif;
            border:1px solid #e2e8f0;
            border-radius:16px;
            overflow:hidden;
        ">

            <div style="
                background:#0f172a;
                padding:32px;
                text-align:center;
            ">
                <h1 style="color:white;margin:0;">
                    Vault<span style="color:#34d399;">ora</span>
                </h1>

                <p style="
                    color:#cbd5e1;
                    letter-spacing:2px;
                    font-size:12px;
                ">
                    YOUR MONEY. YOUR CONTROL.
                </p>
            </div>

            <div style="padding:30px;">

                <h2 style="color:#047857;text-align:center;">
                    Account Created Successfully
                </h2>

                <p style="color:#475569;">
                    Your new Vaultora account is now active.
                </p>

                <div style="
                    padding:20px;
                    background:#f8fafc;
                    border-radius:12px;
                    color:#0f172a;
                ">

                    <p>
                        <strong>Account Number</strong><br>
                        ${maskedAccountNumber}
                    </p>

                    <p>
                        <strong>Account Type</strong><br>
                        ${createdAccount.accountType}
                    </p>

                    <p>
                        <strong>Currency</strong><br>
                        ${createdAccount.currency}
                    </p>

                    <p>
                        <strong>Opening Balance</strong><br>
                        ₹0.00
                    </p>

                    <p>
                        <strong>Status</strong><br>
                        ACTIVE
                    </p>

                </div>

                <p style="
                    background:#fffbeb;
                    padding:16px;
                    color:#92400e;
                ">
                    Never share your password, OTP or
                    transaction PIN with anyone.
                </p>

                <p>Warm regards,<br>
                <strong>Team Vaultora</strong></p>

                <p style="font-size:12px;color:#64748b;">
                    Educational banking simulation.
                    No real funds are involved.
                </p>

            </div>

        </div>
        `
    ).catch(() => {
        console.error("Account creation email failed");
    });


    // 27. Return successful response

    return res.status(201).json(
        new ApiResponse(
            201,
            accountDetails,
            "Account created successfully"
        )
    );

});


const getAccountEligibility = asyncHandler(async (req, res) => {

    const accounts = await Account.find({
        user: req.user.userId,

        status: {
            $in: ["ACTIVE", "FROZEN"]
        },

        accountType: {
            $in: ["SAVINGS", "CURRENT"]
        }

    }).select("accountType");


    const hasSavings = accounts.some(
        account => account.accountType === "SAVINGS"
    );


    const hasCurrent = accounts.some(
        account => account.accountType === "CURRENT"
    );


    const eligibility = {

        totalAccounts: accounts.length,

        maximumAccounts: 2,

        remainingAccounts: Math.max(0, 2 - accounts.length),

        canCreateAccount: !hasSavings || !hasCurrent,

        savingsAvailable: !hasSavings,

        currentAvailable: !hasCurrent
    };


    return res.status(200).json(
        new ApiResponse(
            200,
            eligibility,
            "Account eligibility fetched successfully"
        )
    );
});


export {
    createAccount,
    getAccountEligibility,
    sendAccountOpeningOTP,
}