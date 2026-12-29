import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {

    const statusCode =
      error.statusCode ||
      (error instanceof mongoose.Error.ValidationError ||
        error instanceof mongoose.Error.CastError
        ? 400
        : 500
      );

    const message = statusCode >= 500 ? "Internal server error" : error.message;

    error = new ApiError(
      statusCode,
      message,
      statusCode >= 500 ? [] : error?.errors || [],
      statusCode >= 500 ? undefined : err.stack
    );
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "Field";
    error = new ApiError(409, `${field} already exists`);
  }

  if (err.name === "JsonWebTokenError") {
    error = new ApiError(401, "Invalid authentication token");
  }

  if (err.name === "TokenExpiredError") {
    error = new ApiError(401, "Authentication token has expired");
  }

  const response = {
    statusCode: error.statusCode,
    message: error.message,
    success: false,
    errors: error.errors,
    ...(process.env.NODE_ENV === "development" ? { stack: error.stack } : {}),
  };

  return res.status(error.statusCode).json(response);
}

export { errorHandler }