// src/components/nodes/OutputNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";

export default function OutputNode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="output" title="Output" icon={null} selected={selected}
      handles={[{ type: "target", position: Position.Left, id: "input", label: "Output" }]}>
      {data.label || "Configure output"}
      {selected && <NodeFields node={{ id, type: "output", data }} />}
    </NodeShell>
  );
}
