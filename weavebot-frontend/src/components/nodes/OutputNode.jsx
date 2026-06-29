// src/components/nodes/OutputNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";

export default function OutputNode({ data, selected }) {
  return (
    <NodeShell kind="output" title="Output" icon={null} selected={selected}
      handles={[{ type: "target", position: Position.Left, id: "input", label: "Output" }]}>
      {data.label || "Configure output"}
    </NodeShell>
  );
}
