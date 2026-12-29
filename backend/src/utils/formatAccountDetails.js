export const formatAccountDetails = (account, balance ) => {

    return {
        accountId: account._id,
        accountNumber: account.accountNumber,
        accountType: account.accountType,
        nickname: account.nickname,
        purpose: account.purpose,
        currency: account.currency,
        status: account.status,
        isPrimary: account.isPrimary,
        balance,
        createdAt: account.createdAt,
        closedAt: account.closedAt
    }
};