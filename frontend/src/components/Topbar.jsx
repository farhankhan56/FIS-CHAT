import { Search, Bell, Plus } from "lucide-react";

function Topbar() {
  return (
    <header className="topbar">
      <div className="breadcrumb">
        Workspace <span>/</span> Dashboard
      </div>

      <div className="topbar-actions">
        <div className="search-box">
          <Search size={18} />
          <input type="text" placeholder="Search anything..." />
          <span className="shortcut">Ctrl K</span>
        </div>

        <button className="icon-btn" aria-label="Notifications">
          <Bell size={19} />
          <span className="notification-dot"></span>
        </button>

        <button className="upgrade-btn">
          <Plus size={17} />
          Upgrade
        </button>
      </div>
    </header>
  );
}

export default Topbar;