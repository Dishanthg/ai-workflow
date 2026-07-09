// src/pages/Automations.jsx
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios.js";

export default function Automations() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [pipelines, setPipelines] = useState([]);
  const [form, setForm] = useState({ name: "", pipeline_id: "", trigger_type: "webhook" });
  const [submitting, setSubmitting] = useState(false);
  const [params, setParams] = useSearchParams();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/automations");
      setItems(Array.isArray(data) ? data : data.items || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openModal = async () => {
    try {
      const { data } = await api.get("/pipelines");
      setPipelines(Array.isArray(data) ? data : data.items || []);
    } catch (e) { console.error(e); }
    const prefillPipeline = params.get("pipeline") || "";
    const prefillName = params.get("name") || "";
    setForm({ name: prefillName, pipeline_id: prefillPipeline, trigger_type: "webhook" });
    setShowModal(true);
  };

  const create = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.pipeline_id) { alert("Please enter a name and choose a pipeline"); return; }
    setSubmitting(true);
    try { await api.post("/automations", form); setShowModal(false); load(); }
    catch (err) {
      console.error("Automation creation error:", err.response?.data || err.message);
      alert("Failed to create: " + (err.response?.data?.detail || err.message));
    } finally { setSubmitting(false); }
  };

  const runNow = async (id) => {
    try { const { data } = await api.get(`/automations/${id}/run`); alert("Triggered:\n" + JSON.stringify(data, null, 2)); }
    catch (e) { console.error(e); alert("Failed to trigger: " + (e.response?.data?.detail || e.message)); }
  };

  const copyEndpoint = (url) => { if (url) { navigator.clipboard.writeText(url); alert("Endpoint copied"); } };
  const copyEmbed = (url) => { if (url) { navigator.clipboard.writeText(`curl -X GET "${url}"`); alert("curl command copied"); } };

  const remove = async (id) => {
    if (!confirm("Delete this automation?")) return;
    try { await api.delete(`/automations/${id}`); load(); }
    catch (e) { console.error(e); alert("Failed to delete: " + (e.response?.data?.detail || e.message)); }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Automations</h1>
        <button className="btn-primary" onClick={openModal}>+ New Automation</button>
      </div>
      {loading ? <div>Loading...</div> : items.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 48 }}>No automations yet.</div>
      ) : (
        <div className="auto-list">
          {items.map((a, i) => {
            const id = a.id || a._id;
            const endpoint = a.endpoint_url || a.endpoint || "";
            return (
              <div key={id} className="auto-row">
                <div className="num">{i + 1}</div>
                <div className="info">
                  <div className="name">{a.name || "Automation"}</div>
                  <div className="id">{id}</div>
                  <div className="trig">Trigger: {a.trigger_type || "webhook"} · {a.pipeline_name || a.pipeline_id}</div>
                </div>
                <div className="acts">
                  <button title="Run now" onClick={() => runNow(id)}>▶</button>
                  <button title="Copy endpoint" onClick={() => copyEndpoint(endpoint)}>{"</>"}</button>
                  <button title="Embed" onClick={() => copyEmbed(endpoint)}>🔗</button>
                  <button className="del" title="Delete" onClick={() => remove(id)}>🗑</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={create}>
            <h2>New Automation</h2>
            <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Name</label>
            <input style={{ width: "100%", padding: 8, marginBottom: 12, border: "1px solid #d1d5db", borderRadius: 6 }}
              value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Pipeline</label>
            <select style={{ width: "100%", padding: 8, marginBottom: 12, border: "1px solid #d1d5db", borderRadius: 6 }}
              value={form.pipeline_id} onChange={(e) => setForm({ ...form, pipeline_id: e.target.value })} required>
              <option value="">Select a pipeline…</option>
              {pipelines.map((p) => { const pid = p.id || p._id; return <option key={pid} value={pid}>{p.name || "Untitled"}</option>; })}
            </select>
            <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Trigger</label>
            <select style={{ width: "100%", padding: 8, marginBottom: 12, border: "1px solid #d1d5db", borderRadius: 6 }}
              value={form.trigger_type} onChange={(e) => setForm({ ...form, trigger_type: e.target.value })}>
              <option value="webhook">Webhook</option>
              <option value="schedule">Schedule (cron)</option>
              <option value="manual">Manual</option>
            </select>
            <div className="actions">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={submitting}>{submitting ? "Creating…" : "Create"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
