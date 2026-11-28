import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.join(__dirname, "..", "upload");

// Make sure the upload folder exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = {
  image: ["image/jpeg", "image/png", "image/gif", "image/webp"],
  video: ["video/mp4", "video/webm", "video/quicktime"],
  document: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/plain",
  ],
};

// Returns "image", "video", "document" or "" for a mimetype
export const getFileType = (mimetype) => {
  for (const [type, list] of Object.entries(ALLOWED_MIME_TYPES)) {
    if (list.includes(mimetype)) return type;
  }
  return "";
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const baseName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 40);
    cb(null, `${Date.now()}-${baseName}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (getFileType(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error(
      "File type not allowed. Only images, videos and documents (pdf, doc, docx, xls, xlsx, ppt, pptx, txt) are supported"
    );
    error.statusCode = 400;
    cb(error);
  }
};

const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },
});

// Wrapper: runs uploadMiddleware.any() and returns clean JSON errors
export const handleUpload = (req, res, next) => {
  uploadMiddleware.any()(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      let message = err.message;

      if (err.code === "LIMIT_FILE_SIZE") {
        message = `File is too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)} MB`;
      } else if (err.code === "LIMIT_FILE_COUNT") {
        message = "Only one file can be sent at a time";
      }

      return res.status(400).json({ success: false, message });
    }

    return next(err);
  });
};

export default uploadMiddleware;