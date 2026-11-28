import express from "express";
import mongoose from "mongoose";
import { User } from "../model.js";
import isAuthenticated from "../middleware/auth.middleware.js";

const router = express.Router();

// GET /api/v1/users  (all users except the logged-in user)
router.get("/users", isAuthenticated, async (req, res, next) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } })
      .select("firstName lastName email createdAt")
      .sort({ firstName: 1 });

    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/user-detail/:id
router.get("/user-detail/:id", isAuthenticated, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user id",
      });
    }

    const user = await User.findById(id).select(
      "firstName lastName email createdAt"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
});

export default router;