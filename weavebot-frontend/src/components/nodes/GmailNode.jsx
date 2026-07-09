// src/components/nodes/GmailNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";
export default function GmailNode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="gmail" title="Gmail" icon="G" iconColor="#dc2626" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.action || "Send Email"}
      {selected && <NodeFields node={{ id, type: "gmail", data }} />}
    </NodeShell>
  );
}
