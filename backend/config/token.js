import jwt from "jsonwebtoken";

// Creates a signed JWT that contains the user's id
export const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

// Base cookie settings (used for both setting and clearing the cookie)
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

// How long the cookie lives in the browser (in milliseconds)
export const cookieMaxAge =
  Number(process.env.COOKIE_EXPIRES_DAYS || 7) * 24 * 60 * 60 * 1000;