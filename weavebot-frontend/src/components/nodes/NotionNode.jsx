// src/components/nodes/NotionNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
export default function NotionNode({ data, selected }) {
  return (
    <NodeShell kind="notion" title="Notion" icon="N" iconColor="#1f2937" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.action || "Read Page"}
    </NodeShell>
  );
}
