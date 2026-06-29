// src/components/Sidebar.jsx — top horizontal palette (purple header style)
import { useState } from "react";

const CATEGORIES = {
  General: [
    { type: "input", label: "Input", icon: "⤵", color: "#6366f1" },
    { type: "output", label: "Output", icon: "⤴", color: "#6366f1" },
    { type: "text", label: "Text", icon: "📄", color: "#6366f1" },
    { type: "file", label: "File", icon: "🗎", color: "#6366f1" },
  ],
  LLMs: [
    { type: "llm", label: "OpenAI", icon: "✦", color: "#10a37f", data: { provider: "openai" } },
    { type: "llm", label: "Anthropic", icon: "A\\", color: "#d97706", data: { provider: "anthropic" } },
    { type: "llm", label: "Llama", icon: "∞", color: "#1877f2", data: { provider: "llama" } },
    { type: "llm", label: "Gemini", icon: "G", color: "#4285f4", data: { provider: "gemini" } },
    { type: "llm", label: "Perplexity", icon: "✺", color: "#20808d", data: { provider: "perplexity" } },
    { type: "llm", label: "AWS", icon: "aws", color: "#ff9900", data: { provider: "aws" } },
  ],
  "Knowledge Base": [
    { type: "knowledge", label: "Knowledge", icon: "📚", color: "#a855f7" },
  ],
  Integrations: [
    { type: "gmail", label: "Gmail", icon: "M", color: "#ea4335" },
    { type: "discord", label: "Discord", icon: "D", color: "#5865f2" },
    { type: "gdocs", label: "GDocs", icon: "📘", color: "#4285f4" },
    { type: "gmeet", label: "Google Meet", icon: "📹", color: "#00897b" },
    { type: "notion", label: "Notion", icon: "N", color: "#000" },
    { type: "airtable", label: "Airtable", icon: "▲", color: "#fcb400" },
    { type: "gsheets", label: "GSheets", icon: "▦", color: "#0f9d58" },
    { type: "gforms", label: "GForms", icon: "▤", color: "#7e57c2" },
    { type: "api", label: "API", icon: "{ }", color: "#64748b" },
    { type: "_soon", label: "Coming Soon", icon: "·", color: "#94a3b8", disabled: true },
    { type: "_soon", label: "Coming Soon", icon: "·", color: "#94a3b8", disabled: true },
    { type: "_soon", label: "Coming Soon", icon: "·", color: "#94a3b8", disabled: true },
    { type: "_soon", label: "Coming Soon", icon: "·", color: "#94a3b8", disabled: true },
    { type: "_soon", label: "Coming Soon", icon: "·", color: "#94a3b8", disabled: true },
  ],
  "Multi-Modal": [
    { type: "_soon", label: "Coming Soon", icon: "·", color: "#94a3b8", disabled: true },
  ],
};

export default function Sidebar() {
  const tabs = Object.keys(CATEGORIES);
  const [active, setActive] = useState("General");

  const onDragStart = (e, item) => {
    if (item.disabled) return;
    e.dataTransfer.setData("application/weavebot-node", JSON.stringify(item));
    e.dataTransfer.effectAllowed = "move";
  };

  return (
    <div className="wb-palette-bar">
      <div className="wb-tabs">
        {tabs.map((t) => (
          <button key={t} className={`wb-tab ${active === t ? "active" : ""}`} onClick={() => setActive(t)}>
            {t}
          </button>
        ))}
      </div>
      <div className="wb-tiles">
        {CATEGORIES[active].map((item, i) => (
          <div
            key={i}
            className={`wb-tile ${item.disabled ? "disabled" : ""}`}
            draggable={!item.disabled}
            onDragStart={(e) => onDragStart(e, item)}
          >
            <div className="wb-tile-icon" style={{ color: item.color }}>{item.icon}</div>
            <div className="wb-tile-label">{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
