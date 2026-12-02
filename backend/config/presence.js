// Tracks which users are online. A user can have many tabs/devices open,
// so we count sockets per user.
const onlineUsers = new Map(); // userId -> socket count

export const addOnline = (userId) => {
  const id = String(userId);
  const count = onlineUsers.get(id) || 0;
  onlineUsers.set(id, count + 1);
  return count === 0; // true if user just came online
};

export const removeOnline = (userId) => {
  const id = String(userId);
  const count = onlineUsers.get(id) || 0;
  if (count <= 1) {
    onlineUsers.delete(id);
    return true; // true if user just went offline
  }
  onlineUsers.set(id, count - 1);
  return false;
};

export const getOnlineIds = () => [...onlineUsers.keys()];