// src/pages/Canvas.jsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import api from "../api/axios.js";
import { useCanvasStore } from "../store/canvasStore.js";
import Sidebar from "../components/Sidebar.jsx";
import Onboarding from "../components/Onboarding.jsx";

import InputNode from "../components/nodes/InputNode.jsx";
import OutputNode from "../components/nodes/OutputNode.jsx";
import TextNode from "../components/nodes/TextNode.jsx";
import FileNode from "../components/nodes/FileNode.jsx";
import LLMNode from "../components/nodes/LLMNode.jsx";
import GmailNode from "../components/nodes/GmailNode.jsx";
import DiscordNode from "../components/nodes/DiscordNode.jsx";
import NotionNode from "../components/nodes/NotionNode.jsx";
import AirtableNode from "../components/nodes/AirtableNode.jsx";
import GDocsNode from "../components/nodes/GDocsNode.jsx";
import GSheetsNode from "../components/nodes/GSheetsNode.jsx";
import GFormsNode from "../components/nodes/GFormsNode.jsx";
import APINode from "../components/nodes/APINode.jsx";
import KnowledgeNode from "../components/nodes/KnowledgeNode.jsx";

const nodeTypes = {
  input: InputNode, output: OutputNode, text: TextNode, file: FileNode,
  llm: LLMNode, gmail: GmailNode, discord: DiscordNode, notion: NotionNode,
  airtable: AirtableNode, gdocs: GDocsNode, gsheets: GSheetsNode,
  gforms: GFormsNode, gmeet: APINode, api: APINode, knowledge: KnowledgeNode,
};

function CanvasInner() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const rf = useReactFlow();
  const {
    nodes, edges, setNodes, setEdges, setSelectedNodeId, selectedNodeId, addNode,
    loadPipeline, savePipeline, reset, pipelineName, setPipelineName,
  } = useCanvasStore();

  const [runResult, setRunResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [inputModal, setInputModal] = useState(null);
  const [inputValues, setInputValues] = useState({});
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    reset();
    if (id) loadPipeline(id).catch((e) => console.error(e));
    if (!localStorage.getItem("wb_tour_done")) setShowTour(true);
  }, [id]);

  const onNodesChange = useCallback((c) => setNodes((nds) => applyNodeChanges(c, nds)), [setNodes]);
  const onEdgesChange = useCallback((c) => setEdges((eds) => applyEdgeChanges(c, eds)), [setEdges]);
  const onConnect = useCallback((conn) => setEdges((eds) => addEdge({ ...conn, animated: false, style: { stroke: "#94a3b8", strokeWidth: 1.5 } }, eds)), [setEdges]);
  const onSelectionChange = useCallback(({ nodes: s }) => setSelectedNodeId(s?.[0]?.id || null), [setSelectedNodeId]);

  const onDragOver = useCallback((e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }, []);
  const onDrop = useCallback((e) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData("application/weavebot-node");
    if (!raw) return;
    const spec = JSON.parse(raw);
    const position = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    const nodeId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    addNode({ id: nodeId, type: spec.type, position, data: { label: spec.label, ...(spec.data || {}) } });
  }, [rf, addNode]);

  const handleRun = async (inputs) => {
    setRunning(true);
    try {
      await savePipeline(id);
      const { data } = await api.post(`/pipelines/${id}/run`, { inputs });
      setRunResult(data);
    } catch (e) {
      console.error("Pipeline run error:", e.response?.data || e.message);
      setRunResult({ error: e.response?.data?.detail || e.response?.data?.message || e.message || "Unknown error" });
    } finally { setRunning(false); }
  };

  const startRun = () => {
    const inputNodes = nodes.filter((n) => n.type === "input");
    if (inputNodes.length === 0) { handleRun({}); return; }
    const prefill = {};
    inputNodes.forEach((n) => { prefill[n.data?.fieldName || n.id] = n.data?.value || ""; });
    setInputValues(prefill);
    setInputModal(inputNodes);
  };

  const memoNodeTypes = useMemo(() => nodeTypes, []);

  return (
    <div className="wb-canvas-page">
      <div className="wb-top-purple">
        <div className="wb-top-row">
          <div className="wb-title">Pipelines</div>
          <div className="wb-top-actions">
            <button className="wb-icon-btn" title="Save" onClick={async () => {
              try { await savePipeline(id); alert("Pipeline saved successfully"); }
              catch (e) { alert("Failed to save: " + (e.response?.data?.detail || e.message)); }
            }}>🔖</button>
            <button className="wb-icon-btn" title="Back" onClick={() => navigate("/app/dashboard")}>⇱</button>
            <button className="wb-templates-btn" onClick={() => navigate("/app/templates")}>Templates +</button>
          </div>
        </div>
        <Sidebar />
      </div>

      <div className="wb-flow-area" onDrop={onDrop} onDragOver={onDragOver}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={memoNodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onSelectionChange={onSelectionChange}
          fitView
          proOptions={{ hideAttribution: true }}
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} color="#dfe3ec" />
          <Controls position="bottom-left" showInteractive={false} />
          <MiniMap position="bottom-right" pannable zoomable maskColor="rgba(91,107,248,0.05)" />
        </ReactFlow>

        <button className="wb-run-fab" onClick={startRun} disabled={running}>
          {running ? "Running…" : "Run 🚀"}
        </button>

        <div className="wb-help-cluster">
          <button title="Tutorial" onClick={() => setShowTour(true)}>?<span>Tutorial</span></button>
          <button title="Reset" onClick={() => reset()}>↺<span>Reset</span></button>
        </div>

        {runResult && (
          <div className="modal-backdrop" onClick={() => setRunResult(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2>Run Output</h2>
              {runResult.error ? (
                <pre style={{ color: "#b91c1c" }}>{String(runResult.error)}</pre>
              ) : (
                <div className="deploy-grid">
                  <div className="deploy-col">
                    <h3>Inputs</h3>
                    <pre>{JSON.stringify(runResult.node_outputs || {}, null, 2)}</pre>
                  </div>
                  <div className="deploy-col">
                    <h3>Output</h3>
                    <pre>{typeof runResult.output === "string" ? runResult.output : JSON.stringify(runResult.output, null, 2)}</pre>
                  </div>
                  <div className="deploy-col">
                    <h3>Automation</h3>
                    <p style={{ fontSize: 13, color: "#475569" }}>Your workflow can be completely automated.</p>
                    <button className="btn-primary" style={{ width: "100%" }} onClick={() => navigate(`/app/automations?pipeline=${id}`)}>Automate this ✨</button>
                  </div>
                </div>
              )}
              <div className="actions">
                <button className="btn-primary" onClick={() => setRunResult(null)}>Close</button>
              </div>
            </div>
          </div>
        )}

        {inputModal && (
          <div className="modal-backdrop" onClick={() => setInputModal(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2>Provide Inputs</h2>
              {inputModal.map((n) => {
                const key = n.data?.fieldName || n.id;
                return (
                  <div key={n.id} style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>{n.data?.fieldName || n.id}</label>
                    <input
                      style={{ width: "100%", padding: 8, border: "1px solid #d1d5db", borderRadius: 6 }}
                      value={inputValues[key] || ""}
                      onChange={(e) => setInputValues((v) => ({ ...v, [key]: e.target.value }))}
                    />
                  </div>
                );
              })}
              <div className="actions">
                <button className="btn-secondary" onClick={() => setInputModal(null)}>Cancel</button>
                <button className="btn-primary" onClick={() => { setInputModal(null); handleRun(inputValues); }} disabled={running}>Run</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showTour && <Onboarding onClose={() => { setShowTour(false); localStorage.setItem("wb_tour_done", "1"); }} />}
    </div>
  );
}

export default function Canvas() {
  return <ReactFlowProvider><CanvasInner /></ReactFlowProvider>;
}
