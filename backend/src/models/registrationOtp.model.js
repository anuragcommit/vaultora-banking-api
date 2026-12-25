import mongoose from 'mongoose';

const schema = new mongoose.Schema({
    _id: String, // normalized email
    digest: { type: Buffer, required: true },
    attempts: Number,
    resendAt: Date,
    expiresAt: { type: Date, expires: 0 }
});

export const RegistrationOtp = mongoose.model('RegistrationOtp', schema);
