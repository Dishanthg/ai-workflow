// src/components/nodes/GSheetsNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";
export default function GSheetsNode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="gsheets" title="Google Sheets" icon="GS" iconColor="#16a34a" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.range || "Configure"}
      {selected && <NodeFields node={{ id, type: "gsheets", data }} />}
    </NodeShell>
  );
}
