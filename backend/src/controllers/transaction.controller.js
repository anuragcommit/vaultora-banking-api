import { notifyTransfer } from '../services/transactionEmail.service.js';
import mongoose from "mongoose";
import { Transaction } from "../models/transaction.model.js";
import { Ledger } from "../models/ledger.model.js";
import { Account } from "../models/account.model.js";
import { asyncHandler } from "../utils/asynchandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";




// Validate a previously processed transaction

const validateExistingTransaction = (
    transaction,
    fromAccount,
    toAccount,
    amount
) => {

    const isSameTransaction =
        transaction.fromAccount.equals(fromAccount) &&
        transaction.toAccount.equals(toAccount) &&
        transaction.amount === amount;

    if (!isSameTransaction) {
        throw new ApiError(
            409,
            "Idempotency key already used with different transaction details"
        );
    }

    if (transaction.status !== "COMPLETED") {
        throw new ApiError(
            409,
            `Transaction is already ${transaction.status}`
        );
    }

    return transaction;
};


// Prepare transaction response

const getTransactionResponse = (
    transaction,
    senderAccountNumber,
    receiverAccountNumber,
    currency
) => {

    return {
        transactionId: transaction._id,
        fromAccountNumber: senderAccountNumber,
        toAccountNumber: receiverAccountNumber,
        amount: transaction.amount,
        currency,
        status: transaction.status,
        createdAt: transaction.createdAt
    };
};


// Create customer-to-customer transaction

export const createTransaction = asyncHandler(async (req, res) => {

    // 1. Extract request data

    const {
        fromAccountNumber,
        toAccountNumber,
        amount,
        idempotencyKey
    } = req.body || {};


    // 2. Extract authenticated user ID

    const userId = req.user?.userId;

    if (!userId) {
        throw new ApiError(401, "Unauthorized access");
    }


    // 3. Validate required fields

    if (
        !fromAccountNumber ||
        !toAccountNumber ||
        amount == null ||
        !idempotencyKey
    ) {
        throw new ApiError(
            400,
            "Sender account number, receiver account number, amount and idempotency key are required"
        );
    }


    // 4. Validate account number data types

    if (
        typeof fromAccountNumber !== "string" ||
        typeof toAccountNumber !== "string"
    ) {
        throw new ApiError(400, "Invalid account numbers");
    }


    // 5. Normalize account numbers

    const senderAccountNumber = fromAccountNumber
        .replace(/\s+/g, "")
        .toUpperCase();

    const receiverAccountNumber = toAccountNumber
        .replace(/\s+/g, "")
        .toUpperCase();


    // 6. Validate Vaultora account number format

    const accountNumberRegex = /^VLT[12]01\d{10}$/;

    if (!accountNumberRegex.test(senderAccountNumber)) {
        throw new ApiError(
            400,
            "Invalid sender account number"
        );
    }

    if (!accountNumberRegex.test(receiverAccountNumber)) {
        throw new ApiError(
            400,
            "Invalid receiver account number"
        );
    }


    // 7. Validate transaction amount

    if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new ApiError(
            400,
            "Amount must be a positive integer"
        );
    }


    // 8. Validate idempotency key

    if (
        typeof idempotencyKey !== "string" ||
        !idempotencyKey.trim() ||
        idempotencyKey.trim().length > 128
    ) {
        throw new ApiError(
            400,
            "A valid idempotency key is required"
        );
    }

    const key = idempotencyKey.trim();


    // 9. Prevent self-transfer

    if (senderAccountNumber === receiverAccountNumber) {
        throw new ApiError(
            400,
            "Sender and receiver accounts cannot be the same"
        );
    }


    // 10. Find sender and verify account ownership

    const senderAccount = await Account.findOne({
        accountNumber: senderAccountNumber,
        user: userId,
        accountType: {
            $in: ["SAVINGS", "CURRENT"]
        }
    }).select("_id currency");


    if (!senderAccount) {
        throw new ApiError(
            404,
            "Sender account not found"
        );
    }


    // 11. Find receiver account

    const receiverAccount = await Account.findOne({
        accountNumber: receiverAccountNumber,
        accountType: {
            $in: ["SAVINGS", "CURRENT"]
        }
    }).select("_id");


    if (!receiverAccount) {
        throw new ApiError(
            404,
            "Receiver account not found"
        );
    }


    // 12. Extract internal MongoDB account IDs

    const fromAccount = senderAccount._id.toString();

    const toAccount = receiverAccount._id.toString();


    // 13. Check previously processed transaction

    const existingTransaction = await Transaction.findOne({
        idempotencyKey: key
    });


    if (existingTransaction) {

        const transaction = validateExistingTransaction(
            existingTransaction,
            fromAccount,
            toAccount,
            amount
        );

        const transactionDetails = getTransactionResponse(
            transaction,
            senderAccountNumber,
            receiverAccountNumber,
            senderAccount.currency
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                transactionDetails,
                "Transaction already processed"
            )
        );
    }


    // 14. Start MongoDB session

    const session = await mongoose.startSession();

    let transaction;
    let isReplay = false;


    try {

        // 15. Start transaction with automatic rollback

        await session.withTransaction(async () => {

            // Reset state during transaction retries

            transaction = undefined;
            isReplay = false;


            // 16. Recheck idempotency inside transaction

            const previousTransaction = await Transaction.findOne({
                idempotencyKey: key
            }).session(session);


            if (previousTransaction) {

                transaction = validateExistingTransaction(
                    previousTransaction,
                    fromAccount,
                    toAccount,
                    amount
                );

                isReplay = true;

                return;
            }


            // 17. Arrange account IDs in consistent order

            const accountIds = [
                fromAccount,
                toAccount
            ].sort();


            let sender;
            let receiver;


            // 18. Concurrency control

            for (const accountId of accountIds) {

                const isSender = accountId === fromAccount;

                const filter = isSender
                    ? {
                        _id: accountId,
                        accountNumber: senderAccountNumber,
                        user: userId,
                        accountType: {
                            $in: ["SAVINGS", "CURRENT"]
                        }
                    }
                    : {
                        _id: accountId,
                        accountNumber: receiverAccountNumber,
                        accountType: {
                            $in: ["SAVINGS", "CURRENT"]
                        }
                    };


                const account = await Account.findOneAndUpdate(
                    filter,
                    {
                        $inc: {
                            ledgerVersion: 1
                        }
                    },
                    {
                        session,
                        returnDocument: "after"
                    }
                );


                if (!account) {
                    throw new ApiError(
                        404,
                        isSender
                            ? "Sender account not found"
                            : "Receiver account not found"
                    );
                }


                if (isSender) {
                    sender = account;
                } else {
                    receiver = account;
                }

            }


            // 19. Check account status

            if (
                sender.status !== "ACTIVE" ||
                receiver.status !== "ACTIVE"
            ) {
                throw new ApiError(
                    403,
                    "Both accounts must be active"
                );
            }


            // 20. Check currency

            if (sender.currency !== receiver.currency) {
                throw new ApiError(
                    400,
                    "Sender and receiver currencies must match"
                );
            }


            // 21. Calculate sender balance

            const balance = await sender.getBalance(session);


            // 22. Validate calculated balance

            if (!Number.isSafeInteger(balance)) {
                throw new ApiError(
                    500,
                    "Unable to determine account balance"
                );
            }


            // 23. Check sufficient balance

            if (balance < amount) {
                throw new ApiError(
                    400,
                    "Insufficient balance"
                );
            }


            // 24. Create pending transaction

            transaction = new Transaction({
                fromAccount: sender._id,
                toAccount: receiver._id,
                amount,
                idempotencyKey: key,
                status: "PENDING"
            });


            await transaction.save({ session });


            // 25. Create debit ledger entry

            await Ledger.create(
                [
                    {
                        account: sender._id,
                        amount,
                        transaction: transaction._id,
                        type: "DEBIT"
                    }
                ],
                { session }
            );


            // 26. Create credit ledger entry

            await Ledger.create(
                [
                    {
                        account: receiver._id,
                        amount,
                        transaction: transaction._id,
                        type: "CREDIT"
                    }
                ],
                { session }
            );


            // 27. Complete transaction

            transaction.status = "COMPLETED";

            await transaction.save({ session });

        });

    } catch (error) {


        // 28. Handle simultaneous duplicate requests

        if (
            error.code === 11000 &&
            error.keyPattern?.idempotencyKey
        ) {

            const previousTransaction = await Transaction.findOne({
                idempotencyKey: key
            });


            if (!previousTransaction) {
                throw error;
            }


            transaction = validateExistingTransaction(
                previousTransaction,
                fromAccount,
                toAccount,
                amount
            );


            isReplay = true;

        } else {

            throw error;

        }

    } finally {

        // 29. Close MongoDB session

        await session.endSession();

    }


    // 30. Add transaction email notifications here
    // Only send notifications when isReplay is false


    // 31. Prepare response

    const statusCode = isReplay ? 200 : 201;

    const transactionDetails = getTransactionResponse(
        transaction,
        senderAccountNumber,
        receiverAccountNumber,
        senderAccount.currency
    );


    // 32. Return response

    return res.status(statusCode).json(
        new ApiResponse(
            statusCode,
            transactionDetails,
            isReplay
                ? "Transaction already processed"
                : "Money transferred successfully"
        )
    );

});



export const createInitialFundsTransaction = asyncHandler(async (req, res) => {
    const { toAccount, amount, idempotencyKey } = req.body || {};
    if (!toAccount || !amount || !idempotencyKey) {
        throw new ApiError(400, "All fields are required: Receiver account, amount and key");
    }

    if (!req.user?._id || req.user.systemUser !== true) {
        throw new ApiError(403, "Only system users can create initial funds")
    }

    if (typeof toAccount !== "string" || !mongoose.isObjectIdOrHexString(toAccount)) {
        throw new ApiError(400, "Invalid receiver account ID")
    }

    if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new ApiError(400, "Amount must be a positive integer");
    }

    if (
        typeof idempotencyKey !== "string" ||
        !idempotencyKey.trim() ||
        idempotencyKey.trim().length > 128
    ) {
        throw new ApiError(400, "A valid idempotency key is required")
    }

    const key = idempotencyKey.trim();

    //Find system user's funding account
    const systemAccounts = await Account.find({ user: req.user._id }).select("_id").limit(2);

    if (systemAccounts.length === 0) {
        throw new ApiError(404, "System account not found");
    }

    if (systemAccounts.length > 1) {
        throw new ApiError(409, "Multiple system accounts found. Configure a funding account")
    }

    const fromAccount = systemAccounts[0]._id;

    // Prevent self-transfer
    if (fromAccount.equals(toAccount)) {
        throw new ApiError(400, "Sender and receiver accounts cannot be same")
    }

    //check for previous request 
    const existingTransaction = await Transaction.findOne({ idempotencyKey: key });

    if (existingTransaction) {

        const transaction = validateExistingTransaction(
            existingTransaction,
            fromAccount,
            toAccount,
            amount
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                transaction,
                "Transaction already processed"
            )
        );
    }


    const session = await mongoose.startSession();

    let transaction;
    let isReplay = false;


    try {

        //Start transaction with automatic rollback
        await session.withTransaction(async () => {

            // Verify sender account
            const sender = await Account.findOne({
                _id: fromAccount,
                user: req.user._id
            }).session(session);


            if (!sender) {
                throw new ApiError(
                    404,
                    "System account not found"
                );
            }


            //Verify receiver account
            const receiver = await Account.findById(
                toAccount
            ).session(session);


            if (!receiver) {
                throw new ApiError(
                    404,
                    "Receiver account not found"
                );
            }


            // Check account status
            if (
                sender.status !== "ACTIVE" ||
                receiver.status !== "ACTIVE"
            ) {
                throw new ApiError(403, "Both accounts must be active");
            }


            //  Check currency
            if (sender.currency !== receiver.currency) {
                throw new ApiError(
                    400,
                    "Account currencies must match"
                );
            }


            // Create pending transaction
            transaction = new Transaction({
                fromAccount: sender._id,
                toAccount: receiver._id,
                amount,
                idempotencyKey: key,
                status: "PENDING"
            });


            await transaction.save({ session });


            // Create debit ledger entry
            await Ledger.create(
                [
                    {
                        account: sender._id,
                        amount,
                        transaction: transaction._id,
                        type: "DEBIT"
                    }
                ],
                { session }
            );


            // Create credit ledger entry
            await Ledger.create(
                [
                    {
                        account: receiver._id,
                        amount,
                        transaction: transaction._id,
                        type: "CREDIT"
                    }
                ],
                { session }
            );


            //  Complete transaction
            transaction.status = "COMPLETED";

            await transaction.save({ session });

        });

    } catch (error) {

        // Handle simultaneous duplicate requests
        if (
            error.code === 11000 &&
            error.keyPattern?.idempotencyKey
        ) {

            const previousTransaction =
                await Transaction.findOne({
                    idempotencyKey: key
                });


            if (!previousTransaction) {
                throw error;
            }


            transaction = validateExistingTransaction(
                previousTransaction,
                fromAccount,
                toAccount,
                amount
            );

            isReplay = true;

        } else {

            throw error;

        }

    } finally {


        await session.endSession();

    }



    if (!isReplay) notifyTransfer(transaction, true);
    const statusCode = isReplay ? 200 : 201;

    return res.status(statusCode).json(
        new ApiResponse(
            statusCode,
            transaction,
            isReplay
                ? "Transaction already processed"
                : "Initial funds transaction completed successfully"
        )
    );

}
);


