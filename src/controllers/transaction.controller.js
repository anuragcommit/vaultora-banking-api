import mongoose from "mongoose";
import { Transaction } from "../models/transaction.model.js";
import { Ledger } from "../models/ledger.model.js";
import { Account } from "../models/account.model.js";
import { asyncHandler } from "../utils/asynchandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";



export const createTransaction = asyncHandler(async (req, res) => {

});


// Validate a previously processed transaction

const validateExistingTransaction = (transaction, fromAccount, toAccount, amount) => {
    const isSameTransaction =
        transaction.fromAccount.equals(fromAccount) &&
        transaction.toAccount.equals(toAccount) &&
        transaction.amount === amount;

    if (!isSameTransaction) {
        throw new ApiError(409, "Idempotency key already used with different transaction details")
    }

    if (transaction.status !== "COMPLETED") {
        throw new ApiError(409, `Transaction is already ${transaction.status}`);
    }

    return transaction;
}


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


