// src/components/nodes/KnowledgeNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";
export default function KnowledgeNode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="knowledge" title="Knowledge" icon="K" iconColor="#a855f7" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "query" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.database_id ? "DB selected" : "Pick database"}
      {selected && <NodeFields node={{ id, type: "knowledge", data }} />}
    </NodeShell>
  );
}
