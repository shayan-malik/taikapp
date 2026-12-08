import { useCallback, useEffect, useRef, useState } from "react";
import api from "../services/api";
import socket from "../services/socket";

// Converts a message object (from API/socket) into the small "last" shape
const toLast = (msg) => ({
  message: msg.message || "",
  fileType: msg.fileType || "",
  fileName: msg.fileName || "",
  from: String(msg.from?._id || msg.from),
  createdAt: msg.createdAt,
});

const useChatSummary = (selectedId) => {
  const [summary, setSummary] = useState({});
  const selectedRef = useRef(selectedId);

  useEffect(() => {
    selectedRef.current = selectedId;
  }, [selectedId]);

  // Load summary once, and again whenever the socket reconnects
  useEffect(() => {
    const load = () =>
      api
        .get("/conversations/summary")
        .then((res) => setSummary(res.data.summary || {}))
        .catch(() => {});

    load();
    socket.on("connect", load);
    return () => socket.off("connect", load);
  }, []);

  // New message from someone: update last message and unread count
  useEffect(() => {
    const onNew = (msg) => {
      const fromId = String(msg.from?._id || msg.from);
      const isOpen = selectedRef.current === fromId;

      if (isOpen) api.patch(`/read/${fromId}`).catch(() => {});

      setSummary((prev) => ({
        ...prev,
        [fromId]: {
          last: toLast(msg),
          unread: isOpen ? 0 : (prev[fromId]?.unread || 0) + 1,
        },
      }));
    };

    socket.on("new-message", onNew);
    return () => socket.off("new-message", onNew);
  }, []);

  // When a chat is opened: mark it as read
  useEffect(() => {
    if (!selectedId) return;
    api
      .patch(`/read/${selectedId}`)
      .then(() =>
        setSummary((prev) =>
          prev[selectedId] ? { ...prev, [selectedId]: { ...prev[selectedId], unread: 0 } } : prev
        )
      )
      .catch(() => {});
  }, [selectedId]);

  // Called after I send a message
  const updateLast = useCallback((userId, msg) => {
    const id = String(userId);
    setSummary((prev) => ({
      ...prev,
      [id]: { last: toLast(msg), unread: prev[id]?.unread || 0 },
    }));
  }, []);

  return { summary, updateLast };
};

export default useChatSummary;