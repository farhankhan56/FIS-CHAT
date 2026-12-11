import { ArrowUpRight } from "lucide-react";

function ToolCard({ icon: Icon, title, description, color }) {
  return (
    <button className="tool-card">
      <div className={`tool-icon ${color}`}>
        <Icon size={23} />
      </div>

      <div className="tool-card-content">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>

      <ArrowUpRight className="tool-arrow" size={19} />
    </button>
  );
}

export default ToolCard;