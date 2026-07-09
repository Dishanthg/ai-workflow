// src/components/nodes/TextNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";

export default function TextNode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="text" title="Text" icon="T" iconColor="#94a3b8" selected={selected}
      handles={[{ type: "source", position: Position.Right, id: "output" }]}>
      {data.value ? (data.value.slice(0, 40) + (data.value.length > 40 ? "..." : "")) : "Empty"}
      {selected && <NodeFields node={{ id, type: "text", data }} />}
    </NodeShell>
  );
}
