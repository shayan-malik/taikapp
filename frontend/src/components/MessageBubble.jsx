import { FileIcon } from "./Icons";
import { formatTime, getDownloadUrl } from "../utils/format";

const MessageBubble = ({ msg, isMine }) => (
  <div className={`msg-row ${isMine ? "mine" : "theirs"}`}>
    <div className={`bubble ${isMine ? "bubble-mine" : "bubble-theirs"}`}>
      {msg.file && msg.fileType === "image" && (
        <a href={msg.file} target="_blank" rel="noopener noreferrer">
          <img src={msg.file} alt={msg.fileName || "image"} className="msg-image" loading="lazy" />
        </a>
      )}

      {msg.file && msg.fileType === "video" && (
        <video src={msg.file} controls preload="metadata" className="msg-video" />
      )}

      {msg.file && msg.fileType === "document" && (
        <a
          href={getDownloadUrl(msg.file)}
          target="_blank"
          rel="noopener noreferrer"
          className="msg-doc"
        >
          <FileIcon width={26} height={26} />
          <span className="msg-doc-name">{msg.fileName || "Document"}</span>
        </a>
      )}

      {msg.message && <p className="msg-text">{msg.message}</p>}

      <span className="msg-time">{formatTime(msg.createdAt)}</span>
    </div>
  </div>
);

export default MessageBubble;