// src/components/nodes/AirtableNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";
export default function AirtableNode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="airtable" title="Airtable" icon="A" iconColor="#facc15" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.table_name || "Configure"}
      {selected && <NodeFields node={{ id, type: "airtable", data }} />}
    </NodeShell>
  );
}
