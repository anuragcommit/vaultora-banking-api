import { User } from '../models/users.model.js'
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { asyncHandler } from '../utils/asynchandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { sendRegistrationEmail } from '../services/email.service.js';
import { getLoginDetails } from '../utils/getLoginDetails.js';
import { sendLoginEmail } from '../services/email.service.js';


const registerUser = asyncHandler(async (req, res) => {

    const { name, email, password } = req.body;
    if (!name || !email || !password) {
        throw new ApiError(400, "Name, Email and Password, all fields are required");
    }

    if (password.length < 6) {
        throw new ApiError(400, "Password must be atleast 6 characters long")
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedName = name.toLowerCase().trim();

    const existingUesr = await User.findOne({ email: normalizedEmail });
    if (existingUesr) {
        throw new ApiError(409, "Email is already registered");
    }

    const user = await User.create({
        name: normalizedName,
        email: normalizedEmail,
        password,
    });


    sendRegistrationEmail(user.name, user.email)
        .catch((error) => {
            console.error("Registration email failed:", error.message);
        });

    const createdUser = {
        userId: user._id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };

    return res
        .status(201)
        .json(new ApiResponse(
            201,
            createdUser,
            "User registered successfully"
        ));


});


const loginUser = asyncHandler(async (req, res) => {

    const { email, password } = req.body;
    if (!email || !password) {
        throw new ApiError(400, "Email and Password is required");
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
        throw new ApiError(401, "Invalid credentials");
    }

    const isPasswordValid = await user.comparePassword(password)
    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid credentials")
    }

    const loggedInUser = {
        userId: user._id,
        email: user.email,
        name: user.name,
    }

    const token = jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
    )

    const options = {
        httpOnly: true,
        secured: false,
        sameSite: 'strict'
    }

    const loginDetails = getLoginDetails(req);

    sendLoginEmail(user.name, user.email, loginDetails)
        .catch((error) => {
            console.error("Login email failed:", error.message);
        });

    return res
        .status(200)
        .cookie("token", token, options)
        .json(new ApiResponse(
            200,
            loggedInUser,
            "User logged in successfully"
        ));


});



export {
    registerUser,
    loginUser,
}
