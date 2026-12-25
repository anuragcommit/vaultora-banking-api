import {Account} from '../models/account.model.js'
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asynchandler.js'


const createAccount = asyncHandler( async( req, res) => {
    const userId = req.user.userId;

    const account = await Account.create({
        user: userId
    });

    return res
    .status(201)
    .json(new ApiResponse(
        201,
        account,
        "Account created successfully"
    ));
});


export {
    createAccount
}