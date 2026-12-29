import { createHmac, timingSafeEqual } from "node:crypto";
import { CustomerProfile } from "../models/customerProfile.model.js";
import { Account } from "../models/account.model.js";
import { ApiError } from "../utils/ApiError.js";
import { validateString } from "../utils/validateString.js";

export const normalizeVaultoraId = (value) => {
    const vaultoraId = validateString(value, "Vaultora ID").toLowerCase();

    if (!CustomerProfile.schema.path("vaultoraId").options.match[0].test(vaultoraId)) {
        throw new ApiError(400, "Invalid Vaultora ID");
    }

    return vaultoraId;
};

export const maskAccountNumber = (number) => "VLT*********" + number.slice(-4);

export const resolveReceiver = async (vaultoraId, userId, session = null, favourite = null) => {
    const filter = { vaultoraId, profileStatus: "COMPLETED" };

    if (favourite) {
        filter._id = favourite.recipientProfile;
    }

    const profile = await CustomerProfile.findOne(filter)
        .select("user vaultoraId")
        .populate("user", "name")
        .session(session);

    if (!profile?.user || profile.user._id.equals(userId)) {
        throw new ApiError(session || favourite ? 409 : 404, session ? "Please confirm the destination again" : "Recipient unavailable");
    }

    const account = await Account.findOne({
        user: profile.user._id,
        accountType: { $in: ["SAVINGS", "CURRENT"] },
        status: "ACTIVE",
        isPrimary: true
    }).select("accountNumber").session(session);

    if (!account) {
        throw new ApiError(session ? 409 : 404, session ? "Please confirm the destination again" : "Recipient unavailable");
    }

    return { profile, account };
};


export const createDestinationReference = (userId, profile, account, expiresAt = Date.now() + 300000) => {
    const signature = createHmac("sha256", process.env.JWT_SECRET)
        .update(JSON.stringify(["destination", userId, profile._id, profile.user._id, profile.vaultoraId, account._id, expiresAt]))
        .digest("hex");

    return expiresAt + "." + signature;
};

export const verifyDestinationReference = (reference, userId, profile, account) => {
    const expiresAt = Number(reference.split(".")[0]);
    const expected = createDestinationReference(userId, profile, account, expiresAt);

    if (expiresAt <= Date.now() || !timingSafeEqual(Buffer.from(reference), Buffer.from(expected))) {
        throw new ApiError(409, "Please confirm the destination again");
    }
};
