export const ACCOUNT_CONFIG = {

    PREFIX: "VLT",

    BRANCH_CODE: "01",

    MAX_ACCOUNTS: 2,

    CURRENCY: "INR",

    ACCOUNT_TYPE_CODES: {
        SAVINGS: "1",
        CURRENT: "2",
        SYSTEM: "9"
    },

    CUSTOMER_ACCOUNT_TYPES: [
        "SAVINGS",
        "CURRENT"
    ],

    ACCOUNT_PURPOSES: {

        SAVINGS: [
            "PERSONAL_SAVINGS",
            "EMERGENCY_FUND",
            "SALARY",
            "DAILY_EXPENSES",
            "EDUCATION",
            "MEDICAL_EXPENSES",
            "INVESTMENT",
            "OTHER"
        ],

        CURRENT: [
            "BUSINESS",
            "DAILY_EXPENSES",
            "OTHER"
        ]
    },

    OTP_EXPIRY: 5 * 60 * 1000,

    OTP_COOLDOWN: 60 * 1000,

    MAX_OTP_ATTEMPTS: 5,

    MAX_ACCOUNT_NUMBER_RETRIES: 5
};