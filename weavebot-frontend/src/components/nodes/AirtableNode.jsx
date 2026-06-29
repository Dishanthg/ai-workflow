// src/components/nodes/AirtableNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
export default function AirtableNode({ data, selected }) {
  return (
    <NodeShell kind="airtable" title="Airtable" icon="A" iconColor="#facc15" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.table_name || "Configure"}
    </NodeShell>
  );
}
