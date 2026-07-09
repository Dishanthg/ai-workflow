// src/components/nodes/LLMNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";

const PROVIDER = {
  openai:    { label: "OpenAI",     icon: "✦",   color: "#10a37f" },
  anthropic: { label: "Anthropic",  icon: "A\\", color: "#d97706" },
  gemini:    { label: "Gemini",     icon: "G",   color: "#4285f4" },
  llama:     { label: "Llama",      icon: "∞",   color: "#1877f2" },
  perplexity:{ label: "Perplexity", icon: "✺",   color: "#20808d" },
  aws:       { label: "AWS",        icon: "aws", color: "#ff9900" },
};

export default function LLMNode({ id, data, selected }) {
  const p = PROVIDER[data.provider || "openai"];
  return (
    <NodeShell
      id={id}
      kind="llm"
      title={p.label}
      icon={p.icon}
      iconColor={p.color}
      selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "system",  label: "system", style: { top: "45%" } },
        { type: "target", position: Position.Left, id: "prompt",  label: "prompt", style: { top: "80%" } },
        { type: "source", position: Position.Right, id: "response", label: "response", style: { top: "60%" } },
      ]}
    >
      <div style={{ textAlign: "center", fontSize: 28, color: p.color, margin: "4px 0" }}>{p.icon}</div>
      <div style={{ fontSize: 11, color: "#64748b" }}>System</div>
      <div style={{ background: "#f1f5f9", borderRadius: 6, padding: 6, marginBottom: 6, minHeight: 22 }} />
      <div style={{ fontSize: 11, color: "#64748b" }}>Prompt:</div>
      <div style={{ background: "#f1f5f9", borderRadius: 6, padding: 6, minHeight: 22, fontSize: 11, color: "#94a3b8" }}>
        {data.user_prompt || "Enter here"}
      </div>
      {selected && <NodeFields node={{ id, type: "llm", data }} />}
    </NodeShell>
  );
}
