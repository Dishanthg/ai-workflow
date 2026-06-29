// src/pages/Automations.jsx
import { useEffect, useState } from "react";
import api from "../api/axios.js";

export default function Automations() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/automations");
      setItems(Array.isArray(data) ? data : data.items || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const runNow = async (id) => {
    try {
      const { data } = await api.get(`/automations/${id}/run`);
      alert("Triggered:\n" + JSON.stringify(data, null, 2));
    } catch (e) {
      console.error("Automation run error:", e.response?.data || e.message);
      alert("Failed to trigger: " + (e.response?.data?.detail || e.message));
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this automation?")) return;
    try {
      await api.delete(`/automations/${id}`);
      load();
    } catch (e) {
      console.error("Automation delete error:", e.response?.data || e.message);
      alert("Failed to delete: " + (e.response?.data?.detail || e.message));
    }
  };

  const copyEndpoint = (url) => {
    navigator.clipboard.writeText(url);
    alert("Endpoint copied");
  };

  const copyCurl = (url) => {
    navigator.clipboard.writeText(`curl -X GET "${url}"`);
    alert("curl command copied");
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Automations</h1>
      </div>
      {loading ? <div>Loading...</div> : items.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 48 }}>No automations yet.</div>
      ) : (
        <div className="grid">
          {items.map((a) => {
            const id = a.id || a._id;
            const endpoint = a.endpoint_url || a.endpoint || "";
            return (
              <div key={id} className="card">
                <h3>{a.name || "Automation"}</h3>
                <div className="meta">
                  Pipeline: {a.pipeline_name || a.pipeline_id} · Trigger: {a.trigger_type || "webhook"}
                </div>
                <div style={{ fontSize: 11, background: "#f3f4f6", padding: 8, borderRadius: 4, wordBreak: "break-all", marginBottom: 10 }}>
                  {endpoint}
                </div>
                <div className="card-actions">
                  <button className="btn-primary" onClick={() => runNow(id)}>Run Now</button>
                  <button className="btn-secondary" onClick={() => copyEndpoint(endpoint)}>Copy URL</button>
                  <button className="btn-secondary" onClick={() => copyCurl(endpoint)}>Embed</button>
                  <button className="btn-danger" onClick={() => remove(id)}>Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
