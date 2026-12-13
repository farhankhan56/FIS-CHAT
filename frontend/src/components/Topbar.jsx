import { Plus } from "lucide-react";

function Topbar() {
  return (
    <header className="topbar">
      <div className="topbar-actions">
        <button className="upgrade-btn">
          <Plus size={17} />
          Upgrade
        </button>
      </div>
    </header>
  );
}

export default Topbar;
