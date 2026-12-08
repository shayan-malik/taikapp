// Text shown under the user's name in the sidebar
export const getPreview = (last, meId) => {
  if (!last) return "";
  const prefix = String(last.from) === String(meId) ? "You: " : "";

  if (last.message) return prefix + last.message;
  if (last.fileType === "image") return prefix + "📷 Photo";
  if (last.fileType === "video") return prefix + "🎥 Video";
  if (last.fileType === "document") return prefix + "📄 " + (last.fileName || "Document");
  return prefix + "Attachment";
};

// Today: time (10:45 AM), otherwise: date (12 Mar)
export const formatListTime = (date) => {
  if (!date) return "";
  const d = new Date(date);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { day: "numeric", month: "short" });
};