// src/components/nodes/GDocsNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
export default function GDocsNode({ data, selected }) {
  return (
    <NodeShell kind="gdocs" title="Google Docs" icon="GD" iconColor="#2563eb" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.action || "Read"}
    </NodeShell>
  );
}
