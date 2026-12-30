import "dotenv/config";
import cookieParser from 'cookie-parser';
import express from 'express';
import userRouter from './routes/user.routes.js';
import accountRouter from './routes/account.routes.js'
import helmet from 'helmet';
import  {rateLimit}  from 'express-rate-limit';
import { ApiError } from './utils/ApiError.js';
import { errorHandler } from './middleware/error.middleware.js';
import transactionRouter from './routes/transaction.routes.js'
import profileRouter from './routes/profile.routes.js'
import favouriteRouter from './routes/favourite.routes.js'
import notificationRouter from "./routes/notification.routes.js";
import notificationPreferenceRouter from "./routes/notificationPreference.routes.js";
import cors from 'cors';

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));


app.use(helmet());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, try again later." },
});
app.use("/api", limiter);


app.use(express.json());
app.use(cookieParser());



app.use("/api/users", userRouter)
app.use("/api/accounts", accountRouter);
app.use("/api/transactions", transactionRouter);
app.use("/api/favourites", favouriteRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/notification-preferences", notificationPreferenceRouter);
app.use('/api/profile', profileRouter)



app.use(errorHandler);
export default app;