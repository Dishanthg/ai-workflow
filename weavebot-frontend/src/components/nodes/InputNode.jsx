// src/components/nodes/InputNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";

export default function InputNode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="input" title="Input" icon={null} selected={selected}
      handles={[{ type: "source", position: Position.Right, id: "output", label: "Input" }]}>
      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>Field Name:</div>
      <input
        placeholder="Enter here"
        defaultValue={data.fieldName || ""}
        style={{ width: "100%", padding: "6px 8px", border: "1px solid #e2e8f0", borderRadius: 6, fontSize: 12 }}
        onClick={(e) => e.stopPropagation()}
      />
      <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#64748b" }}>
        Type:
        <span style={{ background: "#6366f1", color: "#fff", padding: "3px 10px", borderRadius: 6, fontSize: 11 }}>
          {data.type || "Text"}
        </span>
      </div>
      {selected && <NodeFields node={{ id, type: "input", data }} />}
    </NodeShell>
  );
}
