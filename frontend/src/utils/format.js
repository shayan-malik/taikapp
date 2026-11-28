export const formatTime = (date) =>
  new Date(date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const dayKey = (date) => new Date(date).toDateString();

export const isSameDay = (a, b) => dayKey(a) === dayKey(b);

export const formatDay = (date) => {
  const d = new Date(date);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (isSameDay(d, today)) return "Today";
  if (isSameDay(d, yesterday)) return "Yesterday";
  return d.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
};

export const getInitials = (user) =>
  `${user?.firstName?.[0] || ""}${user?.lastName?.[0] || ""}`.toUpperCase();

export const getFullName = (user) =>
  `${user?.firstName || ""} ${user?.lastName || ""}`.trim();

// Forces the browser to download the file (Cloudinary fl_attachment flag)
export const getDownloadUrl = (url) =>
  url.includes("/upload/") ? url.replace("/upload/", "/upload/fl_attachment/") : url;