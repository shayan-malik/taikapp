import { useCallback, useEffect, useState } from "react";
import api, { getErrorMessage } from "../services/api";
import socket from "../services/socket";
import { useAuth } from "../context/AuthContext";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import { LogoIcon } from "../components/Logo";
import useChatSummary from "../hooks/useChatSummary";
import "./Chat.css";

const Chat = () => {
  const { user, logout } = useAuth();
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const { summary, updateLast } = useChatSummary(selectedUser?._id);
  const [onlineIds, setOnlineIds] = useState([]);

  // Connect the socket when the chat page opens, disconnect when it closes
  useEffect(() => {
    const handleConnectError = (err) => {
      console.error("Socket connection error:", err.message);
    };

    socket.on("connect_error", handleConnectError);
    socket.connect();

    return () => {
      socket.off("connect_error", handleConnectError);
      socket.disconnect();
    };
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    setUsersError("");
    try {
      const res = await api.get("/users");
      setUsers(res.data.users);
    } catch (err) {
      setUsersError(getErrorMessage(err));
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
  fetchUsers();
}, [fetchUsers]);

  useEffect(() => {
  const onList = (ids) => setOnlineIds(ids.map(String));
  const onOnline = (id) => setOnlineIds((p) => (p.includes(id) ? p : [...p, id]));
  const onOffline = (id) => setOnlineIds((p) => p.filter((x) => x !== id));

  socket.on("online-users", onList);
  socket.on("user-online", onOnline);
  socket.on("user-offline", onOffline);

  return () => {
    socket.off("online-users", onList);
    socket.off("user-online", onOnline);
    socket.off("user-offline", onOffline);
  };
}, []);

  return (
    <div className={`chat-layout ${selectedUser ? "has-selection" : ""}`}>
      <Sidebar
        users={users}
        loading={loadingUsers}
        error={usersError}
        onRetry={fetchUsers}
        selectedId={selectedUser?._id}
        onSelect={setSelectedUser}
        currentUser={user}
        onLogout={logout}
        onlineIds={onlineIds}
        summary={summary}
      />

      {selectedUser ? (
        <ChatWindow
          key={selectedUser._id}
          user={selectedUser}
          me={user}
          onBack={() => setSelectedUser(null)}
          isOnline={onlineIds.includes(String(selectedUser?._id))}
          onMessageSent={updateLast}
        />
      ) : (
        <section className="chat-empty">
          <LogoIcon size={90} />
          <h2>
            Welcome to <span className="brand-dark">Taik</span>
            <span className="brand-green">App</span>
          </h2>
          <p>Select a chat from the left to start messaging</p>
          <p className="chat-empty-tagline">Stay Connected Always ♡</p>
        </section>
      )}
    </div>
  );
};

export default Chat;