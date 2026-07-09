// src/components/nodes/NotionNode.jsx
import { NodeShell, Position } from "./_BaseNode.jsx";
import NodeFields from "../NodeFields.jsx";
export default function NotionNode({ id, data, selected }) {
  return (
    <NodeShell id={id} kind="notion" title="Notion" icon="N" iconColor="#1f2937" selected={selected}
      handles={[
        { type: "target", position: Position.Left, id: "input" },
        { type: "source", position: Position.Right, id: "output" },
      ]}>
      {data.action || "Read Page"}
      {selected && <NodeFields node={{ id, type: "notion", data }} />}
    </NodeShell>
  );
}
