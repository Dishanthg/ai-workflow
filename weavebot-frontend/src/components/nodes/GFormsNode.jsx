// src/components/nodes/GFormsNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";
export default function GFormsNode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="gforms" title="Google Forms" icon="GF" iconColor="#7c3aed" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.action || "Read"}
      {selected && <NodeFields node={{ id, type: "gforms", data }} />}
    </NodeShell>
  );
}
