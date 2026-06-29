// src/components/nodes/FileNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";

export default function FileNode({ data, selected }) {
  return (
    <NodeShell kind="file" title="File" icon="F" iconColor="#94a3b8" selected={selected}
      handles={[{ type: "source", position: Position.Right, id: "output" }]}>
      {data.fileName || "No file"}
    </NodeShell>
  );
}
