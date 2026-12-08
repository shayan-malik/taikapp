import express from "express";
import fs from "fs";
import mongoose from "mongoose";
import { User, Message } from "../model.js";
import isAuthenticated from "../middleware/auth.middleware.js";
import { handleUpload } from "../middleware/upload.middleware.js";
import { uploadToCloudinary } from "../config/cloudinary.js";
import Message from "../models/message.model.js";

const router = express.Router();

const MAX_MESSAGE_LENGTH = 5000;

// Deletes temp files when we reject a request before uploading to Cloudinary
const removeTempFiles = async (files = []) => {
  await Promise.all(
    files.map((f) => fs.promises.unlink(f.path).catch(() => {}))
  );
};

// POST /api/v1/chat/:id  (:id = receiver id)
router.post("/chat/:id", isAuthenticated, handleUpload, async (req, res, next) => {
  try {
    const receiverId = req.params.id;
    const senderId = req.user._id;
    const files = req.files || [];
    const text = String(req.body?.message || "").trim();

    if (!mongoose.isValidObjectId(receiverId)) {
      await removeTempFiles(files);
      return res.status(400).json({ success: false, message: "Invalid receiver id" });
    }

    if (String(senderId) === String(receiverId)) {
      await removeTempFiles(files);
      return res
        .status(400)
        .json({ success: false, message: "You cannot send a message to yourself" });
    }

    const receiver = await User.findById(receiverId).select("_id");
    if (!receiver) {
      await removeTempFiles(files);
      return res.status(404).json({ success: false, message: "Receiver not found" });
    }

    if (!text && files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Message text or a file is required",
      });
    }

    if (text.length > MAX_MESSAGE_LENGTH) {
      await removeTempFiles(files);
      return res.status(400).json({
        success: false,
        message: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`,
      });
    }

    let fileData = { url: "", fileType: "", fileName: "" };
    if (files.length > 0) {
      fileData = await uploadToCloudinary(files[0]);
    }

    const created = await Message.create({
      from: senderId,
      to: receiverId,
      message: text,
      file: fileData.url,
      fileType: fileData.fileType,
      fileName: fileData.fileName,
    });

    const message = await Message.findById(created._id)
      .populate("from", "firstName lastName email")
      .populate("to", "firstName lastName email");

    // Emit through Socket.IO (works after Step 14, skipped until then)
    const io = req.app.get("io");
    if (io) {
      io.to(String(receiverId)).emit("new-message", message);
    }

    res.status(201).json({
      success: true,
      message: "Message sent",
      data: message,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/conversation/:id  (:id = the other user's id)
router.get("/conversation/:id", isAuthenticated, async (req, res, next) => {
  try {
    const otherUserId = req.params.id;
    const myId = req.user._id;

    if (!mongoose.isValidObjectId(otherUserId)) {
      return res.status(400).json({ success: false, message: "Invalid user id" });
    }

    const otherUser = await User.findById(otherUserId).select("_id");
    if (!otherUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const messages = await Message.find({
      $or: [
        { from: myId, to: otherUserId },
        { from: otherUserId, to: myId },
      ],
    })
      .sort({ createdAt: 1 })
      .populate("from", "firstName lastName email")
      .populate("to", "firstName lastName email");

    res.status(200).json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (error) {
    next(error);
  }
});

// Last message + unread count for every chat of the logged-in user
router.get("/conversations/summary", isAuthenticated, async (req, res, next) => {
  try {
    const me = new mongoose.Types.ObjectId(req.user._id);

    const lastMessages = await Message.aggregate([
      { $match: { $or: [{ from: me }, { to: me }] } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: { $cond: [{ $eq: ["$from", me] }, "$to", "$from"] },
          last: { $first: "$$ROOT" },
        },
      },
    ]);

    const unreadCounts = await Message.aggregate([
      { $match: { to: me, read: false } },
      { $group: { _id: "$from", count: { $sum: 1 } } },
    ]);

    const summary = {};
    for (const item of lastMessages) {
      summary[String(item._id)] = {
        last: {
          message: item.last.message || "",
          fileType: item.last.fileType || "",
          fileName: item.last.fileName || "",
          from: String(item.last.from),
          createdAt: item.last.createdAt,
        },
        unread: 0,
      };
    }
    for (const item of unreadCounts) {
      const key = String(item._id);
      if (!summary[key]) summary[key] = { last: null, unread: 0 };
      summary[key].unread = item.count;
    }

    res.json({ success: true, summary });
  } catch (err) {
    next(err);
  }
});

// Mark all messages from user :id as read
router.patch("/read/:id", isAuthenticated, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid user id" });
    }
    await Message.updateMany(
      { from: req.params.id, to: req.user._id, read: false },
      { $set: { read: true } }
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;