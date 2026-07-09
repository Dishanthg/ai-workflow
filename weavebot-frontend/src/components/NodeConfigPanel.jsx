// src/components/NodeConfigPanel.jsx
import { useEffect, useState } from "react";
import { useCanvasStore } from "../store/canvasStore.js";
import api from "../api/axios.js";

function Field({ label, children }) {
  return (
    <div>
      <label>{label}</label>
      {children}
    </div>
  );
}

const LLM_MODELS = {
  openai: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"],
  anthropic: ["claude-3-5-sonnet", "claude-3-opus", "claude-3-haiku"],
  gemini: ["gemini-1.5-pro", "gemini-1.5-flash"],
  llama: ["llama-3.1-70b", "llama-3.1-8b"],
  perplexity: ["sonar-large", "sonar-small"],
  aws: ["bedrock-claude-3", "bedrock-titan"],
};

export default function NodeConfigPanel() {
  const { nodes, selectedNodeId, updateNodeData, removeNode } = useCanvasStore();
  const node = nodes.find((n) => n.id === selectedNodeId);
  const [knowledgeDbs, setKnowledgeDbs] = useState([]);

  useEffect(() => {
    if (node?.type === "knowledge") {
      api.get("/knowledge").then(({ data }) => {
        setKnowledgeDbs(Array.isArray(data) ? data : data.items || []);
      }).catch(() => {});
    }
  }, [node?.type, node?.id]);

  if (!node) {
    return (
      <aside className="config-panel">
        <div className="empty">Select a node to configure it</div>
      </aside>
    );
  }

  const d = node.data || {};
  const update = (patch) => updateNodeData(node.id, patch);

  return (
    <aside className="config-panel">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3>{d.label || node.type}</h3>
        <button className="btn-danger" onClick={() => removeNode(node.id)}>Delete</button>
      </div>

      {node.type === "input" && (
        <>
          <Field label="Field Name"><input value={d.fieldName || ""} onChange={(e) => update({ fieldName: e.target.value })} /></Field>
          <Field label="Type">
            <select value={d.inputType || "Text"} onChange={(e) => update({ inputType: e.target.value })}>
              <option>Text</option><option>File</option>
            </select>
          </Field>
          <Field label="Value (used at runtime)">
            <textarea value={d.value || ""} onChange={(e) => update({ value: e.target.value })} />
          </Field>
        </>
      )}

      {node.type === "output" && (
        <Field label="Label"><input value={d.outputLabel || ""} onChange={(e) => update({ outputLabel: e.target.value })} /></Field>
      )}

      {node.type === "text" && (
        <Field label="Value (supports {{variable}})">
          <textarea value={d.value || ""} onChange={(e) => update({ value: e.target.value })} />
        </Field>
      )}

      {node.type === "file" && (
        <Field label="File">
          <input type="file" onChange={(e) => update({ fileName: e.target.files?.[0]?.name })} />
          {d.fileName && <div style={{ fontSize: 12, marginTop: 4 }}>{d.fileName}</div>}
        </Field>
      )}

      {node.type === "llm" && (
        <>
          <Field label="Provider">
            <select value={d.provider || "openai"} onChange={(e) => update({ provider: e.target.value, model: LLM_MODELS[e.target.value][0] })}>
              {Object.keys(LLM_MODELS).map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="Model">
            <select value={d.model || ""} onChange={(e) => update({ model: e.target.value })}>
              {(LLM_MODELS[d.provider || "openai"] || []).map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
          <Field label={`Temperature: ${d.temperature ?? 0.7}`}>
            <input type="range" min="0" max="1" step="0.1" value={d.temperature ?? 0.7} onChange={(e) => update({ temperature: parseFloat(e.target.value) })} />
          </Field>
          <Field label="Max Tokens">
            <input type="number" value={d.max_tokens || 1000} onChange={(e) => update({ max_tokens: parseInt(e.target.value) || 0 })} />
          </Field>
          <Field label="System Prompt"><textarea value={d.system || ""} onChange={(e) => update({ system: e.target.value })} /></Field>
          <Field label="User Prompt"><textarea value={d.prompt || ""} onChange={(e) => update({ prompt: e.target.value })} /></Field>
        </>
      )}

      {node.type === "gmail" && (
        <>
          <Field label="Action">
            <select value={d.action || "Send Email"} onChange={(e) => update({ action: e.target.value })}>
              <option>Send Email</option><option>Read Emails</option><option>List Emails</option>
            </select>
          </Field>
          <Field label="To"><input value={d.to || ""} onChange={(e) => update({ to: e.target.value })} /></Field>
          <Field label="Subject"><input value={d.subject || ""} onChange={(e) => update({ subject: e.target.value })} /></Field>
          <Field label="Body"><textarea value={d.body || ""} onChange={(e) => update({ body: e.target.value })} /></Field>
        </>
      )}

      {node.type === "discord" && (
        <>
          <Field label="Webhook URL"><input value={d.webhook_url || ""} onChange={(e) => update({ webhook_url: e.target.value })} /></Field>
          <Field label="Message"><textarea value={d.message || ""} onChange={(e) => update({ message: e.target.value })} /></Field>
        </>
      )}

      {node.type === "notion" && (
        <>
          <Field label="Action">
            <select value={d.action || "Read Page"} onChange={(e) => update({ action: e.target.value })}>
              <option>Create Page</option><option>Read Page</option>
            </select>
          </Field>
          <Field label="Page ID"><input value={d.page_id || ""} onChange={(e) => update({ page_id: e.target.value })} /></Field>
          <Field label="Content"><textarea value={d.content || ""} onChange={(e) => update({ content: e.target.value })} /></Field>
        </>
      )}

      {node.type === "airtable" && (
        <>
          <Field label="Base ID"><input value={d.base_id || ""} onChange={(e) => update({ base_id: e.target.value })} /></Field>
          <Field label="Table Name"><input value={d.table_name || ""} onChange={(e) => update({ table_name: e.target.value })} /></Field>
          <Field label="Action">
            <select value={d.action || "Read"} onChange={(e) => update({ action: e.target.value })}>
              <option>Read</option><option>Write</option>
            </select>
          </Field>
          <Field label="Fields (JSON)"><textarea value={d.fields || ""} onChange={(e) => update({ fields: e.target.value })} /></Field>
        </>
      )}

      {node.type === "gdocs" && (
        <>
          <Field label="Document ID"><input value={d.document_id || ""} onChange={(e) => update({ document_id: e.target.value })} /></Field>
          <Field label="Action">
            <select value={d.action || "Read"} onChange={(e) => update({ action: e.target.value })}>
              <option>Read</option><option>Write</option>
            </select>
          </Field>
        </>
      )}

      {node.type === "gsheets" && (
        <>
          <Field label="Spreadsheet ID"><input value={d.spreadsheet_id || ""} onChange={(e) => update({ spreadsheet_id: e.target.value })} /></Field>
          <Field label="Range"><input value={d.range || ""} onChange={(e) => update({ range: e.target.value })} /></Field>
          <Field label="Action">
            <select value={d.action || "Read"} onChange={(e) => update({ action: e.target.value })}>
              <option>Read</option><option>Write</option>
            </select>
          </Field>
        </>
      )}

      {node.type === "gforms" && (
        <>
          <Field label="Form ID"><input value={d.form_id || ""} onChange={(e) => update({ form_id: e.target.value })} /></Field>
          <Field label="Action">
            <select value={d.action || "Read"} onChange={(e) => update({ action: e.target.value })}>
              <option>Read</option><option>Write</option>
            </select>
          </Field>
        </>
      )}

      {node.type === "api" && (
        <>
          <Field label="Method">
            <select value={d.method || "GET"} onChange={(e) => update({ method: e.target.value })}>
              <option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option>
            </select>
          </Field>
          <Field label="URL"><input value={d.url || ""} onChange={(e) => update({ url: e.target.value })} /></Field>
          <Field label="Headers (JSON)"><textarea value={d.headers || ""} onChange={(e) => update({ headers: e.target.value })} /></Field>
          <Field label="Body (JSON)"><textarea value={d.body || ""} onChange={(e) => update({ body: e.target.value })} /></Field>
        </>
      )}

      {node.type === "knowledge" && (
        <>
          <Field label="Database">
            <select value={d.database_id || ""} onChange={(e) => update({ database_id: e.target.value })}>
              <option value="">Select...</option>
              {knowledgeDbs.map((k) => <option key={k.id || k._id} value={k.id || k._id}>{k.name}</option>)}
            </select>
          </Field>
          <Field label="Query"><textarea value={d.query || ""} onChange={(e) => update({ query: e.target.value })} /></Field>
          <Field label="Top K"><input type="number" value={d.top_k ?? 5} onChange={(e) => update({ top_k: parseInt(e.target.value) || 0 })} /></Field>
        </>
      )}
    </aside>
  );
}
