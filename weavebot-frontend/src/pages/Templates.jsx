// src/pages/Templates.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";
import { TEMPLATES, TEMPLATE_CATEGORIES } from "../templates.js";

export default function Templates() {
  const [active, setActive] = useState("All Templates");
  const [saved, setSaved] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    try { setSaved(JSON.parse(localStorage.getItem("wb_saved_templates") || "[]")); }
    catch { setSaved([]); }
  }, []);

  const list = active === "All Templates"
    ? TEMPLATES
    : active === "Saved"
      ? TEMPLATES.filter((t) => saved.includes(t.name))
      : TEMPLATES.filter((t) => t.category === active);

  const fork = async (t) => {
    try {
      const { data } = await api.post("/pipelines", { name: t.name, nodes: t.nodes, edges: t.edges });
      navigate(`/app/canvas/${data.id || data._id}`);
    } catch (e) {
      console.error(e);
      alert("Failed to create from template: " + (e.response?.data?.detail || e.message));
    }
  };

  const toggleSave = (t) => {
    const next = saved.includes(t.name) ? saved.filter((n) => n !== t.name) : [...saved, t.name];
    setSaved(next);
    localStorage.setItem("wb_saved_templates", JSON.stringify(next));
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Templates</h1>
      </div>
      <div className="tpl-layout">
        <div className="tpl-side">
          <h3>Discover ▾</h3>
          {TEMPLATE_CATEGORIES.map((c) => (
            <a key={c} className={active === c ? "active" : ""} onClick={() => setActive(c)}>{c}</a>
          ))}
        </div>
        <div className="tpl-main">
          <div className="tpl-grid">
            {list.map((t) => (
              <div key={t.name} className="tpl-card" onClick={() => fork(t)} onDoubleClick={() => toggleSave(t)} title="Click to fork · double-click to save">
                <div className="tpl-icon" style={{ background: t.color }}>{t.icon}</div>
                <div className="tpl-name">{t.name}</div>
              </div>
            ))}
            {list.length === 0 && <div style={{ color: "#94a3b8" }}>No templates in this category yet.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
