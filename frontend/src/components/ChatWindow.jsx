import { Fragment, useEffect, useRef, useState } from "react";
import api, { getErrorMessage } from "../services/api";
import socket from "../services/socket";
import Avatar from "./Avatar";
import Loader from "./Loader";
import MessageBubble from "./MessageBubble";
import { BackIcon, PaperclipIcon, SendIcon, CloseIcon, FileIcon } from "./Icons";
import { formatDay, getFullName, isSameDay } from "../utils/format";
import { ACCEPT, formatFileSize, getFileKind, validateFile } from "../utils/files";


const MAX_MESSAGE_LENGTH = 5000;


// Adds a message only if it is not already in the list
const addUnique = (list, msg) =>
  list.some((m) => m._id === msg._id) ? list : [...list, msg];


const ChatWindow = ({ user, me, onBack, isOnline = false }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);


  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");


  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [progress, setProgress] = useState(0);


  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);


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
  useEffect(() => {
    if (!file || getFileKind(file.type) === "document") {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);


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
          <span className={`user-status ${isOnline ? "on" : ""}`}>
            {isOnline ? "Online" : "Offline"}
          </span>
        </div>
      </header>


      <div className="messages-area">
        {loading && <Loader />}


        {!loading && error && (
          <div className="state-box">
            <p className="state-error">{error}</p>
            <button className="btn-primary small" onClick={() => setReloadKey((k) => k + 1)}>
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
            const showDay = i === 0 || !isSameDay(messages[i - 1].createdAt, msg.createdAt);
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
            {fileKind === "image" && previewUrl && <img src={previewUrl} alt="preview" />}
            {fileKind === "video" && previewUrl && <video src={previewUrl} muted />}
            {fileKind === "document" && <FileIcon width={30} height={30} />}
          </div>


          <div className="attachment-info">
            <span className="attachment-name">{file.name}</span>
            <span className="attachment-size">
              {formatFileSize(file.size)}
              {sending && (progress < 100 ? ` • Uploading ${progress}%` : " • Processing...")}
            </span>
            {sending && (
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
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
          placeholder={file ? "Add a caption (optional)..." : "Type a message..."}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={loading || !!error}
          autoFocus
        />
        <button type="submit" className="send-btn" disabled={!canSend} title="Send">
          {sending ? <span className="spinner-small" /> : <SendIcon />}
        </button>
      </form>
    </section>
  );
};


export default ChatWindow;