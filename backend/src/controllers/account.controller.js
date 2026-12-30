import { notifyUser } from "../services/notification.service.js";
import mongoose from "mongoose";

import { randomInt, createHmac, timingSafeEqual } from "node:crypto";

import { AccountClosureRequest } from "../models/accountClosureRequest.model.js";
import { Transaction } from "../models/transaction.model.js";
import { validateNickname } from "../utils/validateNickname.js";
import { validateString } from "../utils/validateString.js";
import { Account } from "../models/account.model.js";
import { User } from "../models/users.model.js";

import { AccountOpeningOtp } from "../models/accountOpeningOtp.model.js";

import { ACCOUNT_CONFIG } from "../config/account.config.js";

import { generateAccountNumber } from "../utils/generateAccountNumber.js";
import { formatAccountDetails } from '../utils/formatAccountDetails.js';
import { CustomerProfile } from '../models/customerProfile.model.js';

import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asynchandler.js";

import { sendAccountOpeningEmail, sendAccountCreatedEmail } from "../services/email.service.js";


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

    let previous;
    try {

        previous = await AccountOpeningOtp.findOneAndUpdate(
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
                runValidators: true,
                returnDocument: 'before'
            }
        ).select('+digest');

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

        const info = await sendAccountOpeningEmail(user.email, accountType, otp);
        if (!info?.accepted?.some(address => address.toLowerCase() === user.email.toLowerCase())) {
            throw new Error("Recipient not accepted");
        }

    } catch {

        // Only roll back this reservation, never a concurrent replacement.
        const pending = { user: userId, digest: hash, expiresAt: new Date(now + ACCOUNT_CONFIG.OTP_EXPIRY) };
        if (previous && previous.expiresAt > new Date()) {
            const { email, accountType, nickname, purpose, termsAcceptedAt, digest, attempts, resendAt, expiresAt } = previous;
            await AccountOpeningOtp.updateOne(pending, {
                $set: { email, accountType, nickname, purpose, termsAcceptedAt, digest, attempts, resendAt, expiresAt }
            });
        } else {
            await AccountOpeningOtp.deleteOne(pending);
        }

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


    // Send confirmation only after commit.
    notifyUser(userId, "ACCOUNT_CREATED", {
        account: createdAccount._id,
        eventId: createdAccount._id,
        sendEmail: () => sendAccountCreatedEmail(accountHolder.email, accountDetails)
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


const getUserAccounts = asyncHandler(async (req, res) => {

    const accounts = await Account.find({
        user: req.user.userId,
        status: { $in: ["ACTIVE", "FROZEN"] }
    }).sort({ isPrimary: -1, createdAt: 1 });

    const details = await Promise.all(accounts.map(async account => {

        const balance = await account.getBalance();

        return formatAccountDetails(account, balance);
    })
    );

    return res
        .status(200)
        .json(new ApiResponse(
            200,
            details,
            "Accounts fetched successfully"
        ));
});


const getAccountBalance = asyncHandler(async (req, res) => {
    const { accountId } = req.params;
    if (!mongoose.isObjectIdOrHexString(accountId)) {
        throw new ApiError(400, "Invalid account ID");
    }

    const account = await Account.findOne({ _id: accountId, user: req.user.userId });
    if (!account) {
        throw new ApiError(404, "Account not found");
    }

    return res.status(200).json(new ApiResponse(200, {
        accountId: account._id,
        accountNumber: account.accountNumber,
        currency: account.currency,
        balance: await account.getBalance()
    }, "Account balance fetched successfully"));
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


const getAccountDetails = asyncHandler(async (req, res) => {
    const userId = req.user?.userId;
    if (!userId) {
        throw new ApiError(401, "Not authenticated. Please login again")
    }

    const { accountId } = req.params;
    if (!accountId || !mongoose.isObjectIdOrHexString(accountId)) {
        throw new ApiError(400, "Valid acoount id is requied");
    }

    const account = await Account.findOne({
        _id: accountId,
        user: userId
    }).populate("user", "name");

    if (!account) {
        throw new ApiError(404, "Account not found");
    }

    const [financialSummary, customerProfile] = await Promise.all([
        account.getFinancialSummary(),
        CustomerProfile.findOne({ user: userId })
            .select("customerId vaultoraId")
            .lean()
    ])

    const accountDetails = {
        ...formatAccountDetails(account, financialSummary.balance),

        accountHolder: account.user?.name ?? null,
        customerId: customerProfile?.customerId ?? null,
        vaultoraId: customerProfile?.vaultoraId ?? null,
        financialSummary

    }



    return res
        .status(200)
        .json(new ApiResponse(
            200,
            accountDetails,
            "User account details fetched successfully"
        ));
});







export {
    getUserAccounts,
    getAccountBalance,
    createAccount,
    getAccountEligibility,
    sendAccountOpeningOTP,
    getAccountDetails,

}

const getCustomerAccountFilter = (req) => {
    const { accountId } = req.params;

    if (!mongoose.isObjectIdOrHexString(accountId)) {
        throw new ApiError(400, "Invalid account ID");
    }

    return {
        _id: accountId,
        user: req.user.userId,
        accountType: { $in: ["SAVINGS", "CURRENT"] }
    };
};


export const updateAccountNickname = asyncHandler(async (req, res) => {
    const filter = getCustomerAccountFilter(req);
    const nickname = validateNickname(req.body?.nickname);

    const account = await Account.findOneAndUpdate(
        { ...filter, status: { $in: ["ACTIVE", "FROZEN"] } },
        { $set: { nickname } },
        { returnDocument: "after", runValidators: true }
    ).select("nickname");

    if (!account) {
        throw new ApiError(404, "Account not found or unavailable");
    }

    return res.status(200).json(new ApiResponse(
        200,
        { accountId: account._id, nickname: account.nickname },
        "Account nickname updated successfully"
    ));
});


export const setPrimaryAccount = asyncHandler(async (req, res) => {
    const filter = getCustomerAccountFilter(req);
    const session = await mongoose.startSession();

    try {
        const changed = await session.withTransaction(async () => {
            const account = await Account.findOne({
                ...filter,
                status: "ACTIVE"
            }).select("isPrimary").session(session);

            if (!account) {
                throw new ApiError(404, "Active account not found");
            }

            if (account.isPrimary) {
                return;
            }

            await Account.updateOne(
                { user: filter.user, isPrimary: true },
                { $set: { isPrimary: false } },
                { session }
            );

            const result = await Account.updateOne(
                { ...filter, status: "ACTIVE" },
                { $set: { isPrimary: true } },
                { session }
            );

            if (!result.modifiedCount) {
                throw new ApiError(409, "Unable to switch primary account");
            }

            return true;
        });

        if (changed) {
            notifyUser(filter.user, "PRIMARY_ACCOUNT_CHANGED", { account: filter._id });
        }
    } catch (error) {
        if (error.code === 11000 || error.code === 112 || error.hasErrorLabel?.("TransientTransactionError")) {
            throw new ApiError(409, "Primary account changed. Please retry");
        }

        throw error;
    } finally {
        await session.endSession();
    }

    return res.status(200).json(new ApiResponse(
        200,
        { accountId: filter._id, isPrimary: true },
        "Primary account selected successfully"
    ));
});


export const requestAccountClosure = asyncHandler(async (req, res) => {
    const filter = getCustomerAccountFilter(req);
    let reason;

    if (req.body?.reason !== undefined) {
        reason = validateString(req.body.reason, "reason");

        if (reason.length > 500) {
            throw new ApiError(400, "Reason cannot exceed 500 characters");
        }
    }

    const session = await mongoose.startSession();
    let request;

    try {
        await session.withTransaction(async () => {
            const account = await Account.findOneAndUpdate(
                { ...filter, status: "ACTIVE" },
                { $inc: { ledgerVersion: 1 } },
                { session, returnDocument: "after" }
            );

            if (!account) {
                throw new ApiError(404, "Active account not found");
            }

            if (account.isPrimary && await Account.exists({
                user: filter.user,
                _id: { $ne: account._id },
                accountType: filter.accountType,
                status: "ACTIVE"
            }).session(session)) {
                throw new ApiError(409, "Switch your primary account first");
            }

            if (await account.getBalance(session) !== 0) {
                throw new ApiError(409, "Account balance must be zero");
            }

            const pendingTransaction = await Transaction.exists({
                status: "PENDING",
                $or: [{ fromAccount: account._id }, { toAccount: account._id }]
            }).session(session);

            if (pendingTransaction) {
                throw new ApiError(409, "Account has pending transactions");
            }

            request = new AccountClosureRequest({
                account: account._id,
                user: filter.user,
                reason
            });

            await request.save({ session });
        });
    } catch (error) {
        if (error.code === 11000) {
            throw new ApiError(409, "Account closure request already pending");
        }

        throw error;
    } finally {
        await session.endSession();
    }

    notifyUser(filter.user, "ACCOUNT_CLOSURE_REQUESTED", {
        account: request.account,
        eventId: request._id
    });

    return res.status(201).json(new ApiResponse(
        201,
        { requestId: request._id, accountId: request.account, status: request.status },
        "Account closure requested successfully"
    ));
});


const getClosureFilter = async (req) => {
    const filter = getCustomerAccountFilter(req);

    if (!await Account.exists(filter)) {
        throw new ApiError(404, "Account not found");
    }

    return { user: filter.user, account: filter._id };
};


const getClosureDetails = (request) => {
    return {
        requestId: request._id,
        accountId: request.account,
        status: request.status,
        reason: request.reason ?? null,
        cancelledAt: request.cancelledAt ?? null,
        createdAt: request.createdAt,
        updatedAt: request.updatedAt
    };
};


export const getClosureRequestStatus = asyncHandler(async (req, res) => {
    const filter = await getClosureFilter(req);
    const request = await AccountClosureRequest.findOne(filter)
        .sort({ createdAt: -1, _id: -1 })
        .lean();

    return res.status(200).json(new ApiResponse(
        200,
        request ? getClosureDetails(request) : null,
        request ? "Closure request fetched successfully" : "No closure request found"
    ));
});


export const cancelClosureRequest = asyncHandler(async (req, res) => {
    const filter = await getClosureFilter(req);
    const request = await AccountClosureRequest.findOneAndUpdate(
        { ...filter, status: "PENDING" },
        { $set: { status: "CANCELLED", cancelledAt: new Date() } },
        { runValidators: true, returnDocument: "after" }
    );

    if (!request) {
        throw new ApiError(409, "No pending closure request to cancel");
    }

    notifyUser(filter.user, "ACCOUNT_CLOSURE_CANCELLED", {
        account: request.account,
        eventId: request._id
    });

    return res.status(200).json(new ApiResponse(
        200,
        getClosureDetails(request),
        "Closure request cancelled successfully"
    ));
});
