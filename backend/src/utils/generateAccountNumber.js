import { randomInt } from "node:crypto";
import { ACCOUNT_CONFIG } from "../config/account.config.js";
import { ApiError } from "./ApiError.js";

const generateAccountNumber = (accountType) => {

    if (
        !Object.hasOwn(
            ACCOUNT_CONFIG.ACCOUNT_TYPE_CODES,
            accountType
        )
    ) {
        throw new ApiError(400, "Invalid account type");
    }

    const prefix = ACCOUNT_CONFIG.PREFIX;

    const branchCode = ACCOUNT_CONFIG.BRANCH_CODE;

    const typeCode =
        ACCOUNT_CONFIG.ACCOUNT_TYPE_CODES[accountType];

    const randomNumber = randomInt(
        1000000000,
        10000000000
    ).toString();

    return `${prefix}${typeCode}${branchCode}${randomNumber}`;
};

export { generateAccountNumber };