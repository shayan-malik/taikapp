import { getInitials } from "../utils/format";

const COLORS = ["#0a7a47", "#12a05c", "#0b5d3b", "#1b8f6a", "#2e9e5b", "#0f6b4f"];

const pickColor = (id = "") => {
  let sum = 0;
  for (const ch of String(id)) sum += ch.charCodeAt(0);
  return COLORS[sum % COLORS.length];
};

const Avatar = ({ user, size = 46 }) => (
  <div
    className="avatar"
    style={{
      width: size,
      height: size,
      fontSize: size * 0.38,
      background: pickColor(user?._id),
    }}
  >
    {getInitials(user)}
  </div>
);

export default Avatar;