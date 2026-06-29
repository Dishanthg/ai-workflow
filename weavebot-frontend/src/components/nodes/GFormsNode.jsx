// src/components/nodes/GFormsNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
export default function GFormsNode({ data, selected }) {
  return (
    <NodeShell kind="gforms" title="Google Forms" icon="GF" iconColor="#7c3aed" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.action || "Read"}
    </NodeShell>
  );
}
