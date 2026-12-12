import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_URL } from "../config";

import {
  LayoutDashboard,
  MessageSquare,
  FileText,
  FileSearch,
  Code2,
  Image,
  Settings,
  CircleHelp,
  Sparkles,
  PanelLeftClose,
  History,
  Trash2,
  LogOut,
  X
} from "lucide-react";

function Sidebar({
  chats = [],
  onDeleteChat,
  onSelectChat,
  activeChatId,
  isMobileOpen,
  onClose,

}) {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();

  const handleLogout = async () => {
    try {
      
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include"
      });
    } catch (error) {
      console.error("Logout Error:", error);
    } finally {
      setUser(null);
      navigate("/login");
    }
  };

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard, path: "/" },
    { name: "AI Chat", icon: MessageSquare, path: "/chat" },
    { name: "AI Writer", icon: FileText, path: "/writer" },
    { name: "Resume Analyzer", icon: FileSearch, path: "/resume" },
    { name: "Code Assistant", icon: Code2, path: "/code" },
    { name: "AI Images", icon: Image, path: "/images" },
  ];

  return (
    <aside className={`sidebar ${isMobileOpen ? "mobile-open" : ""}`}>
      <div className="brand">
        <button
          className="mobile-close-btn"
          onClick={onClose}
          aria-label="Close sidebar"
        >
          <X size={22} />
        </button>
        <div className="brand-icon">
          <Sparkles size={22} />
        </div>

        <span>FIS CHAT</span>

        <button className="collapse-btn">
          <PanelLeftClose size={19} />
        </button>
      </div>

      <div className="workspace-label">WORKSPACE</div>

      <nav className="sidebar-menu">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              to={item.path}
              key={item.name}
              end={item.path === "/"}
              className={({ isActive }) =>
                `menu-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Chat History */}
      <div className="chat-history-section">
        <div className="chat-history-heading">
          <History size={16} />
          <span>RECENT CHATS</span>
        </div>

        <div className="chat-history-list">

          {chats.length > 0 ? (
            chats.map((chat) => (
              <div
                key={chat._id}
                className={`chat-history-item ${activeChatId === chat._id ? "active" : ""
                  }`}
              >
                <button
                  className="chat-history-title"
                  onClick={() => onSelectChat?.(chat._id)}
                  title={chat.title}
                >
                  <MessageSquare size={16} />
                  <span>{chat.title || "New Chat"}</span>
                </button>

                <button
                  className="delete-chat-btn"
                  onClick={() => onDeleteChat?.(chat._id)}
                  title="Delete Chat"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          ) : (
            <p className="chat-history-empty">
              Your conversations will appear here.
            </p>
          )}

        </div>
      </div>

      <div className="sidebar-bottom">
        <button className="menu-item">
          <Settings size={19} />
          <span>Settings</span>
        </button>

        <button className="menu-item">
          <CircleHelp size={19} />
          <span>Help & Support</span>
        </button>

        <div className="profile">
          <div className="avatar">F</div>

          <div className="profile-info">
            <strong>{user?.name || "User"}</strong>
            <span>{user?.email || "Free Plan"}</span>
          </div>
        </div>

        <button className="menu-item" onClick={handleLogout}>
          <LogOut size={19} />
          <span>Logout</span>
        </button>

      </div>
    </aside>
  );
}

export default Sidebar;
