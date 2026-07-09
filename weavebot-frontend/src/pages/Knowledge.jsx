// src/pages/Knowledge.jsx
import { useEffect, useState } from "react";
import api from "../api/axios.js";

export default function Knowledge() {
  const [dbs, setDbs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/knowledge");
      setDbs(Array.isArray(data) ? data : data.items || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim()) { alert("Please enter a database name"); return; }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("name", name);
      Array.from(files).forEach((f) => fd.append("files", f));
      await api.post("/knowledge", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setShowModal(false);
      setName(""); setFiles([]);
      load();
    } catch (err) {
      console.error("Knowledge base creation error:", err.response?.data || err.message);
      alert("Failed to create: " + (err.response?.data?.detail || err.message));
    } finally { setSubmitting(false); }
  };

  const remove = async (id) => {
    if (!confirm("Delete this database?")) return;
    try { await api.delete(`/knowledge/${id}`); load(); }
    catch (err) {
      console.error(err);
      alert("Failed to delete: " + (err.response?.data?.detail || err.message));
    }
  };

  const previewText = (k) => {
    const chunks = k.chunks || [];
    if (chunks.length) return chunks.slice(0, 3).map((c) => c.text).join("\n\n");
    const docs = k.documents || [];
    return docs.map((d) => `${d.filename}\n${(d.content || "").slice(0, 200)}`).join("\n\n") || "No content yet.";
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Your Databases Are Ready 📚</h1>
        <button className="btn-primary" onClick={() => setShowModal(true)}>+ New Database</button>
      </div>
      {loading ? <div>Loading...</div> : (
        <div className="kb-grid">
          {dbs.map((k) => {
            const id = k.id || k._id;
            return (
              <div key={id} className="kb-card">
                <div className="preview">{previewText(k)}</div>
                <div className="footer">
                  <span>{k.name}</span>
                  <span className="count">{k.chunk_count ?? k.document_count ?? 0} chunks</span>
                </div>
                <div className="meta">
                  <span>{k.document_count ?? 0} docs</span>
                  <button onClick={() => remove(id)}>Delete</button>
                </div>
              </div>
            );
          })}
          <div className="kb-empty" onClick={() => setShowModal(true)}>+ New Database</div>
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={create}>
            <h2>New Knowledge Base</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Name</label>
            <input style={{ width: "100%", padding: 8, marginBottom: 12, border: "1px solid #d1d5db", borderRadius: 6 }}
              value={name} onChange={(e) => setName(e.target.value)} required />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Files (PDF, TXT, JSON, CSV)</label>
            <input type="file" multiple accept=".pdf,.txt,.json,.csv" onChange={(e) => setFiles(e.target.files)} />
            <div className="actions">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={submitting}>{submitting ? "Creating..." : "Create"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
