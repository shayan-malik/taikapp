export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB (same as backend)

const ALLOWED_TYPES = {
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

// Used in <input accept="...">
export const ACCEPT = Object.values(ALLOWED_TYPES).flat().join(",");

export const getFileKind = (mimetype) => {
  for (const [kind, list] of Object.entries(ALLOWED_TYPES)) {
    if (list.includes(mimetype)) return kind;
  }
  return "";
};

// Returns an error message, or "" if the file is fine
export const validateFile = (file) => {
  if (!getFileKind(file.type)) {
    return "File type not allowed. Only images, videos and documents (pdf, doc, docx, xls, xlsx, ppt, pptx, txt) are supported";
  }
  if (file.size > MAX_FILE_SIZE) {
    return `File is too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)} MB`;
  }
  if (file.size === 0) {
    return "File is empty";
  }
  return "";
};

export const formatFileSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};