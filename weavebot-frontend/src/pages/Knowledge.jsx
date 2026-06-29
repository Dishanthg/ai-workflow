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
    if (!name.trim()) {
      alert("Please enter a database name");
      return;
    }
    
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("name", name);
      Array.from(files).forEach((f) => fd.append("files", f));
      const response = await api.post("/knowledge", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setShowModal(false);
      setName(""); 
      setFiles([]);
      load();
    } catch (err) {
      console.error("Knowledge base creation error:", err.response?.data || err.message);
      alert("Failed to create: " + (err.response?.data?.detail || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this database?")) return;
    try {
      await api.delete(`/knowledge/${id}`);
      load();
    } catch (err) {
      console.error("Knowledge base deletion error:", err.response?.data || err.message);
      alert("Failed to delete: " + (err.response?.data?.detail || err.message));
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Knowledge Bases</h1>
        <button className="btn-primary" onClick={() => setShowModal(true)}>+ New Database</button>
      </div>
      {loading ? <div>Loading...</div> : dbs.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 48 }}>No knowledge bases yet.</div>
      ) : (
        <div className="grid">
          {dbs.map((k) => {
            const id = k.id || k._id;
            return (
              <div key={id} className="card">
                <h3>{k.name}</h3>
                <div className="meta">{k.document_count ?? k.documents?.length ?? 0} documents</div>
                <p style={{ fontSize: 13, color: "#4b5563" }}>{k.preview || ""}</p>
                <div className="card-actions">
                  <button className="btn-danger" onClick={() => remove(id)}>Delete</button>
                </div>
              </div>
            );
          })}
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
