export const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/"
};

export const loginCookieOptions = {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000
};
