import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import api, { getErrorMessage } from "../services/api";
import socket from "../services/socket";
import Avatar from "./Avatar";
import Loader from "./Loader";
import MessageBubble from "./MessageBubble";
import {
  BackIcon,
  PaperclipIcon,
  SendIcon,
  CloseIcon,
  FileIcon,
} from "./Icons";
import { formatDay, getFullName, isSameDay } from "../utils/format";
import {
  ACCEPT,
  formatFileSize,
  getFileKind,
  validateFile,
} from "../utils/files";

const MAX_MESSAGE_LENGTH = 5000;

// Adds a message only if it is not already in the list
const addUnique = (list, msg) =>
  list.some((m) => m._id === msg._id) ? list : [...list, msg];

  const ChatWindow = ({ user, me, onBack, isOnline = false, onMessageSent }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [typingId, setTypingId] = useState(null);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingRef = useRef(false);
const lastTypingEmitRef = useRef(0);
const typingTimerRef = useRef(null);

  // Load the old conversation from the backend
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    api
      .get(`/conversation/${user._id}`)
      .then((res) => {
        if (!active) return;
        const old = res.data.messages;
        const ids = new Set(old.map((m) => m._id));
        setMessages((prev) => [...old, ...prev.filter((m) => !ids.has(m._id))]);
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [user._id, reloadKey]);

  // Receive live messages from the selected user
  useEffect(() => {
    const handleNewMessage = (msg) => {
      if (msg.from?._id === user._id) {
        setMessages((prev) => addUnique(prev, msg));
      }
    };

    socket.on("new-message", handleNewMessage);
    return () => {
      socket.off("new-message", handleNewMessage);
    };
  }, [user._id]);

  // Always scroll to the latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages, loading]);

  // Create a local preview for the selected file (images and videos)
  const previewUrl = useMemo(() => {
    if (!file || getFileKind(file.type) === "document") return "";
    return URL.createObjectURL(file);
  }, [file]);

  // Free the preview memory when the file changes or the component unmounts
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

// Tell the other user that we stopped typing
const stopTyping = useCallback(() => {
  clearTimeout(typingTimerRef.current);
  if (typingRef.current) {
    socket.emit("stop-typing", { to: user._id });
    typingRef.current = false;
  }
}, [user._id]);

// Stop typing when the chat changes or the component unmounts
useEffect(() => {
  return () => stopTyping();
}, [stopTyping]);

// Receive typing events from the other user
useEffect(() => {
  let timer;

  const onTyping = (fromId) => {
    setTypingId(String(fromId));
    clearTimeout(timer);
    // Safety: auto-hide if "stop-typing" never arrives
    timer = setTimeout(() => setTypingId(null), 4000);
  };

  const onStop = (fromId) => {
    setTypingId((prev) => (prev === String(fromId) ? null : prev));
  };

  socket.on("typing", onTyping);
  socket.on("stop-typing", onStop);

  return () => {
    clearTimeout(timer);
    socket.off("typing", onTyping);
    socket.off("stop-typing", onStop);
  };
}, []);

const isTyping = typingId === String(user._id);

// Called on every keystroke
const handleTextChange = (e) => {
  const value = e.target.value;
  setText(value);

  if (!value.trim()) {
    stopTyping();
    return;
  }

  const now = Date.now();
  if (!typingRef.current || now - lastTypingEmitRef.current > 2000) {
    socket.emit("typing", { to: user._id });
    lastTypingEmitRef.current = now;
    typingRef.current = true;
  }

  clearTimeout(typingTimerRef.current);
  typingTimerRef.current = setTimeout(stopTyping, 2000);
};

  const clearFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;

    const validationError = validateFile(picked);
    if (validationError) {
      setSendError(validationError);
      e.target.value = "";
      return;
    }

    setSendError("");
    setFile(picked);
    inputRef.current?.focus();
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if ((!trimmed && !file) || sending) return;
    stopTyping();

    setSending(true);
    setSendError("");
    setProgress(0);

    try {
      const formData = new FormData();
      if (trimmed) formData.append("message", trimmed);
      if (file) formData.append("file", file);

      const res = await api.post(`/chat/${user._id}`, formData, {
        onUploadProgress: (event) => {
          if (event.total) {
            setProgress(Math.round((event.loaded * 100) / event.total));
          }
        },
      });

      setMessages((prev) => addUnique(prev, res.data.data));
      onMessageSent?.(user._id, res.data.data);
      setText("");
      clearFile();
    } catch (err) {
      setSendError(getErrorMessage(err));
    } finally {
      setSending(false);
      setProgress(0);
      inputRef.current?.focus();
    }
  };

  const fileKind = file ? getFileKind(file.type) : "";
  const canSend = (text.trim() || file) && !sending && !loading && !error;

  return (
    <section className="chat-window">
      <header className="chat-header">
        <button className="icon-btn back-btn" onClick={onBack} title="Back">
          <BackIcon />
        </button>
        <div className="avatar-wrap">
          <Avatar user={user} size={44} />
          {isOnline && <span className="status-dot" />}
        </div>
        <div className="user-info">
          <span className="user-name">{getFullName(user)}</span>
          {/* NEW: online / offline status */}
          <span className={`user-status ${isTyping ? "typing" : isOnline ? "on" : ""}`}>
  {isTyping ? "typing..." : isOnline ? "Online" : "Offline"}
</span>
        </div>
      </header>

      <div className="messages-area">
        {loading && <Loader />}

        {!loading && error && (
          <div className="state-box">
            <p className="state-error">{error}</p>
            <button
              className="btn-primary small"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && messages.length === 0 && (
          <p className="state-text">
            No messages yet. Say hello to {user.firstName} 👋
          </p>
        )}

        {!loading &&
          !error &&
          messages.map((msg, i) => {
            const showDay =
              i === 0 || !isSameDay(messages[i - 1].createdAt, msg.createdAt);
            return (
              <Fragment key={msg._id}>
                {showDay && (
                  <div className="day-separator">
                    <span>{formatDay(msg.createdAt)}</span>
                  </div>
                )}
                <MessageBubble msg={msg} isMine={msg.from._id === me._id} />
              </Fragment>
            );
          })}

        <div ref={bottomRef} />
      </div>

      {sendError && <div className="send-error">{sendError}</div>}

      {file && (
        <div className="attachment-preview">
          <div className="attachment-thumb">
            {fileKind === "image" && previewUrl && (
              <img src={previewUrl} alt="preview" />
            )}
            {fileKind === "video" && previewUrl && (
              <video src={previewUrl} muted />
            )}
            {fileKind === "document" && <FileIcon width={30} height={30} />}
          </div>

          <div className="attachment-info">
            <span className="attachment-name">{file.name}</span>
            <span className="attachment-size">
              {formatFileSize(file.size)}
              {sending &&
                (progress < 100
                  ? ` • Uploading ${progress}%`
                  : " • Processing...")}
            </span>
            {sending && (
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={clearFile}
            disabled={sending}
            title="Remove file"
          >
            <CloseIcon />
          </button>
        </div>
      )}

      <form className="chat-input-bar" onSubmit={handleSend}>
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT}
          onChange={handleFileChange}
          hidden
        />
        <button
          type="button"
          className="icon-btn"
          onClick={() => fileInputRef.current?.click()}
          disabled={sending || loading || !!error}
          title="Attach file"
        >
          <PaperclipIcon />
        </button>
        <input
          ref={inputRef}
          className="chat-input"
          placeholder={
            file ? "Add a caption (optional)..." : "Type a message..."
          }
          value={text}
          onChange={handleTextChange}
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={loading || !!error}
          autoFocus
        />
        <button
          type="submit"
          className="send-btn"
          disabled={!canSend}
          title="Send"
        >
          {sending ? <span className="spinner-small" /> : <SendIcon />}
        </button>
      </form>
    </section>
  );
};

export default ChatWindow;
