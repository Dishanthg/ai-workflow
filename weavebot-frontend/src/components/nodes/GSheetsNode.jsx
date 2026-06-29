// src/components/nodes/GSheetsNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
export default function GSheetsNode({ data, selected }) {
  return (
    <NodeShell kind="gsheets" title="Google Sheets" icon="GS" iconColor="#16a34a" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.range || "Configure"}
    </NodeShell>
  );
}
