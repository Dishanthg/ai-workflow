// src/components/nodes/FileNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";

export default function FileNode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="file" title="File" icon="F" iconColor="#94a3b8" selected={selected}
      handles={[{ type: "source", position: Position.Right, id: "output" }]}>
      {data.fileName || "No file"}
      {selected && <NodeFields node={{ id, type: "file", data }} />}
    </NodeShell>
  );
}
