// src/components/nodes/KnowledgeNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
export default function KnowledgeNode({ data, selected }) {
  return (
    <NodeShell kind="knowledge" title="Knowledge" icon="K" iconColor="#a855f7" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "query" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.database_id ? "DB selected" : "Pick database"}
    </NodeShell>
  );
}
