import jwt from "jsonwebtoken";
import { User } from "../model.js";
import { cookieOptions } from "../config/token.js";

const isAuthenticated = async (req, res, next) => {
  try {
    // 1. Read the token from the cookie
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please login to access this resource",
      });
    }

    // 2. Verify the token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      // Bad or expired token: remove it from the browser
      res.clearCookie("token", cookieOptions);

      if (err.name === "TokenExpiredError") {
        return res.status(401).json({
          success: false,
          message: "Session expired. Please login again",
        });
      }

      return res.status(401).json({
        success: false,
        message: "Invalid token. Please login again",
      });
    }

    // 3. Check that the user still exists in the database
    const user = await User.findById(decoded.id);

    if (!user) {
      res.clearCookie("token", cookieOptions);
      return res.status(401).json({
        success: false,
        message: "User no longer exists. Please login again",
      });
    }

    // 4. Attach the user to the request and continue
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export default isAuthenticated;