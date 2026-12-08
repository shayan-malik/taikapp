import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  from: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  to: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  message: {
    type: String,
    trim: true,
    default: "",
  },
  file: {
    type: String,
    default: "",
  },
  fileType: {
    type: String,
    enum: ["image", "video", "document", ""],
    default: "",
  },
  fileName: {
    type: String,
    default: "",
    
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  read: { type: Boolean, default: false },
});

// A message must have text or a file (or both)
messageSchema.pre("validate", async function () {
  if (!this.message && !this.file) {
    throw new Error("Message must contain text or a file");
  }
});

// Makes conversation search faster
messageSchema.index({ from: 1, to: 1, createdAt: 1 });

const Message = mongoose.model("Message", messageSchema);

export default Message;