import User from '../models/users.model.js'
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { asyncHandler } from '../utils/asynchandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';


const registerUser = asyncHandler(async (req, res) => {

    const { name, email, password } = req.body;
    if (!name.trim() || !email.trim() || !password) {
        throw new ApiError(400, "All fields are required");
    }

    if (password.length < 6) {
        throw new ApiError(400, "Password must be atleast 6 characters long")
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUesr = await User.findOne({ email: normalizedEmail });
    if (existingUesr) {
        throw new ApiError(409, "Email is already registered");
    }

    const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password,
    });

    const createdUser = {
        userId: user._id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
    };

    return res
        .status(201)
        .json(new ApiResponse(
            201,
            createdUser,
            "User registered successfully"
        ));


});



export { registerUser }
