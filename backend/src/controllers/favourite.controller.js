import mongoose from "mongoose";
import { Favourite } from "../models/favourite.model.js";
import { Account } from "../models/account.model.js";
import { normalizeVaultoraId, resolveReceiver, maskAccountNumber } from "../services/receiver.service.js";
import { validateNickname } from "../utils/validateNickname.js";
import { validateString } from "../utils/validateString.js";
import { asyncHandler } from "../utils/asynchandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";


const getFavouriteFilter = (req) => {
    const { favouriteId } = req.params;

    if (!mongoose.isObjectIdOrHexString(favouriteId)) {
        throw new ApiError(400, "Invalid favourite ID");
    }

    return { _id: favouriteId, user: req.user.userId };
};


export const addFavourite = asyncHandler(async (req, res) => {
    const { accountNumber, vaultoraId } = req.body || {};
    const user = req.user.userId;
    const nickname = validateNickname(req.body?.nickname);

    if ((accountNumber === undefined) === (vaultoraId === undefined)) {
        throw new ApiError(400, "Provide exactly one destination");
    }

    const favourite = new Favourite({ user, nickname });

    if (accountNumber !== undefined) {
        const number = validateString(accountNumber, "account number").replace(/\s+/g, "").toUpperCase();

        if (!/^VLT[12]01\d{10}$/.test(number)) {
            throw new ApiError(400, "Invalid account number");
        }

        const account = await Account.findOne({
            accountNumber: number,
            user: { $ne: user },
            accountType: { $in: ["SAVINGS", "CURRENT"] },
            status: "ACTIVE"
        }).select("_id");

        if (!account) {
            throw new ApiError(404, "Recipient unavailable");
        }

        favourite.destinationType = "ACCOUNT";
        favourite.account = account._id;
    } else {
        const { profile } = await resolveReceiver(normalizeVaultoraId(vaultoraId), user);

        favourite.destinationType = "VAULTORA_ID";
        favourite.recipientProfile = profile._id;
    }

    try {
        await favourite.save();
    } catch (error) {
        if (error.code === 11000) {
            throw new ApiError(409, "Favourite already exists");
        }

        throw error;
    }

    return res.status(201).json(new ApiResponse(
        201,
        { favouriteId: favourite._id, nickname, destinationType: favourite.destinationType },
        "Favourite added successfully"
    ));
});


export const getFavourites = asyncHandler(async (req, res) => {
    const filter = { user: req.user.userId };

    if (req.query.search !== undefined) {
        const search = validateString(req.query.search, "search");

        if (search.length > 40) {
            throw new ApiError(400, "Search cannot exceed 40 characters");
        }

        filter.nickname = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    }

    const favourites = await Favourite.find(filter)
        .populate("account", "accountNumber accountType status")
        .populate("recipientProfile", "user vaultoraId profileStatus")
        .sort({ nickname: 1 })
        .lean();

    const recipients = favourites
        .filter(item => item.recipientProfile?.profileStatus === "COMPLETED" && item.recipientProfile.vaultoraId)
        .map(item => item.recipientProfile.user);

    const accounts = recipients.length ? await Account.find({
        user: { $in: recipients },
        isPrimary: true,
        status: "ACTIVE",
        accountType: { $in: ["SAVINGS", "CURRENT"] }
    }).select("user accountNumber status accountType").lean() : [];

    const primaryAccounts = new Map(accounts.map(account => [String(account.user), account]));

    const data = favourites.map((item) => {
        const byAccount = item.destinationType === "ACCOUNT";
        const account = byAccount
            ? item.account
            : primaryAccounts.get(String(item.recipientProfile?.user));

        return {
            favouriteId: item._id,
            nickname: item.nickname,
            destinationType: item.destinationType,
            accountNumber: byAccount ? account?.accountNumber ?? null : undefined,
            vaultoraId: byAccount ? undefined : item.recipientProfile?.vaultoraId ?? null,
            maskedAccountNumber: account ? maskAccountNumber(account.accountNumber) : null,
            available: account?.status === "ACTIVE" && account.accountType !== "SYSTEM"
        };
    });

    return res.status(200).json(new ApiResponse(200, data, "Favourites fetched successfully"));
});


export const updateFavourite = asyncHandler(async (req, res) => {
    const filter = getFavouriteFilter(req);
    const nickname = validateNickname(req.body?.nickname);

    if (Object.keys(req.body).length !== 1) {
        throw new ApiError(400, "Only nickname can be updated");
    }

    const favourite = await Favourite.findOneAndUpdate(
        filter,
        { $set: { nickname } },
        { runValidators: true, returnDocument: "after" }
    );

    if (!favourite) {
        throw new ApiError(404, "Favourite not found");
    }

    return res.status(200).json(new ApiResponse(
        200,
        { favouriteId: favourite._id, nickname: favourite.nickname },
        "Favourite updated successfully"
    ));
});


export const removeFavourite = asyncHandler(async (req, res) => {
    const favourite = await Favourite.findOneAndDelete(getFavouriteFilter(req));

    if (!favourite) {
        throw new ApiError(404, "Favourite not found");
    }

    return res.status(200).json(new ApiResponse(200, null, "Favourite removed successfully"));
});
