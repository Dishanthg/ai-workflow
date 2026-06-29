// src/pages/Dashboard.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";

export default function Dashboard() {
  const [pipelines, setPipelines] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/pipelines");
      setPipelines(Array.isArray(data) ? data : data.items || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const createNew = async () => {
    try {
      const { data } = await api.post("/pipelines", { name: "Untitled Pipeline", nodes: [], edges: [] });
      navigate(`/app/canvas/${data.id || data._id}`);
    } catch (e) {
      console.error("Pipeline creation error:", e.response?.data || e.message);
      alert("Failed to create pipeline: " + (e.response?.data?.detail || e.message));
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this pipeline?")) return;
    try {
      await api.delete(`/pipelines/${id}`);
      load();
    } catch (e) {
      console.error("Pipeline deletion error:", e.response?.data || e.message);
      alert("Failed to delete pipeline");
    }
  };

  const run = async (id) => {
    try {
      const { data } = await api.post(`/pipelines/${id}/run`, {});
      alert("Run complete:\n" + JSON.stringify(data, null, 2));
    } catch (e) {
      console.error("Pipeline run error:", e.response?.data || e.message);
      alert("Run failed: " + (e.response?.data?.detail || e.message));
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Your Pipelines</h1>
        <button className="btn-primary" onClick={createNew}>+ New Pipeline</button>
      </div>
      {loading ? (
        <div>Loading...</div>
      ) : pipelines.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 48 }}>
          <p>No pipelines yet. Create your first one!</p>
        </div>
      ) : (
        <div className="grid">
          {pipelines.map((p) => {
            const id = p.id || p._id;
            return (
              <div key={id} className="card">
                <h3>{p.name || "Untitled"}</h3>
                <div className="meta">{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : ""}</div>
                <div className="card-actions">
                  <button className="btn-primary" onClick={() => navigate(`/app/canvas/${id}`)}>Edit</button>
                  <button className="btn-secondary" onClick={() => run(id)}>Run</button>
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
