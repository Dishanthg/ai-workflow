// src/components/nodes/GmailNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
export default function GmailNode({ data, selected }) {
  return (
    <NodeShell kind="gmail" title="Gmail" icon="G" iconColor="#dc2626" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.action || "Send Email"}
    </NodeShell>
  );
}
