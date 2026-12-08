import { useMemo, useState } from "react";
import Logo from "./Logo";
import Avatar from "./Avatar";
import Loader from "./Loader";
import { SearchIcon, LogoutIcon } from "./Icons";
import { getFullName } from "../utils/format";
import { formatListTime, getPreview } from "../utils/preview";


const Sidebar = ({
  users,
  loading,
  error,
  onRetry,
  selectedId,
  onSelect,
  currentUser,
  onLogout,
  onlineIds = [],
  summary = {}, // NEW: { userId: { last, unread } }
}) => {
  const [search, setSearch] = useState("");


  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? users.filter(
          (u) => getFullName(u).toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
        )
      : [...users];

    // NEW: chats with the latest message come first
    const time = (u) => {
      const t = summary[u._id]?.last?.createdAt;
      return t ? new Date(t).getTime() : 0;
    };
    return list.sort((a, b) => time(b) - time(a));
  }, [users, search, summary]);


  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <Logo size={38} textSize={24} />
      </div>


      <div className="sidebar-title">Chats</div>


      <div className="search-box">
        <SearchIcon width={18} height={18} />
        <input
          placeholder="Search chats..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>


      <div className="user-list">
        {loading && <Loader />}


        {!loading && error && (
          <div className="state-box">
            <p className="state-error">{error}</p>
            <button className="btn-primary small" onClick={onRetry}>
              Retry
            </button>
          </div>
        )}


        {!loading && !error && users.length === 0 && (
          <p className="state-text">No other users registered yet</p>
        )}


        {!loading && !error && users.length > 0 && filtered.length === 0 && (
          <p className="state-text">No users found</p>
        )}


        {!loading &&
          !error &&
          filtered.map((u) => {
            const info = summary[u._id];
            const last = info?.last;
            const unread = selectedId === u._id ? 0 : info?.unread || 0;

            return (
              <button
                key={u._id}
                className={`user-item ${selectedId === u._id ? "active" : ""}`}
                onClick={() => onSelect(u)}
              >
                <div className="avatar-wrap">
                  <Avatar user={u} />
                  {onlineIds.includes(String(u._id)) && <span className="status-dot" />}
                </div>
                <div className="user-info">
                  <div className="user-row">
                    <span className="user-name">{getFullName(u)}</span>
                    {last && <span className="user-time">{formatListTime(last.createdAt)}</span>}
                  </div>
                  <div className="user-row">
                    <span className={`user-sub ${unread > 0 ? "unread" : ""}`}>
                      {last ? getPreview(last, currentUser._id) : u.email}
                    </span>
                    {unread > 0 && (
                      <span className="unread-badge">{unread > 99 ? "99+" : unread}</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
      </div>


      <div className="sidebar-footer">
        <Avatar user={currentUser} size={40} />
        <div className="user-info">
          <span className="user-name">{getFullName(currentUser)}</span>
          <span className="online-text">
            <span className="online-dot" /> Online
          </span>
        </div>
        <button className="icon-btn" onClick={onLogout} title="Logout">
          <LogoutIcon />
        </button>
      </div>
    </aside>
  );
};


export default Sidebar;