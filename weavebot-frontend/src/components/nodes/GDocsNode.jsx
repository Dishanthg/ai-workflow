// src/components/nodes/GDocsNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";
export default function GDocsNode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="gdocs" title="Google Docs" icon="GD" iconColor="#2563eb" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.action || "Read"}
      {selected && <NodeFields node={{ id, type: "gdocs", data }} />}
    </NodeShell>
  );
}
