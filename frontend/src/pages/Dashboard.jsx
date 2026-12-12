import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_URL } from "../config";

import {
  Menu,
  MessageSquare,
  FileText,
  FileSearch,
  Code2,
  Image,
  ArrowRight,
  Clock3,
  Sparkles,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import ToolCard from "../components/ToolCard";

function Dashboard() {
  const [prompt, setPrompt] = useState("");
  const navigate = useNavigate();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const tools = [
    {
      icon: MessageSquare,
      title: "AI Chat",
      description: "Ask anything and get intelligent answers.",
      color: "purple",
    },
    {
      icon: FileText,
      title: "AI Writer",
      description: "Create blogs, emails and social content.",
      color: "blue",
    },
    {
      icon: FileSearch,
      title: "Resume Analyzer",
      description: "Analyze and improve your resume.",
      color: "orange",
    },
    {
      icon: Code2,
      title: "Code Assistant",
      description: "Understand, write and debug code.",
      color: "green",
    },
    {
      icon: Image,
      title: "AI Image Generator",
      description: "Turn your ideas into creative images.",
      color: "pink",
    },
  ];

  const recentChats = [
    {
      title: "How does React useState work?",
      category: "AI Chat",
      time: "10 minutes ago",
    },
    {
      title: "Generate a professional resume",
      category: "AI Writer",
      time: "Yesterday",
    },
    {
      title: "Explain JavaScript closures",
      category: "AI Chat",
      time: "2 days ago",
    },
  ];

  return (
    <div className="app-container">
      {isMobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <Sidebar
        isMobileOpen={isMobileOpen}
        onClose={() => setIsMobileOpen(false)}
      />

      <main className="main-content dashboard-main">
        <button
          className="mobile-menu-btn"
          onClick={() => setIsMobileOpen(true)}
          aria-label="Open sidebar"
        >
          <Menu size={23} />
        </button>
        <Topbar />

        <div className="dashboard-content">
          <section className="welcome-section">
            <div>
              <div className="welcome-label">
                <Sparkles size={15} />
                YOUR PERSONAL AI WORKSPACE
              </div>

              <h1>
                Good evening, Farhan <span>✦</span>
              </h1>

              <p>
                What would you like to create or explore today?
              </p>
            </div>
          </section>

          <section className="prompt-section">
            <div className="prompt-heading">
              <Sparkles size={18} />
              <span>Start with an idea</span>
            </div>

            <textarea
              placeholder="Ask AI anything... Write something, explain a concept, or generate ideas."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />

            <div className="prompt-footer">
              <span>AI Hub Assistant</span>

              <button
                className="send-btn"
                disabled={!prompt.trim()}
                onClick={() =>
                  navigate("/chat", {
                    state: { prompt: prompt.trim() },
                  })
                }
              >
                Start Chat <ArrowRight size={17} />
              </button>

            </div>
          </section>

          <section className="tools-section">
            <div className="section-heading">
              <div>
                <h2>Explore AI Tools</h2>
                <p>Powerful tools to make your work easier.</p>
              </div>

              <button className="view-all">
                View all <ArrowRight size={16} />
              </button>
            </div>

            <div className="tools-grid">
              {tools.map((tool) => (
                <ToolCard key={tool.title} {...tool} />
              ))}
            </div>
          </section>

          <section className="recent-section">
            <div className="section-heading">
              <div>
                <h2>Recent Activity</h2>
                <p>Continue where you left off.</p>
              </div>

              <Clock3 size={19} className="muted-icon" />
            </div>

            <div className="recent-list">
              {recentChats.map((chat) => (
                <div className="recent-item" key={chat.title}>
                  <div className="recent-icon">
                    <MessageSquare size={19} />
                  </div>

                  <div className="recent-info">
                    <strong>{chat.title}</strong>
                    <span>{chat.category}</span>
                  </div>

                  <span className="recent-time">{chat.time}</span>
                </div>
              ))}
            </div>
          </section>

          <footer className="dashboard-footer">
            AI Hub © 2026 · Built for smarter work.
          </footer>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;