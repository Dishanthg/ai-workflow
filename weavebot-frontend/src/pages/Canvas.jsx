// src/pages/Canvas.jsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
import { v4 as uuid } from "uuid";
import api from "../api/axios.js";
import { useCanvasStore } from "../store/canvasStore.js";
import Sidebar from "../components/Sidebar.jsx";
import NodeConfigPanel from "../components/NodeConfigPanel.jsx";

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
  const rf = useReactFlow();
  const {
    nodes, edges, setNodes, setEdges, setSelectedNodeId, selectedNodeId, addNode,
    loadPipeline, savePipeline, reset,
  } = useCanvasStore();

  const [runResult, setRunResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [section, setSection] = useState("Pipelines");

  useEffect(() => {
    reset();
    if (id) loadPipeline(id).catch((e) => console.error(e));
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
    addNode({ id: uuid(), type: spec.type, position, data: { label: spec.label, ...(spec.data || {}) } });
  }, [rf, addNode]);

  const handleRun = async () => {
    setRunning(true);
    try {
      await savePipeline(id);
      const { data } = await api.post(`/pipelines/${id}/run`, {});
      setRunResult(data);
    } catch (e) {
      console.error("Pipeline run error:", e.response?.data || e.message);
      setRunResult({ error: e.response?.data?.detail || e.response?.data?.message || e.message || "Unknown error" });
    } finally { setRunning(false); }
  };

  const handleSectionChange = (val) => {
    setSection(val);
    if (val === "Knowledge") navigate("/app/knowledge");
    else if (val === "Automations" || val === "Deployment") navigate("/app/automations");
  };

  const memoNodeTypes = useMemo(() => nodeTypes, []);

  return (
    <div className="wb-canvas-page">
      <div className="wb-top-purple">
        <div className="wb-top-row">
          <div className="wb-section-select">
            <select value={section} onChange={(e) => handleSectionChange(e.target.value)}>
              <option>Pipelines</option>
              <option>Knowledge</option>
              <option>Deployment</option>
              <option>Automations</option>
            </select>
          </div>
          <div className="wb-top-actions">
            <button className="wb-icon-btn" title="Save" onClick={async () => { 
              try {
                await savePipeline(id);
                alert("Pipeline saved successfully");
              } catch (e) {
                alert("Failed to save: " + (e.response?.data?.detail || e.message));
              }
            }}>🔖</button>
            <button className="wb-icon-btn" title="Back" onClick={() => navigate("/app/dashboard")}>⇱</button>
            <button className="wb-templates-btn">Templates +</button>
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
          <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="#cbd5e1" />
          <Controls position="bottom-left" showInteractive={false} />
          <MiniMap position="bottom-right" pannable zoomable maskColor="rgba(99,102,241,0.05)" />
        </ReactFlow>

        <button className="wb-run-fab" onClick={handleRun} disabled={running}>
          {running ? "Running…" : "Run 🚀"}
        </button>

        <div className="wb-help-cluster">
          <button title="Help">?<span>Help</span></button>
          <button title="Reset" onClick={() => reset()}>↺<span>Reset</span></button>
        </div>

        {selectedNodeId && <NodeConfigPanel />}
      </div>

      {runResult && (
        <div className="modal-backdrop" onClick={() => setRunResult(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Run Output</h2>
            <pre>{JSON.stringify(runResult, null, 2)}</pre>
            <div className="actions">
              <button className="btn-primary" onClick={() => setRunResult(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Canvas() {
  return <ReactFlowProvider><CanvasInner /></ReactFlowProvider>;
}
