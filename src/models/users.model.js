import mongoose from "mongoose";
import bcrypt from 'bcrypt';


const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        trim: true,
    },
    email:{
        type: String,
        required: [true, "Email is required"],
        trim: true,
        lowercase: true,
        unique: [true, "Email already in use"],
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address']
    },
    password: {
        type: String,
        required: [true, "Password is required"],
        minlength: [6, "minimum 6 characters required"],
        select: false,
    },
    systemUser: {
        type: Boolean,
        immutable: true,
        default: false,
        select: false,
    },
}, {timestamps: true});


userSchema.pre("save", async function(next) {
    if(!this.isModified("password")){
        return next()
    }

    const hashedPassword = await bcrypt.hash(this.password, 10);
    this.password = hashedPassword;

    return;
});


userSchema.methods.comparePassword = async function (password) {

    return await bcrypt.compare(password, this.password)
}


const User = mongoose.model("User", userSchema);


export  {User};