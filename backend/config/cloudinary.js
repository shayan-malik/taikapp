import "dotenv/config";
import fs from "fs";
import { v2 as cloudinary } from "cloudinary";
import { getFileType } from "../middleware/upload.middleware.js";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Uploads a multer file to Cloudinary and always deletes the temp file
export const uploadToCloudinary = async (file) => {
  try {
    const result = await cloudinary.uploader.upload(file.path, {
      resource_type: "auto",
      folder: "chat-app",
      use_filename: true,
      unique_filename: true,
    });

    return {
      url: result.secure_url,
      fileType: getFileType(file.mimetype),
      fileName: file.originalname,
    };
  } catch (error) {
    const err = new Error(`File upload failed: ${error.message}`);
    err.statusCode = 502;
    throw err;
  } finally {
    // Delete the temp file whether the upload worked or not
    await fs.promises.unlink(file.path).catch(() => {});
  }
};

export default cloudinary;